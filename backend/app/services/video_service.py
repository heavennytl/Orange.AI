from typing import Optional, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from app.models.video_task import VideoTask, TaskStatus
from app.models.user import User
from app.services.minimax_service import minimax_service
from app.utils.logger import logger
from app.services.subscription_service import SubscriptionService
from app.utils.timezone_utils import utc_now, ensure_utc


class VideoServiceError(Exception):
    """视频服务异常类"""

    pass


class VideoService:
    """视频生成服务类"""

    def __init__(self):
        """初始化视频服务"""
        self.default_credits_cost = 30  # 默认积分消耗
        self.max_queue_size = 5  # 用户最大排队任务数

    async def create_video_task(
        self,
        db: Session,
        user_id: int,
        task_type: str,
        prompt: str,
        model: str = "MiniMax-Hailuo-02",
        duration: int = 6,
        resolution: str = "768P",
        camera_movements: Optional[list] = None,
        first_frame_image_url: Optional[str] = None,
        prompt_optimizer: bool = True,
    ) -> VideoTask:
        """创建视频生成任务

        Args:
            db: 数据库会话
            user_id: 用户ID
            task_type: 任务类型
            prompt: 提示词
            model: 模型名称
            duration: 视频时长
            resolution: 分辨率
            camera_movements: 运镜方式
            first_frame_image_url: 首帧图片URL
            prompt_optimizer: 是否启用提示词优化

        Returns:
            创建的视频任务对象
        """
        try:
            # 1. 验证用户存在
            user = db.query(User).filter(User.id == user_id).first()
            if not user:
                raise ValueError("用户不存在")

            # 2. 🔥 强化参数验证 - 验证模型参数组合
            from app.services.minimax_service import minimax_service

            validation_result = minimax_service.validate_video_parameters(
                model=model,
                duration=duration,
                resolution=resolution,
                camera_movements=camera_movements,
            )

            if not validation_result.get("valid", False):
                raise ValueError(
                    f"参数验证失败: {validation_result.get('error')}"
                )

            # 3. 🔥 动态积分计算 - 替换固定积分消费
            credit_result = minimax_service.calculate_required_credits(
                model=model,
                duration=duration,
                resolution=resolution,
                camera_movements=camera_movements,
            )

            required_credits = credit_result.get("credits", 30)
            logger.info(f"任务积分计算: {credit_result}")

            # 4. 使用新的订阅服务检查和消费配额
            subscription_service = SubscriptionService(db)

            # 检查是否可以生成视频
            can_generate, reason = subscription_service.can_generate_video(
                user_id, required_credits
            )
            if not can_generate:
                raise ValueError(reason)

            # 3. 检查用户排队任务数量
            queue_count = (
                db.query(VideoTask)
                .filter(
                    VideoTask.user_id == user_id,
                    VideoTask.status.in_(
                        [
                            TaskStatus.PREPARING,
                            TaskStatus.QUEUEING,
                            TaskStatus.PROCESSING,
                        ]
                    ),
                )
                .count()
            )

            if queue_count >= self.max_queue_size:
                raise ValueError(
                    f"排队任务过多，最多同时进行{self.max_queue_size}个任务"
                )

            # 4. 检查是否存在相同的任务(防重复提交) - 1分钟内相同参数组合
            from datetime import datetime, timedelta
            import json

            one_minute_ago = datetime.now(timezone.utc) - timedelta(minutes=1)

            # 标准化运镜参数用于比较
            camera_movements_str = (
                json.dumps(sorted(camera_movements))
                if camera_movements
                else None
            )

            existing_task = (
                db.query(VideoTask)
                .filter(
                    VideoTask.user_id == user_id,
                    VideoTask.task_type == task_type,
                    VideoTask.prompt == prompt,
                    VideoTask.model == model,
                    VideoTask.duration == duration,
                    VideoTask.resolution == resolution,
                    VideoTask.created_at >= one_minute_ago,
                    # 包括进行中和已完成的任务
                    VideoTask.status.in_(
                        [
                            TaskStatus.PREPARING,
                            TaskStatus.QUEUEING,
                            TaskStatus.PROCESSING,
                            TaskStatus.SUCCESS,
                            TaskStatus.FAIL,
                        ]
                    ),
                )
                .first()
            )

            # 进一步检查运镜参数
            if existing_task:
                existing_movements_str = None
                existing_movements = getattr(
                    existing_task, "camera_movements", None
                )
                if (
                    existing_movements is not None
                    and len(existing_movements) > 0
                ):
                    existing_movements_str = json.dumps(
                        sorted(existing_movements)
                    )

                if camera_movements_str == existing_movements_str:
                    # 计算剩余等待时间 - 使用统一的时区工具
                    current_time = utc_now()
                    task_created_at = getattr(existing_task, "created_at")
                    created_at = ensure_utc(task_created_at)

                    time_passed = current_time - created_at
                    remaining_seconds = 60 - int(time_passed.total_seconds())

                    if existing_task.status in [
                        TaskStatus.PREPARING,
                        TaskStatus.QUEUEING,
                        TaskStatus.PROCESSING,
                    ]:
                        raise ValueError("存在相同的进行中任务，请勿重复提交")
                    elif remaining_seconds > 0:
                        raise ValueError(
                            f"检测到相似任务，请等待{remaining_seconds}秒后重试"
                        )

            # 5. 创建任务记录（但不立即消费积分）
            video_task = VideoTask(
                user_id=user_id,
                task_type=task_type,
                status=TaskStatus.PREPARING,
                model=model,
                prompt=prompt,
                duration=duration,
                resolution=resolution,
                camera_movements=camera_movements,
                first_frame_image_url=first_frame_image_url,
                prompt_optimizer=prompt_optimizer,
                credits_consumed=0,  # 🔥 修复：先不消费积分，等任务启动成功后再消费
            )

            db.add(video_task)
            db.flush()  # 获取task_id但不提交事务

            # 6. 🔥 修复：先预留积分而不是立即消费
            # 检查积分是否足够（预留检查）
            subscription_service = SubscriptionService(db)
            can_consume, reason = subscription_service.can_generate_video(
                user_id, required_credits
            )

            if not can_consume:
                db.rollback()
                raise ValueError(f"无法创建任务: {reason}")

            # 7. 先提交任务记录，再启动异步处理
            db.commit()
            db.refresh(video_task)

            # 8. 🔥 修复：启动异步任务处理，在异步任务中消费积分
            try:
                from app.tasks.video_tasks import process_video_generation_task

                # 启动异步任务，传递积分信息
                async_result = process_video_generation_task.delay(
                    int(getattr(video_task, "id", 0)),
                    required_credits,  # 🔥 传递积分信息到异步任务
                )

                # 更新任务状态为准备处理
                setattr(video_task, "status", TaskStatus.PREPARING)
                setattr(
                    video_task, "credits_consumed", required_credits
                )  # 🔥 设置预期消费积分
                db.commit()

                logger.info(
                    f"视频任务创建成功: task_id={video_task.id}, "
                    f"user_id={user_id}, type={task_type}, "
                    f"async_task_id={async_result.id}, 已启动异步处理"
                )

                return video_task

            except Exception as e:
                # 异步任务启动失败，删除已创建的任务记录
                logger.error(f"启动异步任务失败: {e}")
                try:
                    db.delete(video_task)
                    db.commit()
                except Exception:
                    db.rollback()
                raise VideoServiceError(f"任务启动失败: {str(e)}")

        except Exception as e:
            db.rollback()
            logger.error(f"创建视频任务失败: {str(e)}")
            raise VideoServiceError(f"创建视频任务失败: {str(e)}")

    # 提交任务到MiniMax API，仅测试使用
    async def submit_to_minimax(self, db: Session, task: VideoTask) -> bool:
        """提交任务到MiniMax API

        Args:
            db: 数据库会话
            task: 视频任务对象

        Returns:
            是否提交成功
        """
        try:
            # 安全获取任务属性 - 正确处理枚举类型
            task_type_raw = getattr(task, "task_type", "text_to_video")
            from app.models.video_task import TaskType

            if isinstance(task_type_raw, TaskType):
                task_type = task_type_raw.value
            else:
                task_type = str(task_type_raw)
            prompt = str(getattr(task, "prompt", ""))
            model = str(getattr(task, "model", "MiniMax-Hailuo-02"))
            duration = int(getattr(task, "duration", 6))
            resolution = str(getattr(task, "resolution", "720P"))
            camera_movements = getattr(task, "camera_movements", []) or []
            prompt_optimizer = bool(getattr(task, "prompt_optimizer", True))
            first_frame_url = getattr(task, "first_frame_image_url", None)

            # 根据任务类型调用不同的API
            if task_type == "text_to_video":
                api_response = await minimax_service.create_text_to_video_task(
                    prompt=prompt,
                    model=model,
                    duration=duration,
                    resolution=resolution,
                    camera_movements=camera_movements,
                    prompt_optimizer=prompt_optimizer,
                )
            elif task_type == "image_to_video":
                if not first_frame_url:
                    raise ValueError("图生视频任务缺少首帧图片")

                api_response = (
                    await minimax_service.create_image_to_video_task(
                        image_url=str(first_frame_url),
                        prompt=prompt,
                        model=model,
                        duration=duration,
                        resolution=resolution,
                        camera_movements=camera_movements,
                        prompt_optimizer=prompt_optimizer,
                    )
                )
            else:
                raise ValueError(f"不支持的任务类型: {task_type}")

            # 更新任务状态 - 使用setattr安全设置
            setattr(task, "minimax_task_id", api_response.get("task_id"))
            setattr(task, "status", TaskStatus.QUEUEING)
            setattr(task, "updated_at", datetime.now(timezone.utc))

            db.commit()

            logger.info(
                f"任务提交到MiniMax成功: "
                f"task_id={task.id}, "
                f"minimax_task_id={task.minimax_task_id}"
            )

            return True

        except Exception as e:
            logger.error(f"提交任务到MiniMax失败: {str(e)}")
            await self._handle_task_failure(db, task, f"API提交失败: {str(e)}")
            return False

    async def check_task_status(self, db: Session, task: VideoTask) -> bool:
        """检查任务状态

        Args:
            db: 数据库会话
            task: 视频任务对象

        Returns:
            是否检查成功
        """
        try:
            minimax_task_id = getattr(task, "minimax_task_id", None)
            if not minimax_task_id:
                return False

            # 查询MiniMax任务状态
            status_result = await minimax_service.query_task_status(
                str(minimax_task_id)
            )

            # 按照官方文档使用标准状态：Preparing、Queueing、Processing、Success、Fail
            status = status_result.get("status", "unknown")

            if status == "Success":
                # 任务成功，更新状态和文件ID
                setattr(task, "status", TaskStatus.SUCCESS)
                setattr(task, "file_id", status_result.get("file_id"))
                setattr(task, "completed_at", datetime.now(timezone.utc))

                # 🔥 修复：不在这里处理文件下载，由异步任务处理
                # 异步任务流程会自动处理文件下载和存储

            elif status == "Queueing":
                # 仍在排队
                setattr(task, "status", TaskStatus.QUEUEING)

            elif status == "Processing":
                # 正在处理
                setattr(task, "status", TaskStatus.PROCESSING)

            elif status == "Preparing":
                # 准备中
                setattr(task, "status", TaskStatus.PREPARING)

            elif status == "Fail":
                # 任务失败 - 从base_resp获取错误信息
                base_resp = status_result.get("base_resp", {})
                error_msg = base_resp.get("status_msg", "MiniMax处理失败")
                await self._handle_task_failure(db, task, error_msg)

            setattr(task, "updated_at", datetime.now(timezone.utc))
            db.commit()

            return True

        except Exception as e:
            logger.error(f"检查任务状态失败: {str(e)}")
            return False

    async def _handle_task_failure(
        self, db: Session, task: VideoTask, error_message: str
    ) -> None:
        """处理任务失败"""
        try:
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", error_message)
            setattr(task, "completed_at", datetime.now(timezone.utc))

            # 退还积分
            await self._refund_credits(db, task, "任务失败退款")

            db.commit()
            task_id = getattr(task, "id", "unknown")
            logger.info(f"任务失败处理完成: task_id={task_id}")

        except Exception as e:
            logger.error(f"任务失败处理异常: {e}")

    async def _refund_credits(
        self, db: Session, task: VideoTask, reason: str
    ) -> None:
        """退还积分"""
        try:
            user_id = getattr(task, "user_id", None)
            task_id = getattr(task, "id", None)
            credits_consumed = getattr(task, "credits_consumed", 0)

            if not user_id:
                return

            # 使用新的订阅服务退还配额
            subscription_service = SubscriptionService(db)

            if credits_consumed > 0:
                success = subscription_service.refund_quota(
                    user_id=user_id,
                    credits=credits_consumed,
                    reason=reason,
                    task_id=task_id,
                )

                if success:
                    # 更新任务退款记录
                    setattr(task, "credits_refunded", credits_consumed)

                    logger.info(
                        f"积分退还成功: user_id={user_id}, "
                        f"amount={credits_consumed}, reason={reason}"
                    )
                else:
                    logger.error(f"积分退还失败: user_id={user_id}")

        except Exception as e:
            logger.error(f"积分退还失败: {e}")

    # 内部管理：直接操作数据库的方法
    async def update_task_status(
        self,
        db: Session,
        task_id: int,
        status: TaskStatus,
        minimax_task_id: Optional[str] = None,
        video_url: Optional[str] = None,
        thumbnail_url: Optional[str] = None,
        error_message: Optional[str] = None,
    ) -> bool:
        """直接更新任务状态 - 内部管理方法，不调用外部API

        用途：
        - 测试环境：模拟状态变化，避免真实API调用
        - 管理后台：手动更新任务状态
        - 异常处理：当API调用失败时直接设置状态

        Args:
            db: 数据库会话
            task_id: 任务ID
            status: 新状态
            minimax_task_id: MiniMax任务ID
            video_url: 视频URL
            thumbnail_url: 缩略图URL
            error_message: 错误信息

        Returns:
            是否更新成功
        """
        try:
            task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
            if not task:
                return False

            # 更新状态
            setattr(task, "status", status)
            setattr(task, "updated_at", utc_now())

            # 更新其他字段
            if minimax_task_id:
                setattr(task, "minimax_task_id", minimax_task_id)
            if video_url:
                setattr(task, "video_url", video_url)
            if thumbnail_url:
                setattr(task, "thumbnail_url", thumbnail_url)
            if error_message:
                setattr(task, "error_message", error_message)

            # 如果是完成状态，设置完成时间
            if status in [TaskStatus.SUCCESS, TaskStatus.FAIL]:
                setattr(task, "completed_at", utc_now())

            db.commit()
            return True

        except Exception as e:
            logger.error(f"更新任务状态失败: {e}")
            db.rollback()
            return False

    # 🔧 内部管理：直接操作数据库的方法
    async def handle_task_failure(
        self,
        db: Session,
        task_id: int,
        error_message: str,
        should_refund: bool = True,
    ) -> bool:
        """直接处理任务失败 - 内部管理方法

        用途：
        - 测试环境：模拟失败处理流程
        - 异常处理：当检测到任务失败时直接处理
        - 管理后台：手动标记任务失败

        Args:
            db: 数据库会话
            task_id: 任务ID
            error_message: 错误信息
            should_refund: 是否退还积分

        Returns:
            是否处理成功
        """
        try:
            task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
            if not task:
                return False

            # 更新任务状态
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", error_message)
            setattr(task, "completed_at", utc_now())
            setattr(task, "updated_at", utc_now())

            # 退还积分
            if should_refund:
                await self._refund_credits(db, task, "任务失败退款")

            db.commit()
            return True

        except Exception as e:
            logger.error(f"处理任务失败异常: {e}")
            db.rollback()
            return False

    # 🔧 内部管理：直接操作数据库的方法
    def get_user_stats(self, db: Session, user_id: int) -> Dict[str, Any]:
        """直接查询用户统计信息 - 内部管理方法

        用途：
        - 测试环境：验证数据库统计数据
        - 管理后台：显示用户使用情况
        - 数据分析：获取用户行为统计

        Args:
            db: 数据库会话
            user_id: 用户ID

        Returns:
            用户统计信息
        """
        try:
            # 总任务数
            total_tasks = (
                db.query(VideoTask)
                .filter(VideoTask.user_id == user_id)
                .count()
            )

            # 成功任务数
            success_tasks = (
                db.query(VideoTask)
                .filter(
                    VideoTask.user_id == user_id,
                    VideoTask.status == TaskStatus.SUCCESS
                )
                .count()
            )

            # 失败任务数
            failed_tasks = (
                db.query(VideoTask)
                .filter(
                    VideoTask.user_id == user_id,
                    VideoTask.status == TaskStatus.FAIL
                )
                .count()
            )

            # 进行中任务数
            processing_tasks = (
                db.query(VideoTask)
                .filter(
                    VideoTask.user_id == user_id,
                    VideoTask.status.in_([
                        TaskStatus.PREPARING,
                        TaskStatus.QUEUEING,
                        TaskStatus.PROCESSING
                    ])
                )
                .count()
            )

            # 总消费积分
            total_credits = (
                db.query(func.sum(VideoTask.credits_consumed))
                .filter(VideoTask.user_id == user_id)
                .scalar() or 0
            )

            return {
                "total_tasks": total_tasks,
                "success": success_tasks,
                "failed": failed_tasks,
                "processing": processing_tasks,
                "total_credits_consumed": total_credits,
            }

        except Exception as e:
            logger.error(f"获取用户统计失败: {e}")
            return {
                "total_tasks": 0,
                "success": 0,
                "failed": 0,
                "processing": 0,
                "total_credits_consumed": 0,
            }

    def get_user_tasks(
        self,
        db: Session,
        user_id: int,
        status: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
    ) -> list:
        """获取用户任务列表

        Args:
            db: 数据库会话
            user_id: 用户ID
            status: 状态过滤
            limit: 限制数量
            offset: 偏移量

        Returns:
            任务列表
        """
        query = db.query(VideoTask).filter(VideoTask.user_id == user_id)

        if status:
            query = query.filter(VideoTask.status == status)

        return (
            query.order_by(desc(VideoTask.created_at))
            .offset(offset)
            .limit(limit)
            .all()
        )

    def get_task_by_id(
        self, db: Session, task_id: int, user_id: Optional[int] = None
    ) -> Optional[VideoTask]:
        """根据ID获取任务

        Args:
            db: 数据库会话
            task_id: 任务ID
            user_id: 用户ID (可选，用于权限检查)

        Returns:
            任务对象或None
        """
        query = db.query(VideoTask).filter(VideoTask.id == task_id)

        if user_id is not None:
            query = query.filter(VideoTask.user_id == user_id)

        return query.first()

    def get_queue_info(self, db: Session, user_id: int) -> Dict[str, Any]:
        """获取队列信息

        Args:
            db: 数据库会话
            user_id: 用户ID

        Returns:
            队列信息字典
        """
        try:
            # 全局队列长度
            global_queue = (
                db.query(VideoTask)
                .filter(
                    VideoTask.status.in_(
                        [
                            TaskStatus.PREPARING,
                            TaskStatus.QUEUEING,
                            TaskStatus.PROCESSING,
                        ]
                    )
                )
                .count()
            )

            # 用户队列位置
            user_position = None
            user_tasks = (
                db.query(VideoTask)
                .filter(
                    VideoTask.user_id == user_id,
                    VideoTask.status.in_(
                        [TaskStatus.PREPARING, TaskStatus.QUEUEING]
                    ),
                )
                .order_by(VideoTask.created_at.asc())
                .all()
            )

            if user_tasks:
                earliest_task = user_tasks[0]
                position = (
                    db.query(VideoTask)
                    .filter(
                        VideoTask.status.in_(
                            [TaskStatus.PREPARING, TaskStatus.QUEUEING]
                        ),
                        VideoTask.created_at < earliest_task.created_at,
                    )
                    .count()
                )
                user_position = position + 1

            # 预估等待时间 (每个任务平均3分钟)
            estimated_wait = max(0, global_queue * 3)

            return {
                "global_queue_length": global_queue,
                "user_queue_position": user_position,
                "estimated_wait_minutes": estimated_wait,
            }

        except Exception as e:
            logger.error(f"获取队列信息失败: {e}")
            return {
                "global_queue_length": 0,
                "user_queue_position": None,
                "estimated_wait_minutes": 0,
            }


# 创建全局实例
video_service = VideoService()
