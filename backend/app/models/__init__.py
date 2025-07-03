"""
模型包初始化文件
导入所有数据库模型以确保它们被注册到Base.metadata中
"""

from app.database import Base
from app.models.user import User, EmailToken
from app.models.subscription import (
    Subscription,
    SubscriptionPlan,
    UserQuota,
    SubscriptionTier,
    SubscriptionStatus,
    SUBSCRIPTION_TIERS_CONFIG,
)
from app.models.payment import (
    Payment,
    PaymentWebhook,
    CreditTransaction,
    PaymentStatus,
    PaymentType,
    PaymentProvider,
    CREDIT_TRANSACTION_TYPES,
)
from app.models.video_task import VideoTask

__all__ = [
    "Base",
    "User",
    "EmailToken",
    "Subscription",
    "SubscriptionPlan",
    "UserQuota",
    "SubscriptionTier",
    "SubscriptionStatus",
    "SUBSCRIPTION_TIERS_CONFIG",
    "Payment",
    "PaymentWebhook",
    "CreditTransaction",
    "PaymentStatus",
    "PaymentType",
    "PaymentProvider",
    "CREDIT_TRANSACTION_TYPES",
    "VideoTask",
]
