from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    Boolean,
    JSON,
    ForeignKey,
    Enum as SQLEnum,
    Float,
)

from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum


from app.database import Base


class TaskStatus(str, enum.Enum):
    """任务状态枚举"""

    PREPARING = "Preparing"
    QUEUEING = "Queueing"
    PROCESSING = "Processing"
    SUCCESS = "Success"
    FAIL = "Fail"


class TaskType(str, enum.Enum):
    """任务类型枚举"""

    TEXT_TO_VIDEO = "text_to_video"
    IMAGE_TO_VIDEO = "image_to_video"


class VideoTask(Base):
    """视频生成任务模型"""

    __tablename__ = "video_tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # 任务基本信息
    task_type = Column(SQLEnum(TaskType), nullable=False)
    status = Column(SQLEnum(TaskStatus), default=TaskStatus.PREPARING)
    minimax_task_id = Column(String(255), unique=True, index=True)

    # 生成参数
    model = Column(String(100), nullable=False)
    prompt = Column(Text)
    duration = Column(Integer, default=6)  # 视频时长(秒)
    resolution = Column(String(20), default="768P")  # 分辨率
    camera_movements = Column(JSON)  # 运镜方式数组
    prompt_optimizer = Column(Boolean, default=True)

    # 图片信息(图生视频)
    first_frame_image_url = Column(String(500))  # 首帧图片URL
    subject_reference_url = Column(String(500))  # 主体参考图片URL

    # 结果信息
    video_url = Column(String(500))  # 生成的视频URL
    thumbnail_url = Column(String(500))  # 缩略图URL
    file_id = Column(String(255))  # MiniMax文件ID
    error_message = Column(Text)  # 错误信息

    # 积分和费用
    credits_consumed = Column(Integer, default=30)  # 消耗积分
    credits_refunded = Column(Integer, default=0)  # 退还积分

    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    completed_at = Column(DateTime(timezone=True))

    # 关联关系
    user = relationship("User", back_populates="video_tasks")

    def __repr__(self):
        return (
            f"<VideoTask(id={self.id}, type={self.task_type}, "
            f"status={self.status})>"
        )


class VideoFile(Base):
    """视频文件模型"""

    __tablename__ = "video_files"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("video_tasks.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # 文件信息
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255))
    file_size = Column(Integer)  # 文件大小(字节)
    duration = Column(Float)  # 视频时长(秒)
    resolution = Column(String(20))  # 视频分辨率
    format = Column(String(10), default="mp4")

    # 存储信息
    original_video_url = Column(String(500))  # MiniMax API返回的原始视频URL
    oss_key = Column(String(500), nullable=False)  # OSS存储键
    oss_url = Column(String(500), nullable=False)  # OSS访问URL
    thumbnail_oss_key = Column(String(500))  # 缩略图OSS键
    thumbnail_oss_url = Column(String(500))  # 缩略图URL

    # 状态
    is_processed = Column(Boolean, default=False)  # 是否已处理
    is_deleted = Column(Boolean, default=False)

    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # 关联关系
    task = relationship("VideoTask")
    user = relationship("User")

    def __repr__(self):
        return f"<VideoFile(id={self.id}, filename={self.filename})>"
