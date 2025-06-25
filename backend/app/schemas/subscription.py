from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

from app.models.subscription import SubscriptionTier, SubscriptionStatus


class SubscriptionTierConfig(BaseModel):
    """套餐配置响应模型"""

    tier: SubscriptionTier
    name: str
    name_zh: str
    price_monthly: float
    price_yearly: float
    credits_monthly: int
    lifetime_videos: Optional[int]
    features: List[str]
    features_zh: List[str]
    popular: bool


class UserQuotaBase(BaseModel):
    """用户配额基础模型"""

    total_credits: int
    used_credits: int
    remaining_credits: int
    lifetime_video_count: int
    lifetime_max_videos: int


class UserQuotaCreate(UserQuotaBase):
    """创建用户配额模型"""

    user_id: int
    subscription_id: int


class UserQuotaUpdate(BaseModel):
    """更新用户配额模型"""

    total_credits: Optional[int] = None
    used_credits: Optional[int] = None
    remaining_credits: Optional[int] = None
    lifetime_video_count: Optional[int] = None


class UserQuotaResponse(UserQuotaBase):
    """用户配额响应模型"""

    id: int
    user_id: int
    subscription_id: int
    credits_reset_date: Optional[datetime]
    last_reset_date: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SubscriptionBase(BaseModel):
    """订阅基础模型"""

    tier: SubscriptionTier
    status: SubscriptionStatus


class SubscriptionCreate(BaseModel):
    """创建订阅模型"""

    user_id: int
    tier: SubscriptionTier
    paypal_subscription_id: Optional[str] = None
    paypal_plan_id: Optional[str] = None


class SubscriptionUpdate(BaseModel):
    """更新订阅模型"""

    tier: Optional[SubscriptionTier] = None
    status: Optional[SubscriptionStatus] = None
    paypal_subscription_id: Optional[str] = None
    paypal_plan_id: Optional[str] = None
    current_period_start: Optional[datetime] = None
    current_period_end: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None


class SubscriptionResponse(SubscriptionBase):
    """订阅响应模型"""

    id: int
    user_id: int
    paypal_subscription_id: Optional[str]
    paypal_plan_id: Optional[str]
    current_period_start: Optional[datetime]
    current_period_end: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    cancelled_at: Optional[datetime]

    # 嵌套配额信息
    quota: Optional[UserQuotaResponse]

    class Config:
        from_attributes = True


class SubscriptionWithConfig(SubscriptionResponse):
    """包含套餐配置的订阅响应模型"""

    config: SubscriptionTierConfig


class SubscriptionUpgradeRequest(BaseModel):
    """订阅升级请求模型"""

    new_tier: SubscriptionTier
    billing_cycle: str = "monthly"  # monthly 或 yearly
    paypal_plan_id: Optional[str] = None


class SubscriptionCancelRequest(BaseModel):
    """订阅取消请求模型"""

    reason: Optional[str] = None
    cancel_at_period_end: bool = True


class QuotaUsageRequest(BaseModel):
    """配额使用请求模型"""

    credits_to_consume: int
    operation_type: str  # "video_generation" 等
    description: Optional[str] = None


class QuotaRefundRequest(BaseModel):
    """配额退款请求模型"""

    credits_to_refund: int
    reason: str
    reference_id: Optional[int] = None  # 关联的任务ID等


class SubscriptionStatsResponse(BaseModel):
    """订阅统计响应模型"""

    user_id: int
    current_tier: SubscriptionTier
    current_status: SubscriptionStatus
    total_credits: int
    used_credits: int
    remaining_credits: int
    usage_percentage: float
    days_until_reset: Optional[int]
    lifetime_video_count: int
    can_generate_video: bool
    next_reset_date: Optional[datetime]


class AllTiersResponse(BaseModel):
    """所有套餐配置响应模型"""

    tiers: List[SubscriptionTierConfig]
    current_user_tier: Optional[SubscriptionTier] = None
