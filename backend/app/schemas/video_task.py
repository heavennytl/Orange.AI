from pydantic import BaseModel, Field, validator
from typing import Optional, List
from datetime import datetime
from enum import Enum


class TaskStatus(str, Enum):
    """任务状态枚举"""

    PREPARING = "Preparing"
    QUEUEING = "Queueing"
    PROCESSING = "Processing"
    SUCCESS = "Success"
    FAIL = "Fail"


class TaskType(str, Enum):
    """任务类型枚举"""

    TEXT_TO_VIDEO = "text_to_video"
    IMAGE_TO_VIDEO = "image_to_video"


class VideoModel(str, Enum):
    """MiniMax视频模型枚举"""

    HAILUO_02 = "MiniMax-Hailuo-02"
    T2V_01_DIRECTOR = "T2V-01-Director"
    T2V_01 = "T2V-01"
    I2V_01_DIRECTOR = "I2V-01-Director"
    I2V_01_LIVE = "I2V-01-live"
    I2V_01 = "I2V-01"
    S2V_01 = "S2V-01"


class CameraMovement(str, Enum):
    """运镜方式枚举"""

    LEFT_MOVE = "左移"
    RIGHT_MOVE = "右移"
    LEFT_SHAKE = "左摇"
    RIGHT_SHAKE = "右摇"
    PUSH_IN = "推进"
    PULL_OUT = "拉远"
    UP_MOVE = "上升"
    DOWN_MOVE = "下降"
    UP_SHAKE = "上摇"
    DOWN_SHAKE = "下摇"
    ZOOM_IN = "变焦推近"
    ZOOM_OUT = "变焦拉远"
    SHAKE = "晃动"
    FOLLOW = "跟随"
    FIXED = "固定"


class VideoTaskCreate(BaseModel):
    """创建视频任务请求"""

    task_type: TaskType
    model: VideoModel
    prompt: str = Field(
        ..., max_length=2000, description="提示词，最多2000字符"
    )
    duration: Optional[int] = Field(6, description="视频时长(秒)，6或10")
    resolution: Optional[str] = Field(
        "768P", description="分辨率：720P/768P/1080P"
    )
    camera_movements: Optional[List[CameraMovement]] = Field(
        None, description="运镜方式，最多3种"
    )
    prompt_optimizer: Optional[bool] = Field(
        True, description="是否启用提示词优化"
    )

    # 图片转视频参数
    first_frame_image: Optional[str] = Field(
        None, description="首帧图片base64"
    )
    subject_reference_image: Optional[str] = Field(
        None, description="主体参考图片base64"
    )

    @validator("duration")
    def validate_duration(cls, v):
        if v not in [6, 10]:
            raise ValueError("视频时长只能是6秒或10秒")
        return v

    @validator("resolution")
    def validate_resolution(cls, v):
        if v not in ["720P", "768P", "1080P"]:
            raise ValueError("分辨率只能是720P、768P或1080P")
        return v

    @validator("prompt")
    def validate_prompt(cls, v):
        if not v or not v.strip():
            raise ValueError("提示词不能为空")
        return v.strip()

    @validator("camera_movements")
    def validate_camera_movements(cls, v, values):
        if v and len(v) > 3:
            raise ValueError("最多只能选择3种运镜方式")
        # 检查模型是否支持运镜
        model = values.get("model")
        if v and model not in [
            VideoModel.HAILUO_02,
            VideoModel.T2V_01_DIRECTOR,
            VideoModel.I2V_01_DIRECTOR,
        ]:
            raise ValueError(f"模型{model}不支持运镜控制")
        return v


class VideoTaskResponse(BaseModel):
    """视频任务响应"""

    id: int
    user_id: int
    task_type: TaskType
    status: TaskStatus
    minimax_task_id: Optional[str]

    # 生成参数
    model: str
    prompt: Optional[str]
    duration: int
    resolution: str
    camera_movements: Optional[List[str]]
    prompt_optimizer: bool

    # 图片信息
    first_frame_image_url: Optional[str]
    subject_reference_url: Optional[str]

    # 结果信息
    video_url: Optional[str]
    thumbnail_url: Optional[str]
    file_id: Optional[str]
    error_message: Optional[str]

    # 积分信息
    credits_consumed: int
    credits_refunded: int

    # 时间戳
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class VideoTaskList(BaseModel):
    """任务列表响应"""

    tasks: List[VideoTaskResponse]
    total: int
    page: int
    per_page: int
    has_more: bool


class VideoTaskUpdate(BaseModel):
    """更新任务状态"""

    status: Optional[TaskStatus]
    minimax_task_id: Optional[str]
    video_url: Optional[str]
    thumbnail_url: Optional[str]
    file_id: Optional[str]
    error_message: Optional[str]
    completed_at: Optional[datetime]


class VideoFileResponse(BaseModel):
    """视频文件响应"""

    id: int
    task_id: int
    user_id: int
    filename: str
    original_filename: Optional[str]
    file_size: Optional[int]
    duration: Optional[float]
    resolution: Optional[str]
    format: str
    oss_key: str
    oss_url: str
    thumbnail_oss_key: Optional[str]
    thumbnail_oss_url: Optional[str]
    is_processed: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskStats(BaseModel):
    """任务统计信息"""

    total_tasks: int
    success_count: int
    failed_count: int
    processing_count: int
    credits_consumed: int
    credits_refunded: int


class QueueInfo(BaseModel):
    """队列信息"""

    current_queue_length: int
    estimated_wait_time: int  # 预估等待时间(分钟)
    user_queue_position: Optional[int]  # 用户在队列中的位置


class ModelInfo(BaseModel):
    """模型信息"""

    name: str = Field(..., description="模型名称")
    supports_camera_movement: bool = Field(
        False, description="是否支持运镜功能"
    )
    max_duration: int = Field(6, description="最大视频时长(秒)")
    default_duration: int = Field(6, description="默认视频时长(秒)")
    supports_text_to_video: bool = Field(
        True, description="是否支持文本转视频"
    )
    supports_image_to_video: bool = Field(
        False, description="是否支持图像转视频"
    )
