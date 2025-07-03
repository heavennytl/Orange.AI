from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Enum,
    Numeric,
    Text,
    Boolean,
    JSON,
)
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


class SubscriptionPlan(Base):
    """订阅套餐配置表"""

    __tablename__ = "subscription_plans"

    id = Column(Integer, primary_key=True, index=True)
    tier = Column(Enum(SubscriptionTier), nullable=False, unique=True)

    # 基本信息
    name = Column(String(100), nullable=False)
    name_zh = Column(String(100), nullable=False)
    description = Column(Text)
    description_zh = Column(Text)

    # 价格信息
    price_monthly = Column(Numeric(10, 2), nullable=False, default=0)
    price_yearly = Column(Numeric(10, 2), nullable=False, default=0)
    original_price_monthly = Column(Numeric(10, 2))  # 原价，用于显示划线价格
    original_price_yearly = Column(Numeric(10, 2))  # 原价，用于显示划线价格

    # 积分配置
    credits_monthly = Column(Integer, nullable=False, default=0)
    credits_yearly = Column(Integer, nullable=False, default=0)

    # 免费用户生命周期限制
    lifetime_video_limit = Column(Integer)  # 仅用于FREE套餐

    # 功能特性
    features = Column(JSON)  # 英文特性列表
    features_zh = Column(JSON)  # 中文特性列表

    # 显示配置
    is_popular = Column(Boolean, default=False)
    button_text = Column(String(100))
    button_text_zh = Column(String(100))
    color = Column(String(20))  # 主题颜色
    bg_color = Column(String(50))  # 背景颜色

    # PayPal配置
    paypal_plan_id_monthly = Column(String(255))
    paypal_plan_id_yearly = Column(String(255))

    # 业务配置
    max_concurrent_tasks = Column(Integer, default=1)
    priority_level = Column(
        String(20), default="normal"
    )  # low, normal, high, highest
    max_video_duration = Column(Integer, default=6)  # 最大视频时长(秒)
    max_resolution = Column(String(20), default="720P")  # 最高分辨率

    # 状态
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)  # 显示顺序

    # 时间戳
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    def __repr__(self):
        return f"<SubscriptionPlan(tier={self.tier}, name={self.name})>"


class Subscription(Base):
    """用户订阅表"""

    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    plan_id = Column(
        Integer, ForeignKey("subscription_plans.id"), nullable=False
    )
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
    billing_cycle = Column(String(20), default="monthly")  # monthly, yearly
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
    plan = relationship("SubscriptionPlan")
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


# 保留旧的配置常量以确保向后兼容，但标记为废弃
# TODO: 在完成数据迁移后删除此配置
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
        "price_monthly": 12.99,
        "price_yearly": 129.99,
        "credits_monthly": 1000,
        "lifetime_videos": None,  # 无限制
        "features": [
            "1000 monthly video credits",
            "Text & image to video",
            "HD quality output",
            "No watermarks",
            "Basic camera movements",
        ],
        "features_zh": [
            "每月1000积分视频生成",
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
        "price_monthly": 44.99,
        "price_yearly": 449.99,
        "credits_monthly": 4500,
        "lifetime_videos": None,
        "features": [
            "4500 monthly video credits",
            "All generation modes",
            "Premium quality",
            "Advanced camera movements",
            "Priority processing",
            "Extended video length",
        ],
        "features_zh": [
            "每月4500积分视频生成",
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
        "price_monthly": 129.99,
        "price_yearly": 1299.99,
        "credits_monthly": 15000,
        "lifetime_videos": None,
        "features": [
            "15000 monthly video credits",
            "All premium features",
            "4K quality output",
            "Unlimited camera movements",
            "Fastest processing",
            "Commercial license",
            "API access",
        ],
        "features_zh": [
            "每月15000积分视频生成",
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
