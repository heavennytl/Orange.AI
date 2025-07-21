# 加载环境变量 - 确保Celery worker能够加载.env文件
import asyncio
import logging
import logging.handlers
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from celery import Celery
from celery.schedules import crontab
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from sqlalchemy import text

# 加载环境变量
env_path = Path(__file__).parent.parent.parent / ".env"
load_dotenv(env_path)

# 本地应用导入（环境变量加载后）
from app.config import settings  # noqa: E402
from app.database import get_db  # noqa: E402
from app.models.payment import CreditTransaction  # noqa: E402
from app.models.video_task import TaskStatus, VideoTask  # noqa: E402
from app.services.file_service import FileService  # noqa: E402
from app.services.minimax_service import (  # noqa: E402
    MiniMaxError,
    MiniMaxService,
)
from app.services.subscription_service import SubscriptionService  # noqa: E402


# 延迟导入 websocket 以避免循环导入
def get_websocket_manager():
    from app.websocket import manager
    return manager


# 设置日志
from app.utils.logger import setup_logging  # noqa: E402
setup_logging()


def setup_celery_logging():
    """为 Celery 任务设置专门的日志配置"""
    log_dir = "/var/www/OrangeAI/logs"
    log_file = "/var/www/OrangeAI/logs/app.log"

    # 确保日志目录存在
    os.makedirs(log_dir, exist_ok=True)

    # 创建格式化器
    formatter = logging.Formatter(
        "%(asctime)s - %(name)s - %(levelname)s - "
        "%(process)d - %(thread)d - %(message)s"
    )

    # 获取当前模块的 logger
    celery_logger = logging.getLogger(__name__)
    celery_logger.setLevel(logging.INFO)

    # 清除现有处理器
    celery_logger.handlers.clear()

    # 添加文件处理器
    file_handler = logging.handlers.RotatingFileHandler(
        log_file,
        maxBytes=10485760,  # 10MB
        backupCount=5,
        encoding='utf-8'
    )
    file_handler.setLevel(logging.INFO)
    file_handler.setFormatter(formatter)
    celery_logger.addHandler(file_handler)

    # 添加控制台处理器（用于调试）
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)
    console_handler.setFormatter(formatter)
    celery_logger.addHandler(console_handler)

    return celery_logger

# 设置 Celery 日志
logger = setup_celery_logging()

# 创建服务实例
file_service = FileService()

# 创建MiniMax服务实例
minimax_service = MiniMaxService()


# 移除本地的MiniMaxError定义，使用从services导入的版本


# 创建Celery应用
celery_app = Celery(
    "video_tasks", broker=settings.REDIS_URL, backend=settings.REDIS_URL
)

# 配置Celery
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30分钟超时
    task_soft_time_limit=25 * 60,  # 25分钟软超时
    worker_prefetch_multiplier=1,
    worker_max_tasks_per_child=1000,
    # 🔥 添加队列长度限制，防止系统瘫痪
    task_reject_on_worker_lost=True,
    task_acks_late=True,
    worker_disable_rate_limits=False,
    # 设置队列最大长度（Redis列表长度限制）
    broker_transport_options={
        "max_connections": 100,
        "retry_on_timeout": True,
        "queue_order_strategy": "priority",  # 支持优先级队列
        # 限制每个队列最大长度
        "max_queue_length": 10000,  # 全局队列最大10000个任务
    },
    # 任务路由配置 - 将不同类型的任务分配到不同队列
    task_routes={
        "app.tasks.video_tasks.process_video_generation_task": {
            "queue": "video_generation"
        },
        "app.tasks.video_tasks.poll_video_generation_status": {
            "queue": "status_polling"
        },
        "app.tasks.video_tasks.download_and_store_video": {
            "queue": "file_processing"
        },
        "app.tasks.video_tasks.cleanup_expired_tasks": {
            "queue": "maintenance"
        },
    },
    # 队列优先级配置
    task_queue_max_priority=10,
    task_default_priority=5,
)


def run_async(coro):
    """运行异步函数的辅助函数"""
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    return loop.run_until_complete(coro)


@celery_app.task
def test_celery_basic():
    """简单的测试任务 - 验证 Celery 基本功能"""
    try:
        logger.info("🧪 测试任务开始执行")

        # 测试基本功能
        import time
        time.sleep(2)

        # 测试数据库连接
        db = next(get_db())
        result = db.execute(text("SELECT 1 as test")).fetchone()
        db.close()

        logger.info(f"🧪 数据库测试结果: {result}")
        logger.info("🧪 测试任务执行成功")

        return {"success": True, "message": "Celery 基本功能正常"}

    except Exception as e:
        logger.error(f"🧪 测试任务执行失败: {e}")
        import traceback
        logger.error(f"🧪 错误详情: {traceback.format_exc()}")
        return {"success": False, "error": str(e)}


@celery_app.task
def test_super_simple():
    """超级简单的测试任务 - 不依赖任何外部服务"""
    return {"success": True, "message": "超级简单任务执行成功", "timestamp": "2025-07-20"}


@celery_app.task
def test_minimax_api_call():
    """专门测试 MiniMax API 调用 - 看能否触发 1008 错误码"""
    try:
        logger.info("🌐 开始测试 MiniMax API 调用...")

        # 创建 MiniMax 服务实例
        minimax_service = MiniMaxService()
        logger.info("✅ MiniMaxService 创建成功")

        # 准备测试参数
        test_prompt = "测试余额：一只小鸟在树枝上唱歌"
        test_model = "MiniMax-Hailuo-02"
        test_duration = 6
        test_resolution = "768P"

        logger.info(f"📝 测试参数: prompt='{test_prompt}', model={test_model}")

        # 调用 MiniMax API
        logger.info("🚀 开始调用 MiniMax API...")
        result = run_async(
            minimax_service.create_text_to_video_task(
                prompt=test_prompt,
                model=test_model,
                duration=test_duration,
                resolution=test_resolution,
                camera_movements=[],
                prompt_optimizer=True,
            )
        )

        logger.info(f"🎉 MiniMax API 调用成功: {result}")
        return {"success": True, "minimax_result": result}

    except Exception as e:
        logger.error(f"❌ MiniMax API 调用失败: {e}")
        import traceback
        logger.error(f"📋 错误详情: {traceback.format_exc()}")

        # 检查是否是余额不足错误
        error_str = str(e)
        if "1008" in error_str:
            logger.error("💰 检测到 MiniMax 余额不足错误 (1008)")
            return {"success": False, "error_code": "1008", "error": error_str}
        else:
            return {"success": False, "error": error_str}


@celery_app.task
def test_video_task_simple(task_id: int):
    """简化的视频任务测试 - 逐步调试"""
    try:
        logger.info(f"🎬 简化视频任务开始: task_id={task_id}")

        # 测试数据库查询
        db = next(get_db())
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if not task:
            logger.error(f"❌ 任务{task_id}不存在")
            return {"error": "Task not found"}

        logger.info(f"✅ 找到任务: {task.prompt}")

        # 测试积分服务
        user_id = getattr(task, "user_id", None)
        logger.info(f"👤 用户ID: {user_id}")

        subscription_service = SubscriptionService(db)
        logger.info(f"🔧 SubscriptionService创建成功")

        db.close()
        logger.info(f"✅ 简化视频任务完成")

        return {"success": True, "task_id": task_id, "user_id": user_id}

    except Exception as e:
        logger.error(f"❌ 简化视频任务失败: {e}")
        import traceback
        logger.error(f"📋 错误详情: {traceback.format_exc()}")
        return {"success": False, "error": str(e)}


@celery_app.task
def test_process_video_step_by_step(task_id: int, required_credits: int):
    """逐步测试完整视频任务的各个步骤"""
    logger.info(f"🚀 开始逐步测试视频任务: task_id={task_id}, required_credits={required_credits}")

    try:
        # 步骤1: 数据库连接和任务查询
        logger.info(f"📊 步骤1: 数据库连接和任务查询")
        db = next(get_db())
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if not task:
            logger.error(f"❌ 任务{task_id}不存在")
            return {"error": "Task not found", "step": 1}

        logger.info(f"✅ 步骤1完成: 找到任务 {task.prompt}")

        # 步骤2: 积分消费测试
        logger.info(f"💰 步骤2: 积分消费测试")
        user_id = getattr(task, "user_id", None)
        if not user_id:
            logger.error(f"❌ 任务{task_id}缺少用户ID")
            return {"error": "Missing user_id", "step": 2}

        subscription_service = SubscriptionService(db)
        logger.info(f"✅ 步骤2完成: SubscriptionService创建成功")

        # 步骤3: MiniMax服务测试
        logger.info(f"🌐 步骤3: MiniMax服务测试")
        try:
            minimax_service_test = MiniMaxService()
            logger.info(f"✅ 步骤3完成: MiniMaxService创建成功")
        except Exception as e:
            logger.error(f"❌ 步骤3失败: MiniMaxService创建失败: {e}")
            return {"error": f"MiniMaxService failed: {e}", "step": 3}

        db.close()
        logger.info(f"🎉 所有步骤测试完成")

        return {
            "success": True,
            "task_id": task_id,
            "user_id": user_id,
            "steps_completed": 3
        }

    except Exception as e:
        logger.error(f"❌ 逐步测试失败: {e}")
        import traceback
        logger.error(f"📋 错误详情: {traceback.format_exc()}")
        return {"success": False, "error": str(e)}


@celery_app.task(max_retries=3)
def process_video_generation_task(
    task_id: int, required_credits: int = 30
):
    """
    处理视频生成任务 (Celery版本)

    Args:
        task_id: 任务ID
        required_credits: 需要消费的积分数量
    """
    logger.info(f"🚀 Celery任务开始执行: process_video_generation_task(task_id={task_id}, required_credits={required_credits})")

    db = next(get_db())
    try:
        logger.info(f"📊 数据库连接成功，查询任务{task_id}")
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if not task:
            logger.error(f"❌ 任务{task_id}不存在")
            return {"error": "Task not found"}

        logger.info(f"✅ 找到任务{task_id}: prompt='{task.prompt}', model={task.model}, status={task.status}")
        logger.info(f"🎯 开始处理视频生成任务: {task_id}, 需要消费积分: {required_credits}")

        # 🔥 在异步任务开始时立即消费积分
        logger.info(f"💰 开始积分消费流程...")
        try:
            user_id = getattr(task, "user_id", None)
            logger.info(f"👤 任务用户ID: {user_id}")
            if not user_id:
                setattr(task, "status", TaskStatus.FAIL)
                setattr(task, "error_message", "任务缺少用户ID")
                db.commit()
                logger.error(f"❌ 任务{task_id}缺少用户ID，终止处理")
                return {"error": "Missing user_id"}

            logger.info(f"🔧 创建SubscriptionService实例...")
            subscription_service = SubscriptionService(db)

            # 消费积分
            logger.info(f"💳 调用consume_quota: user_id={user_id}, credits={required_credits}, task_id={task_id}")
            consume_success = subscription_service.consume_quota(
                user_id=user_id, credits=required_credits, task_id=task_id
            )
            logger.info(f"💳 积分消费结果: {consume_success}")

            if not consume_success:
                # 积分消费失败，标记任务失败
                setattr(task, "status", TaskStatus.FAIL)
                setattr(task, "error_message", "积分不足，任务终止")
                db.commit()
                logger.error(f"❌ 任务{task_id}积分消费失败，终止处理")
                return {"error": "Insufficient credits"}

            # 更新任务的实际消费积分
            setattr(task, "credits_consumed", required_credits)
            db.commit()
            logger.info(f"✅ 任务{task_id}积分消费成功: {required_credits}")

        except Exception as e:
            logger.error(f"❌ 任务{task_id}积分消费异常: {e}")
            import traceback
            logger.error(f"📋 积分消费异常详情: {traceback.format_exc()}")
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", f"积分处理异常: {str(e)}")
            db.commit()
            return {"error": f"Credit processing failed: {str(e)}"}

        # 调用MiniMax API创建任务
        logger.info(f"🌐 开始调用MiniMax API...")
        try:
            # 准备参数 - 安全获取属性值
            first_frame_url = getattr(task, "first_frame_image_url", None)
            prompt = str(getattr(task, "prompt", ""))
            model = str(getattr(task, "model", "MiniMax-Hailuo-02"))
            duration = int(getattr(task, "duration", 6))
            resolution = str(getattr(task, "resolution", "720P"))
            camera_movements = getattr(task, "camera_movements", []) or []
            prompt_optimizer = getattr(task, "prompt_optimizer", True)

            logger.info(f"📝 API参数: prompt='{prompt}', model={model}, duration={duration}, resolution={resolution}")
            logger.info(f"🎬 first_frame_url={first_frame_url}, prompt_optimizer={prompt_optimizer}")

            # 选择合适的API方法
            if first_frame_url:
                logger.info(f"🖼️ 执行图像转视频任务...")
                # 图像转视频
                result = run_async(
                    minimax_service.create_image_to_video_task(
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
                logger.info(f"📝 执行文本转视频任务...")
                # 文本转视频
                result = run_async(
                    minimax_service.create_text_to_video_task(
                        prompt=prompt,
                        model=model,
                        duration=duration,
                        resolution=resolution,
                        camera_movements=camera_movements,
                        prompt_optimizer=prompt_optimizer,
                    )
                )

            logger.info(f"🎉 MiniMax API调用成功，返回结果: {result}")

            # 更新任务状态
            task.minimax_task_id = result["task_id"]
            # 使用setattr来安全设置属性
            setattr(task, "status", TaskStatus.QUEUEING)
            db.commit()

            logger.info(f"✅ 任务{task_id}状态更新为QUEUEING，MiniMax Task ID: {result['task_id']}")

            # 🔥 启动状态轮询任务 - 从0开始计数
            logger.info(f"🔄 启动状态轮询任务...")
            poll_video_generation_status.delay(task_id, 0)
            logger.info(f"🔄 状态轮询任务已提交")

            return {"success": True, "minimax_task_id": result["task_id"]}

        except Exception as e:
            logger.error(f"任务{task_id}MiniMax API调用失败: {e}")
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", str(e))
            db.commit()

            # 退还积分
            try:
                run_async(refund_task_credits(db, task))
            except Exception as refund_error:
                logger.error(f"退还积分失败: {refund_error}")

            return {"error": str(e)}

    except Exception as e:
        logger.error(f"处理视频生成任务{task_id}异常: {e}")

        # 标记任务失败
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if task:
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", f"处理失败: {str(e)}")
            db.commit()

            # 退还积分
            try:
                run_async(refund_task_credits(db, task))
            except Exception as refund_error:
                logger.error(f"退还积分失败: {refund_error}")

        return {"error": f"Task processing failed: {str(e)}"}

    finally:
        db.close()


async def refund_task_credits(db: Session, task: VideoTask) -> None:
    """退还任务积分的辅助函数 - 具有幂等性和并发安全性"""
    try:
        user_id = getattr(task, "user_id", None)
        task_id = getattr(task, "id", None)
        credits_consumed = getattr(task, "credits_consumed", 0)

        if not user_id or credits_consumed <= 0:
            return

        # 🔥 使用数据库锁确保原子性操作

        # 锁定当前任务记录，防止并发修改
        locked_task = (
            db.query(VideoTask)
            .filter(VideoTask.id == task_id)
            .with_for_update()
            .first()
        )

        if not locked_task:
            logger.warning(f"任务{task_id}不存在，跳过退款")
            return

        credits_refunded = getattr(locked_task, "credits_refunded", 0)

        # 🔥 防止重复退还 - 在锁保护下检查
        if credits_refunded >= credits_consumed:
            logger.warning(
                f"积分已退还，跳过重复退还: user_id={user_id}, "
                f"task_id={task_id}, refunded={credits_refunded}, "
                f"consumed={credits_consumed}"
            )
            return

        # 计算需要退还的积分
        remaining_to_refund = credits_consumed - credits_refunded

        # 🔥 检查是否已存在相同的退款交易记录

        existing_refund = (
            db.query(CreditTransaction)
            .filter(
                CreditTransaction.user_id == user_id,
                CreditTransaction.video_task_id == task_id,
                CreditTransaction.transaction_type == "VIDEO_FAILED_REFUND",
            )
            .first()
        )

        if existing_refund:
            logger.warning(
                f"任务{task_id}已存在退款记录，跳过重复退款: "
                f"transaction_id={existing_refund.id}"
            )
            # 更新任务的退款标记，确保一致性
            setattr(locked_task, "credits_refunded", credits_consumed)
            db.commit()
            return

        # 使用新的订阅服务退还配额
        subscription_service = SubscriptionService(db)

        success = subscription_service.refund_quota(
            user_id=user_id,
            credits=remaining_to_refund,
            reason="任务失败自动退还",
            task_id=task_id,
        )

        if success:
            # 更新任务退款记录
            setattr(locked_task, "credits_refunded", credits_consumed)
            db.commit()

            logger.info(
                f"积分退还成功: user_id={user_id}, "
                f"task_id={task_id}, amount={remaining_to_refund}"
            )
        else:
            logger.error(f"积分退还失败: user_id={user_id}, task_id={task_id}")
            db.rollback()

    except Exception as e:
        logger.error(f"积分退还失败: {e}")
        db.rollback()


@celery_app.task
def poll_video_generation_status(task_id: int, poll_count: int = 0):
    """
    轮询视频生成状态 - 🔥 使用智能轮询策略

    Args:
        task_id: 任务ID
        poll_count: 轮询次数，用于实现渐进式轮询间隔
    """
    db = next(get_db())
    try:
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        minimax_task_id = getattr(task, "minimax_task_id", None)

        if not task or not minimax_task_id:
            logger.warning(f"任务{task_id}不存在或无MiniMax任务ID")
            return {"error": "Task not found or missing minimax_task_id"}

        # 查询MiniMax任务状态
        try:
            status_result = run_async(
                minimax_service.query_task_status(minimax_task_id)
            )

            old_status = getattr(task, "status", None)
            # 使用标准化的状态映射
            status_mapping = {
                "queueing": TaskStatus.QUEUEING,
                "processing": TaskStatus.PROCESSING,
                "success": TaskStatus.SUCCESS,
                "failed": TaskStatus.FAIL,
            }

            minimax_status = status_result.get("status", "unknown")
            new_status = status_mapping.get(
                minimax_status, TaskStatus.PROCESSING
            )

            # 更新状态
            setattr(task, "status", new_status)

            # 按照官方文档使用标准状态：Preparing、Queueing、Processing、Success、Fail
            api_status = status_result.get("status", "unknown")

            if api_status == "Success":
                # 任务成功，但文件还需要下载处理
                file_id = status_result.get("file_id")
                if file_id:
                    task.file_id = file_id

                # 🔥 修复：设置为下载等待状态，而不是直接成功
                setattr(
                    task, "status", TaskStatus.PROCESSING
                )  # 保持处理中状态
                setattr(task, "progress", 90)  # 设置为90%进度
                db.commit()

                logger.info(f"任务{task_id}MiniMax生成成功，开始下载存储")

                # 推送下载开始通知
                try:
                    user_id = getattr(task, "user_id", None)
                    if user_id:
                        task_data = {
                            "task_id": task_id,
                            "status": "DOWNLOADING",  # 新状态：下载中
                            "progress": 90,
                            "message": "视频生成完成，正在准备下载文件...",
                            "file_id": file_id,
                        }
                        manager = get_websocket_manager()
                        run_async(manager.send_task_update(task_data, user_id))
                except Exception as ws_error:
                    logger.warning(f"WebSocket推送失败: {ws_error}")

                # 启动视频下载存储任务
                download_and_store_video.delay(task_id)

                return {
                    "success": True,
                    "status": "downloading",
                    "file_id": file_id,
                }

            elif api_status == "Fail":
                # 任务失败 - 从base_resp获取错误信息
                base_resp = status_result.get("base_resp", {})
                error_msg = base_resp.get("status_msg", "生成失败")
                setattr(task, "status", TaskStatus.FAIL)
                setattr(task, "error_message", error_msg)
                setattr(task, "completed_at", datetime.now())
                db.commit()

                logger.warning(f"任务{task_id}生成失败: {error_msg}")

                # 推送失败通知
                try:
                    user_id = getattr(task, "user_id", None)
                    if user_id:
                        task_data = {
                            "task_id": task_id,
                            "status": "Fail",
                            "progress": "failed",
                            "error_message": error_msg,
                        }
                        manager = get_websocket_manager()
                        run_async(manager.send_task_update(task_data, user_id))
                except Exception as ws_error:
                    logger.warning(f"WebSocket推送失败: {ws_error}")

                # 退还积分
                try:
                    run_async(refund_task_credits(db, task))
                except Exception as refund_error:
                    logger.error(f"退还积分失败: {refund_error}")

                return {"error": error_msg}

            elif api_status == "Queueing":
                # 排队中
                setattr(task, "status", TaskStatus.QUEUEING)

            elif api_status == "Processing":
                # 处理中
                setattr(task, "status", TaskStatus.PROCESSING)

            elif api_status == "Preparing":
                # 准备中
                setattr(task, "status", TaskStatus.PREPARING)

            else:
                # 继续等待，安排下次轮询
                db.commit()

                if old_status != new_status:
                    logger.info(
                        f"任务{task_id}状态更新: {old_status} -> {new_status}"
                    )

                    # 推送WebSocket通知
                    try:
                        user_id = getattr(task, "user_id", None)
                        if user_id:
                            task_data = {
                                "task_id": task_id,
                                "status": str(new_status),
                                "old_status": str(old_status),
                                "progress": (
                                    "processing"
                                    if new_status == TaskStatus.PROCESSING
                                    else "waiting"
                                ),
                            }
                            manager = get_websocket_manager()
                            run_async(
                                manager.send_task_update(task_data, user_id)
                            )
                    except Exception as ws_error:
                        logger.warning(f"WebSocket推送失败: {ws_error}")

                # 🔥 智能轮询策略 - 根据状态调整间隔
                current_status = getattr(task, "status", TaskStatus.PREPARING)
                if current_status in [
                    TaskStatus.PREPARING,
                    TaskStatus.QUEUEING,
                ]:
                    next_poll_delay = 10  # Preparing/Queueing阶段：10秒间隔
                elif current_status == TaskStatus.PROCESSING:
                    next_poll_delay = 30  # Processing阶段：30秒间隔
                else:
                    # 长时间无变更时逐渐增加间隔
                    poll_intervals = [10, 30, 60]  # 10秒→30秒→60秒
                    poll_index = min(poll_count // 3, len(poll_intervals) - 1)
                    next_poll_delay = poll_intervals[poll_index]

                # 🔥 差异化超时检查 - 基于视频时长和新的轮询间隔
                duration = int(getattr(task, "duration", 6))
                # 6秒视频：5分钟超时，平均20秒间隔，约15次轮询
                # 10秒视频：10分钟超时，平均25秒间隔，约24次轮询
                max_poll_count = 15 if duration <= 6 else 24

                if poll_count >= max_poll_count:
                    # 超时，标记任务失败
                    logger.warning(
                        f"任务{task_id}轮询超时，poll_count: {poll_count}"
                    )
                    setattr(task, "status", TaskStatus.FAIL)
                    setattr(task, "error_message", "任务处理超时")
                    setattr(task, "completed_at", datetime.now())
                    db.commit()

                    # 退还积分
                    try:
                        run_async(refund_task_credits(db, task))
                    except Exception as refund_error:
                        logger.error(f"退还积分失败: {refund_error}")

                    return {"error": "Task timeout"}

                logger.info(
                    f"任务{task_id}安排下次轮询: {next_poll_delay}秒后 "
                    f"(第{poll_count + 1}次轮询)"
                )

                # 安排下次轮询
                poll_video_generation_status.apply_async(
                    args=[task_id, poll_count + 1], countdown=next_poll_delay
                )

                return {
                    "status": "polling",
                    "current_status": new_status,
                    "poll_count": poll_count,
                }

        except MiniMaxError as e:
            logger.error(f"查询任务状态失败(MiniMax错误): {e.message}")

            # 处理特定错误码
            if e.status_code == 1008:  # 余额不足
                setattr(task, "status", TaskStatus.FAIL)
                setattr(task, "error_message", "MiniMax账户余额不足")
                db.commit()
                return {"error": "MiniMax account insufficient balance"}
            elif e.status_code == 1004:  # 内容违规
                setattr(task, "status", TaskStatus.FAIL)
                setattr(task, "error_message", "内容审核不通过")
                db.commit()
                return {"error": "Content moderation failed"}
            elif should_retry_error(e):
                # 可重试的错误，不更新任务状态，继续轮询
                logger.info(f"任务{task_id}查询状态遇到可重试错误，将重新轮询")

                # 🔥 对于错误重试，使用更长的间隔但保持计数
                poll_video_generation_status.apply_async(
                    args=[task_id, poll_count + 1],
                    countdown=180,  # 3分钟后重试
                )
                return {
                    "status": "polling",
                    "error": "temporary_error",
                    "poll_count": poll_count,
                }
            else:
                # 不可重试的错误
                setattr(task, "status", TaskStatus.FAIL)
                setattr(task, "error_message", f"API错误: {e.message}")
                db.commit()
                return {"error": f"API error: {e.message}"}

        except Exception as e:
            logger.error(f"查询任务状态失败: {e}")
            # 🔥 对于其他异常，也安排重试，使用智能计数
            poll_video_generation_status.apply_async(
                args=[task_id, poll_count + 1], countdown=180  # 3分钟后重试
            )
            return {
                "error": f"Status query failed: {str(e)}",
                "poll_count": poll_count,
            }

    except Exception as e:
        logger.error(f"轮询任务状态异常: {e}")
        return {"error": f"Polling failed: {str(e)}"}

    finally:
        db.close()


@celery_app.task(bind=True, max_retries=3)
def download_and_store_video(self, task_id: int):
    """
    下载并存储视频文件

    Args:
        task_id: 任务ID
    """
    db = next(get_db())
    try:
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if not task:
            logger.error(f"任务{task_id}不存在")
            return {"error": "Task not found"}

        # 检查任务状态
        if getattr(task, "status", None) != TaskStatus.SUCCESS:
            logger.warning(f"任务{task_id}状态不正确: {task.status}")
            return {"error": "Task status is not success"}

        # 获取文件ID
        file_id = getattr(task, "file_id", None)
        if not file_id:
            logger.error(f"任务{task_id}缺少file_id")
            return {"error": "Missing file_id"}

        try:
            logger.info(f"任务{task_id}开始处理视频文件, file_id: {file_id}")

            # 🔥 修复：首先获取下载链接，然后使用FileService进行完整处理
            try:
                download_url = run_async(
                    minimax_service.get_file_download_url(str(file_id))
                )
                logger.info(f"任务{task_id}获取下载链接成功: {download_url}")
            except Exception as e:
                logger.error(f"任务{task_id}获取下载链接失败: {e}")
                raise Exception(f"获取下载链接失败: {str(e)}")

            # 使用FileService进行完整的视频文件处理
            user_id = int(getattr(task, "user_id", 0))

            try:
                file_result = run_async(
                    file_service.process_video_file(
                        video_url=download_url,
                        task_id=task_id,
                        user_id=user_id,
                    )
                )
                logger.info(f"任务{task_id}文件处理成功")

            except Exception as e:
                logger.error(f"任务{task_id}FileService处理失败: {e}")
                # 降级处理：直接下载和上传
                try:
                    video_data = run_async(
                        minimax_service.download_video_file(file_id=file_id)
                    )

                    if not video_data:
                        raise Exception("下载的视频数据为空")

                    # 直接上传到OSS
                    upload_result = run_async(
                        file_service.upload_to_oss(
                            content=video_data,
                            filename=f"video_{task_id}.mp4",
                            content_type="video/mp4",
                        )
                    )

                    # 尝试生成缩略图
                    thumbnail_result = None
                    try:
                        thumbnail_data = run_async(
                            file_service.video_processor.extract_thumbnail(
                                video_data
                            )
                        )
                        thumbnail_result = run_async(
                            file_service.upload_to_oss(
                                content=thumbnail_data,
                                filename=f"thumbnail_{task_id}.jpg",
                                content_type="image/jpeg",
                            )
                        )
                    except Exception as thumb_error:
                        logger.warning(f"缩略图生成失败: {thumb_error}")

                    # 构造降级结果
                    file_result = {
                        "video_oss_key": upload_result["oss_key"],
                        "video_url": upload_result["file_url"],
                        "file_size": len(video_data),
                        "thumbnail_oss_key": (
                            thumbnail_result["oss_key"]
                            if thumbnail_result
                            else None
                        ),
                        "thumbnail_url": (
                            thumbnail_result["file_url"]
                            if thumbnail_result
                            else None
                        ),
                        "video_info": {
                            "duration": None,
                            "width": 0,
                            "height": 0,
                        },
                    }
                    logger.info(f"任务{task_id}降级处理成功")

                except Exception as fallback_error:
                    logger.error(
                        f"任务{task_id}降级处理也失败: {fallback_error}"
                    )
                    raise Exception(f"文件处理完全失败: {str(e)}")

            # 创建VideoFile记录
            from app.models.video_task import VideoFile

            video_file = VideoFile(
                task_id=task_id,
                user_id=user_id,
                filename=f"video_{task_id}.mp4",
                original_filename=f"video_{task_id}.mp4",
                oss_key=file_result["video_oss_key"],
                oss_url=file_result["video_url"],
                file_size=file_result["file_size"],
                duration=file_result.get("video_info", {}).get("duration"),
                resolution=(
                    f"{file_result.get('video_info', {}).get('width', 0)}x"
                    f"{file_result.get('video_info', {}).get('height', 0)}"
                ),
                format="mp4",
                thumbnail_oss_key=file_result.get("thumbnail_oss_key"),
                thumbnail_oss_url=file_result.get("thumbnail_url"),
                is_processed=True,
            )

            db.add(video_file)

            # 更新任务状态和URL
            setattr(task, "video_url", file_result["video_url"])
            if file_result.get("thumbnail_url"):
                setattr(task, "thumbnail_url", file_result["thumbnail_url"])

            # 🔥 修复：只有文件完全准备好后才标记为SUCCESS
            setattr(task, "status", TaskStatus.SUCCESS)
            setattr(task, "progress", 100)
            setattr(task, "completed_at", datetime.now())

            db.commit()

            # 🔥 推送最终完成通知
            try:
                user_id = getattr(task, "user_id", None)
                if user_id:
                    final_task_data = {
                        "task_id": task_id,
                        "status": "SUCCESS",
                        "progress": 100,
                        "message": "视频已准备就绪，可以下载了！",
                        "video_url": file_result["video_url"],
                        "thumbnail_url": file_result.get("thumbnail_url"),
                    }
                    manager = get_websocket_manager()
                    run_async(
                        manager.send_task_update(final_task_data, user_id)
                    )
            except Exception as ws_error:
                logger.warning(f"WebSocket推送最终完成通知失败: {ws_error}")

            logger.info(f"任务{task_id}视频存储完成")
            return {"success": True, "video_url": file_result["video_url"]}

        except Exception as e:
            logger.error(f"任务{task_id}视频处理失败: {e}")

            # 标记任务失败
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", f"视频处理失败: {str(e)}")
            setattr(task, "completed_at", datetime.now())
            db.commit()

            # 退还积分
            try:
                run_async(refund_task_credits(db, task))
            except Exception as refund_error:
                logger.error(f"退还积分失败: {refund_error}")

            # 重试逻辑
            if self.request.retries < self.max_retries:
                logger.info(f"任务{task_id}重试下载存储")
                raise self.retry(countdown=120, exc=e)  # 2分钟后重试

            return {"error": str(e)}

    except Exception as e:
        logger.error(f"下载存储任务{task_id}异常: {e}")

        # 如果任务存在，标记为失败
        task = db.query(VideoTask).filter(VideoTask.id == task_id).first()
        if task:
            setattr(task, "status", TaskStatus.FAIL)
            setattr(task, "error_message", f"下载存储异常: {str(e)}")
            setattr(task, "completed_at", datetime.now())
            db.commit()

            # 退还积分
            try:
                run_async(refund_task_credits(db, task))
            except Exception as refund_error:
                logger.error(f"退还积分失败: {refund_error}")

        return {"error": f"Download and store failed: {str(e)}"}

    finally:
        db.close()


@celery_app.task
def cleanup_expired_tasks():
    """清理过期任务"""
    db = next(get_db())
    try:
        # 清理24小时前失败的任务
        cutoff_time = datetime.now() - timedelta(hours=24)

        expired_tasks = (
            db.query(VideoTask)
            .filter(
                VideoTask.status == TaskStatus.FAIL,
                VideoTask.created_at < cutoff_time,
            )
            .all()
        )

        for task in expired_tasks:
            # 删除相关文件
            from app.models.video_task import VideoFile

            video_files = (
                db.query(VideoFile).filter(VideoFile.task_id == task.id).all()
            )

            for video_file in video_files:
                try:
                    # 删除OSS文件
                    oss_key = getattr(video_file, "oss_key", None)
                    if oss_key:
                        file_service.oss.delete_file(str(oss_key))

                    thumbnail_key = getattr(
                        video_file, "thumbnail_oss_key", None
                    )
                    if thumbnail_key:
                        file_service.oss.delete_file(str(thumbnail_key))

                except Exception as e:
                    logger.warning(f"删除文件失败: {e}")

                # 删除文件记录
                db.delete(video_file)

            # 删除任务记录
            db.delete(task)

        db.commit()

        logger.info(f"清理了 {len(expired_tasks)} 个过期任务")
        return {"cleaned_tasks": len(expired_tasks)}

    except Exception as e:
        logger.error(f"清理过期任务失败: {e}")
        db.rollback()
        return {"error": str(e)}

    finally:
        db.close()


@celery_app.task
def generate_task_statistics():
    """生成任务统计信息"""
    db = next(get_db())
    try:
        from sqlalchemy import func

        # 统计查询
        stats_query = (
            db.query(
                func.count(VideoTask.id).label("total_tasks"),
                func.sum(
                    func.case(
                        (VideoTask.status == TaskStatus.SUCCESS, 1), else_=0
                    )
                ).label("success_count"),
                func.sum(
                    func.case(
                        (VideoTask.status == TaskStatus.FAIL, 1), else_=0
                    )
                ).label("failed_count"),
                func.sum(VideoTask.credits_consumed).label("total_credits"),
            )
        ).first()

        if stats_query:
            # 计算成功率
            total_tasks = stats_query.total_tasks or 0
            success_count = stats_query.success_count or 0
            failed_count = stats_query.failed_count or 0
            total_credits = stats_query.total_credits or 0

            success_rate = (
                (success_count / total_tasks * 100) if total_tasks > 0 else 0
            )

            stats = {
                "timestamp": datetime.now().isoformat(),
                "total_tasks": total_tasks,
                "success_count": success_count,
                "failed_count": failed_count,
                "success_rate": round(success_rate, 2),
                "total_credits_consumed": total_credits,
            }

            logger.info(f"任务统计生成完成: {stats}")
            return stats
        else:
            return {"error": "No data available"}

    except Exception as e:
        logger.error(f"生成任务统计失败: {e}")
        return {"error": str(e)}

    finally:
        db.close()


# 定时任务配置

celery_app.conf.beat_schedule = {
    # 每小时清理过期任务
    "cleanup-expired-tasks": {
        "task": "app.tasks.video_tasks.cleanup_expired_tasks",
        "schedule": crontab(minute="0"),  # 每小时整点执行
    },
    # 每天生成统计报告
    "generate-daily-stats": {
        "task": "app.tasks.video_tasks.generate_task_statistics",
        "schedule": crontab(hour="0", minute="0"),  # 每天午夜执行
    },
    # 每小时清理过期图片文件
    "cleanup-expired-images": {
        "task": "app.tasks.video_tasks.cleanup_expired_images",
        "schedule": crontab(minute="30"),  # 每小时30分执行
    },
}

# 时区设置已在上面第40行的 conf.update() 中配置了 timezone="UTC"


@celery_app.task
def cleanup_expired_images():
    """
    清理过期的图片文件

    清理规则：
    - 成功任务：不清理源图片
    - 失败任务：24小时后清理
    - 异常任务：立即清理
    """
    db = next(get_db())
    try:
        from datetime import datetime, timedelta

        # 查找需要清理的任务
        # 1. 失败任务超过24小时
        failed_cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
        failed_tasks = (
            db.query(VideoTask)
            .filter(
                VideoTask.status == TaskStatus.FAIL,
                VideoTask.completed_at < failed_cutoff,
                VideoTask.first_frame_image_url.isnot(None),
            )
            .all()
        )

        # 2. 超时的准备中任务(视为异常)
        timeout_cutoff = datetime.now(timezone.utc) - timedelta(hours=1)
        timeout_tasks = (
            db.query(VideoTask)
            .filter(
                VideoTask.status.in_(
                    [TaskStatus.PREPARING, TaskStatus.QUEUEING]
                ),
                VideoTask.created_at < timeout_cutoff,
                VideoTask.first_frame_image_url.isnot(None),
            )
            .all()
        )

        cleanup_count = 0
        for task in failed_tasks + timeout_tasks:
            try:
                image_url = getattr(task, "first_frame_image_url", None)
                if image_url:
                    # 从URL提取OSS key
                    oss_key = extract_oss_key_from_url(image_url)
                    if oss_key:
                        # 删除OSS文件
                        success = file_service.oss.delete_file(oss_key)
                        if success:
                            cleanup_count += 1
                            # 清除数据库中的URL记录
                            setattr(task, "first_frame_image_url", None)
                            logger.info(
                                f"清理任务{task.id}的图片文件: {oss_key}"
                            )

            except Exception as e:
                logger.error(f"清理任务{task.id}图片文件失败: {e}")

        db.commit()
        logger.info(f"图片清理完成，共清理{cleanup_count}个文件")
        return {"cleaned_files": cleanup_count}

    except Exception as e:
        logger.error(f"图片清理任务失败: {e}")
        db.rollback()
        return {"error": str(e)}
    finally:
        db.close()


def extract_oss_key_from_url(url: str) -> Optional[str]:
    """从OSS URL中提取键名"""
    try:
        from urllib.parse import urlparse

        parsed = urlparse(url)
        # 移除开头的/
        return parsed.path.lstrip("/")
    except Exception:
        return None


def should_retry_error(error: Exception) -> bool:
    """
    判断错误是否应该重试

    Args:
        error: 异常对象

    Returns:
        是否应该重试
    """
    if isinstance(error, MiniMaxError):
        # 可重试的错误码
        retryable_codes = [429, 502, 504, 1026, 1027]
        return error.status_code in retryable_codes

    # 网络相关错误也可以重试
    error_str = str(error).lower()
    network_errors = ["timeout", "connection", "network", "dns"]
    return any(keyword in error_str for keyword in network_errors)


def get_retry_delay(error: Exception, retry_count: int) -> int:
    """
    根据错误类型和重试次数获取重试延迟

    Args:
        error: 异常对象
        retry_count: 当前重试次数

    Returns:
        重试延迟(秒)
    """
    if isinstance(error, MiniMaxError):
        if error.status_code == 429:  # 频率限制
            return min(60 * (2**retry_count), 300)  # 指数退避，最大5分钟
        elif error.status_code in [502, 504]:  # 服务器错误
            return min(30 * (2**retry_count), 120)  # 较短的延迟

    return 60  # 默认1分钟
