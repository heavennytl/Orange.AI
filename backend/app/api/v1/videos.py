from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    status,
    UploadFile,
    File,
)
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from typing import Optional, List
import logging

from app.database import get_db
from app.core.auth import get_current_user
from app.config import settings
from app.models.user import User
from app.models.video_task import VideoTask, TaskStatus
from app.schemas.video_task import (
    VideoTaskCreate,
    VideoTaskResponse,
    VideoTaskList,
    TaskStats,
    QueueInfo,
    ModelInfo,
)
from app.services.video_service import video_service, VideoServiceError
from app.services.file_service import file_service, FileServiceError
from app.services.minimax_service import minimax_service
from app.services.subscription_service import SubscriptionService
from app.utils.camera_movements import (
    is_model_support_camera_movement,
    get_all_camera_movements,
    validate_camera_movements,
)


router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/models", response_model=List[ModelInfo])
async def get_supported_models():
    """
    获取支持的模型列表和配置信息
    """
    try:
        models_config = minimax_service.get_supported_models()
        models = []

        for model_name, config in models_config.items():
            models.append(
                ModelInfo(
                    name=model_name,
                    supports_camera_movement=config.get(
                        "supports_camera_movement", False
                    ),
                    max_duration=config.get("max_duration", 6),
                    default_duration=config.get("default_duration", 6),
                    supports_text_to_video=True,
                    supports_image_to_video=model_name.startswith("I2V")
                    or model_name == "MiniMax-Hailuo-02",
                )
            )

        return models

    except Exception as e:
        logger.error(f"获取模型列表失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取模型列表失败",
        )


@router.get("/camera-movements")
async def get_camera_movements():
    """
    获取所有支持的运镜方式
    """
    try:
        movements = get_all_camera_movements()
        return {
            "movements": movements,
            "max_selections": 3,
            "description": "最多可选择3种运镜方式，运镜功能仅在支持的模型中可用",
        }

    except Exception as e:
        logger.error(f"获取运镜方式失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取运镜方式失败",
        )


@router.post("/upload-image")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    上传图片并生成普通URL

    - **file**: 图片文件 (JPG/JPEG/PNG)
    """
    try:
        # 1. 验证图片格式和尺寸
        image_data = await file_service.validate_image_upload(file)

        # 2. 生成OSS键
        oss_key = file_service.generate_file_key(
            user_id=current_user.id,
            file_type="image",
            extension=image_data["format"],
        )

        # 3. 上传到OSS，返回普通URL
        file_url = file_service.oss.upload_file(
            oss_key, image_data["content"], image_data["content_type"]
        )

        logger.info(
            f"用户{current_user.id}上传图片成功: "
            f"大小={image_data['file_size']}字节, "
            f"格式={image_data['format']}"
        )

        return {
            "image_url": file_url,  # 🔥 普通URL
            "oss_key": oss_key,
            "file_size": str(image_data["file_size"]),
            "format": image_data["format"],
            "dimensions": {
                "width": image_data["size"][0],
                "height": image_data["size"][1],
            },
        }

    except FileServiceError as e:
        logger.warning(f"图片上传失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)
        )
    except Exception as e:
        logger.error(f"图片上传异常: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="图片上传失败，请稍后重试",
        )


@router.post("/generate", response_model=VideoTaskResponse)
async def create_video_generation_task(
    task_data: VideoTaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    创建视频生成任务

    - **task_type**: 任务类型 (text_to_video/image_to_video)
    - **model**: 模型选择
    - **prompt**: 提示词 (最多2000字符)
    - **duration**: 视频时长 (6或10秒)
    - **resolution**: 分辨率 (720p/1080p)
    - **camera_movements**: 运镜方式 (最多3种)
    - **prompt_optimizer**: 是否启用提示词优化
    - **first_frame_image_url**: 首帧图片URL (图生视频)
    - **subject_reference_image_url**: 主体参考图片URL (图生视频)
    """
    try:
        # 验证模型是否支持
        if not minimax_service.is_model_supported(task_data.model.value):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"不支持的模型: {task_data.model.value}",
            )

        # 验证运镜功能
        camera_movements = None
        if task_data.camera_movements:
            movements_list = [cm.value for cm in task_data.camera_movements]

            # 验证运镜方式
            validation = validate_camera_movements(movements_list)
            if not validation["valid"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"运镜方式验证失败: {', '.join(validation['errors'])}",
                )

            # 检查模型是否支持运镜
            if not is_model_support_camera_movement(task_data.model.value):
                logger.warning(
                    f"模型 {task_data.model.value} 不支持运镜功能，将忽略运镜参数"
                )
                camera_movements = None
            else:
                camera_movements = movements_list

        # 创建任务
        task = await video_service.create_video_task(
            db=db,
            user_id=current_user.id,
            task_type=task_data.task_type.value,
            prompt=task_data.prompt,
            model=task_data.model.value,
            duration=task_data.duration or 6,
            resolution=task_data.resolution or "720p",
            camera_movements=camera_movements,
            first_frame_image_url=task_data.first_frame_image_url,
            prompt_optimizer=task_data.prompt_optimizer or True,
        )

        logger.info(
            f"用户{current_user.id}创建视频任务{task.id}: "
            f"模型={task.model}, 类型={task.task_type}, 运镜={camera_movements}"
        )

        return VideoTaskResponse.from_orm(task)

    except HTTPException:
        raise  # 重新抛出HTTP异常
    except VideoServiceError as e:
        logger.warning(f"创建任务失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)
        )
    except Exception as e:
        logger.error(f"创建任务异常: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="任务创建失败，请稍后重试",
        )


@router.get("/tasks", response_model=VideoTaskList)
async def get_user_video_tasks(
    page: int = Query(1, ge=1, description="页码"),
    per_page: int = Query(20, ge=1, le=100, description="每页数量"),
    status_filter: Optional[str] = Query(None, description="状态过滤"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    获取用户视频任务列表

    - **page**: 页码 (从1开始)
    - **per_page**: 每页数量 (1-100)
    - **status_filter**: 状态过滤
    """
    try:
        # 计算偏移量
        offset = (page - 1) * per_page

        # 获取任务列表
        tasks = video_service.get_user_tasks(
            db=db,
            user_id=current_user.id,
            status=status_filter,
            limit=per_page,
            offset=offset,
        )

        # 计算总数
        total = (
            len(tasks)
            if not status_filter
            else db.query(VideoTask)
            .filter(VideoTask.user_id == current_user.id)
            .count()
        )

        # 转换为响应格式
        task_responses = [VideoTaskResponse.from_orm(task) for task in tasks]

        has_more = len(tasks) == per_page

        return VideoTaskList(
            tasks=task_responses,
            total=total,
            page=page,
            per_page=per_page,
            has_more=has_more,
        )

    except VideoServiceError as e:
        logger.warning(f"获取任务列表失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(e)
        )
    except Exception as e:
        logger.error(f"获取任务列表异常: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取任务列表失败",
        )


@router.get("/tasks/{task_id}", response_model=VideoTaskResponse)
async def get_video_task_detail(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    获取指定任务详情
    """
    try:
        task = video_service.get_task_by_id(db, task_id, current_user.id)
        if not task:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="任务不存在或无权访问",
            )
        return VideoTaskResponse.from_orm(task)

    except VideoServiceError as e:
        logger.warning(f"获取任务{task_id}详情失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(e)
        )
    except Exception as e:
        logger.error(f"获取任务详情异常: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取任务详情失败",
        )


@router.get("/stats", response_model=TaskStats)
async def get_user_task_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    获取用户任务统计信息
    """
    try:
        stats = video_service.get_user_stats(db, current_user.id)
        return TaskStats(**stats)

    except Exception as e:
        logger.error(f"获取用户统计失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取统计信息失败",
        )


@router.get("/queue", response_model=QueueInfo)
async def get_queue_info(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    获取当前队列信息
    """
    try:
        from app.models.video_task import VideoTask, TaskStatus
        from sqlalchemy import and_

        # 查询全局队列长度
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

        # 查询用户在队列中的位置
        user_queue_position = None
        user_active_tasks = (
            db.query(VideoTask)
            .filter(
                and_(
                    VideoTask.user_id == current_user.id,
                    VideoTask.status.in_(
                        [
                            TaskStatus.PREPARING,
                            TaskStatus.QUEUEING,
                            TaskStatus.PROCESSING,
                        ]
                    ),
                )
            )
            .order_by(VideoTask.created_at.asc())
            .first()
        )

        if user_active_tasks:
            # 计算用户任务在队列中的位置
            position = (
                db.query(VideoTask)
                .filter(
                    and_(
                        VideoTask.status.in_(
                            [TaskStatus.PREPARING, TaskStatus.QUEUEING]
                        ),
                        VideoTask.created_at < user_active_tasks.created_at,
                    )
                )
                .count()
            )
            user_queue_position = position + 1

        # 预估等待时间 (简单算法: 每个任务平均5分钟)
        estimated_wait_time = max(0, global_queue * 5)

        return QueueInfo(
            current_queue_length=global_queue,
            estimated_wait_time=estimated_wait_time,
            user_queue_position=user_queue_position,
        )

    except Exception as e:
        logger.error(f"获取队列信息失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取队列信息失败",
        )


@router.get("/download/{task_id}")
async def download_video(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    下载视频文件 (根据用户套餐自动处理水印)

    - **task_id**: 任务ID
    """
    # 🔥 添加调试日志
    logger.info(
        f"🔽 下载请求开始 - 任务ID: {task_id}, "
        f"用户ID: {current_user.id}, 用户邮箱: {current_user.email}"
    )

    try:
        # 1. 验证任务权限
        task = video_service.get_task_by_id(db, task_id, current_user.id)
        if not task:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="任务不存在或无权访问",
            )

        # 2. 检查视频是否完成
        if getattr(task, "status", None) != TaskStatus.SUCCESS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="视频尚未生成完成",
            )

        # 3. 获取视频文件信息
        from app.models.video_task import VideoFile

        video_file = (
            db.query(VideoFile).filter(VideoFile.task_id == task_id).first()
        )

        if not video_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="视频文件不存在"
            )

        # 4. 获取用户订阅信息
        subscription_service = SubscriptionService(db)
        subscription = subscription_service.get_user_subscription(
            current_user.id
        )

        # 5. 根据用户套餐处理下载
        from app.models.subscription import SubscriptionTier

        user_tier = getattr(subscription, "tier", SubscriptionTier.FREE)

        # 🔥 修复：正确处理订阅层级比较（字符串 vs 枚举）
        is_free_user = (
            user_tier == SubscriptionTier.FREE or
            user_tier == "free" or
            user_tier is None
        )

        # 🔥 添加调试日志
        logger.info(
            f"🔍 用户订阅检查 - 用户ID: {current_user.id}, "
            f"订阅层级: {user_tier} (类型: {type(user_tier)}), "
            f"是否免费用户: {is_free_user}"
        )

        if is_free_user:
            # Free用户需要添加水印
            logger.info(f"🎯 免费用户下载处理开始 - 用户ID: {current_user.id}")

            oss_key = getattr(video_file, "oss_key", None)
            if not oss_key:
                logger.error(f"❌ 视频文件OSS键不存在 - 任务ID: {task_id}")
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="视频文件路径不存在",
                )

            logger.info(f"📁 视频文件OSS键: {oss_key}")

            try:
                logger.info(f"🔄 开始创建水印视频 - OSS键: {oss_key}")
                # 创建带水印的下载链接
                watermarked_url = (
                    await file_service.create_watermarked_video_url(
                        oss_key=oss_key, user_subscription_tier="FREE"
                    )
                )
                logger.info(f"✅ 水印视频创建成功 - URL: {watermarked_url}")

                return RedirectResponse(
                    url=watermarked_url, status_code=status.HTTP_302_FOUND
                )

            except Exception as e:
                logger.error(
                    f"免费用户水印处理失败 - 任务ID: {task_id}, "
                    f"OSS键: {oss_key}, 错误: {e}"
                )
                # 免费用户必须获得带水印的视频，处理失败时应该提示用户稍后重试
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="视频水印处理中，请稍后重试下载",
                )
        else:
            # 付费用户直接下载无水印版本
            logger.info(
                f"💎 付费用户下载处理 - 用户ID: {current_user.id}, "
                f"订阅层级: {user_tier}"
            )

            normal_url = getattr(video_file, "oss_url", None)
            if not normal_url:
                logger.error(f"❌ 视频文件URL不存在 - 任务ID: {task_id}")
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="视频文件不可访问",
                )

            logger.info(f"✅ 返回原始视频URL: {normal_url}")
            return RedirectResponse(
                url=normal_url, status_code=status.HTTP_302_FOUND
            )

    except VideoServiceError as e:
        logger.warning(f"下载任务{task_id}视频失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(e)
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"下载视频异常: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="视频下载失败",
        )


@router.delete("/task/{task_id}")
async def delete_video_task_by_id(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    删除用户的视频任务 (按任务ID)

    - **task_id**: 要删除的任务ID
    """
    try:
        # 1. 验证任务权限
        task = video_service.get_task_by_id(db, task_id, current_user.id)
        if not task:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="任务不存在或无权访问",
            )

        # 2. 删除关联的视频文件记录 (但保留OSS文件)
        from app.models.video_task import VideoFile

        video_file = (
            db.query(VideoFile).filter(VideoFile.task_id == task_id).first()
        )
        if video_file:
            # 标记为删除，不实际删除OSS文件
            setattr(video_file, "is_deleted", True)

        # 3. 删除任务记录
        db.delete(task)
        db.commit()

        logger.info(f"用户{current_user.id}删除任务{task_id}")
        return {"message": "任务删除成功"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"删除任务失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="删除任务失败",
        )


@router.get("/my-works", response_model=List[VideoTaskResponse])
async def get_my_video_works(
    limit: int = Query(20, le=50, description="每页数量，最多50个"),
    offset: int = Query(0, ge=0, description="偏移量"),
    status_filter: Optional[str] = Query(None, description="状态过滤"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    获取用户的视频作品列表

    - **limit**: 每页数量，最多50个
    - **offset**: 偏移量，用于分页
    - **status_filter**: 可选的状态过滤 (success/processing/failed等)
    """
    try:
        tasks = video_service.get_user_tasks(
            db=db,
            user_id=current_user.id,
            status=status_filter,
            limit=limit,
            offset=offset,
        )

        # 转换为响应格式
        results = []
        for task in tasks:
            # 获取关联的视频文件信息
            video_file = None
            if getattr(task, "status", None) == TaskStatus.SUCCESS:
                from app.models.video_task import VideoFile

                video_file = (
                    db.query(VideoFile)
                    .filter(VideoFile.task_id == task.id)
                    .first()
                )

            # 构建响应数据
            task_data = {
                "id": getattr(task, "id", 0),
                "user_id": getattr(task, "user_id", 0),
                "task_type": str(getattr(task, "task_type", "")),
                "model": str(getattr(task, "model", "")),
                "prompt": str(getattr(task, "prompt", "")),
                "duration": getattr(task, "duration", 6),
                "resolution": str(getattr(task, "resolution", "768P")),
                "camera_movements": getattr(task, "camera_movements", []),
                "status": str(getattr(task, "status", "")),
                "progress": int(getattr(task, "progress", 0)),
                "credits_consumed": int(getattr(task, "credits_consumed", 0)),
                "error_message": getattr(task, "error_message", None),
                "minimax_task_id": getattr(task, "minimax_task_id", None),
                "file_id": getattr(task, "file_id", None),
                "video_url": getattr(task, "video_url", None),
                "created_at": getattr(task, "created_at", None),
                "completed_at": getattr(task, "completed_at", None),
            }

            # 如果有视频文件，添加文件信息
            if video_file:
                # 🔥 生成普通URL而不是使用存储的URL
                thumbnail_url = None
                if getattr(video_file, "thumbnail_oss_key", None):
                    thumbnail_url = (
                        f"https://{settings.ALIYUN_OSS_BUCKET}."
                        f"{settings.ALIYUN_OSS_ENDPOINT}/"
                        f"{video_file.thumbnail_oss_key}"
                    )

                task_data.update(
                    {
                        "thumbnail_url": thumbnail_url,
                        "file_size": getattr(video_file, "file_size", 0),
                        "video_duration": getattr(video_file, "duration", 0),
                    }
                )

            results.append(VideoTaskResponse(**task_data))

        return results

    except Exception as e:
        logger.error(f"获取用户作品失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取作品列表失败",
        )


@router.get("/preview/{task_id}")
async def preview_video(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    获取视频预览信息 (缩略图、基本信息等)

    - **task_id**: 任务ID
    """
    try:
        # 1. 验证任务权限
        task = video_service.get_task_by_id(db, task_id, current_user.id)
        if not task:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="任务不存在或无权访问",
            )

        # 2. 获取视频文件信息
        from app.models.video_task import VideoFile

        video_file = (
            db.query(VideoFile).filter(VideoFile.task_id == task_id).first()
        )

        if not video_file:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="视频文件不存在",
            )

        # 3. 生成预览信息
        thumbnail_url = None
        if getattr(video_file, "thumbnail_oss_key", None):
            # 🔥 使用普通URL，统一简化实现
            thumbnail_url = (
                f"https://{settings.ALIYUN_OSS_BUCKET}."
                f"{settings.ALIYUN_OSS_ENDPOINT}/"
                f"{video_file.thumbnail_oss_key}"
            )

        preview_info = {
            "task_id": task_id,
            "status": str(getattr(task, "status", "")),
            "prompt": str(getattr(task, "prompt", "")),
            "model": str(getattr(task, "model", "")),
            "duration": getattr(video_file, "duration", 0),
            "resolution": str(getattr(video_file, "resolution", "")),
            "file_size": getattr(video_file, "file_size", 0),
            "thumbnail_url": thumbnail_url,
            "created_at": getattr(task, "created_at", None),
        }

        return preview_info

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取视频预览失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取预览信息失败",
        )
