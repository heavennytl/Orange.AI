from sqlalchemy import Column, Integer, String, DateTime, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.database import Base


class SubscriptionTier(str, enum.Enum):
    """订阅套餐等级"""

    FREE = "free"
    STANDARD = "standard"
    PRO = "pro"
    ULTIMATE = "ultimate"


class SubscriptionStatus(str, enum.Enum):
    """订阅状态"""

    ACTIVE = "active"
    CANCELLED = "cancelled"
    EXPIRED = "expired"
    SUSPENDED = "suspended"
    PENDING = "pending"


class Subscription(Base):
    """用户订阅表"""

    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tier = Column(
        Enum(SubscriptionTier), nullable=False, default=SubscriptionTier.FREE
    )
    status = Column(
        Enum(SubscriptionStatus),
        nullable=False,
        default=SubscriptionStatus.ACTIVE,
    )

    # PayPal 相关信息
    paypal_subscription_id = Column(String(255), unique=True, nullable=True)
    paypal_plan_id = Column(String(255), nullable=True)

    # 订阅周期信息
    current_period_start = Column(DateTime(timezone=True), nullable=True)
    current_period_end = Column(DateTime(timezone=True), nullable=True)

    # 元数据
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    cancelled_at = Column(DateTime(timezone=True), nullable=True)

    # 关联关系
    user = relationship("User", back_populates="subscription")
    quota = relationship(
        "UserQuota", back_populates="subscription", uselist=False
    )

    def __repr__(self):
        return (
            f"<Subscription(id={self.id}, user_id={self.user_id}, "
            f"tier={self.tier}, status={self.status})>"
        )


class UserQuota(Base):
    """用户配额表"""

    __tablename__ = "user_quotas"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    subscription_id = Column(
        Integer, ForeignKey("subscriptions.id"), nullable=False
    )

    # 积分配额
    total_credits = Column(Integer, nullable=False, default=0)
    used_credits = Column(Integer, nullable=False, default=0)
    remaining_credits = Column(Integer, nullable=False, default=0)

    # 月度重置相关 (仅付费用户)
    credits_reset_date = Column(DateTime(timezone=True), nullable=True)
    last_reset_date = Column(DateTime(timezone=True), nullable=True)

    # Free用户的生命周期使用次数
    lifetime_video_count = Column(Integer, nullable=False, default=0)
    lifetime_max_videos = Column(Integer, nullable=False, default=2)

    # 元数据
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # 关联关系
    user = relationship("User", back_populates="quota")
    subscription = relationship("Subscription", back_populates="quota")

    def __repr__(self):
        return (
            f"<UserQuota(id={self.id}, user_id={self.user_id}, "
            f"remaining_credits={self.remaining_credits})>"
        )


# 套餐配置常量
SUBSCRIPTION_TIERS_CONFIG = {
    SubscriptionTier.FREE: {
        "name": "Free",
        "name_zh": "免费版",
        "price_monthly": 0,
        "price_yearly": 0,
        "credits_monthly": 0,  # Free用户无月度积分
        "lifetime_videos": 2,  # 生命周期2次
        "features": [
            "2 lifetime video generations",
            "Basic text-to-video",
            "Standard quality",
            "Watermarked downloads",
        ],
        "features_zh": [
            "生命周期2次视频生成",
            "基础文本转视频",
            "标准质量",
            "下载带水印",
        ],
        "popular": False,
    },
    SubscriptionTier.STANDARD: {
        "name": "Standard",
        "name_zh": "标准版",
        "price_monthly": 9.99,
        "price_yearly": 99.99,
        "credits_monthly": 50,
        "lifetime_videos": None,  # 无限制
        "features": [
            "50 monthly video credits",
            "Text & image to video",
            "HD quality output",
            "No watermarks",
            "Basic camera movements",
        ],
        "features_zh": [
            "每月50积分视频生成",
            "文本和图片转视频",
            "高清质量输出",
            "无水印下载",
            "基础运镜功能",
        ],
        "popular": False,
    },
    SubscriptionTier.PRO: {
        "name": "Pro",
        "name_zh": "专业版",
        "price_monthly": 19.99,
        "price_yearly": 199.99,
        "credits_monthly": 150,
        "lifetime_videos": None,
        "features": [
            "150 monthly video credits",
            "All generation modes",
            "Premium quality",
            "Advanced camera movements",
            "Priority processing",
            "Extended video length",
        ],
        "features_zh": [
            "每月150积分视频生成",
            "所有生成模式",
            "优质输出",
            "高级运镜功能",
            "优先处理",
            "更长视频时长",
        ],
        "popular": True,  # Most Popular
    },
    SubscriptionTier.ULTIMATE: {
        "name": "Ultimate",
        "name_zh": "旗舰版",
        "price_monthly": 39.99,
        "price_yearly": 399.99,
        "credits_monthly": 400,
        "lifetime_videos": None,
        "features": [
            "400 monthly video credits",
            "All premium features",
            "4K quality output",
            "Unlimited camera movements",
            "Fastest processing",
            "Commercial license",
            "API access",
        ],
        "features_zh": [
            "每月400积分视频生成",
            "所有高级功能",
            "4K质量输出",
            "无限运镜组合",
            "最快处理速度",
            "商业许可",
            "API访问",
        ],
        "popular": False,
    },
}
