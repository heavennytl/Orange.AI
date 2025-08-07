from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Numeric,
    Enum,
    Text,
    Boolean,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy import ForeignKey
import enum

from app.database import Base


class PaymentStatus(str, enum.Enum):
    """支付状态"""

    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"
    PARTIALLY_REFUNDED = "partially_refunded"


class PaymentType(str, enum.Enum):
    """支付类型"""

    SUBSCRIPTION = "subscription"  # 订阅支付
    ONE_TIME = "one_time"  # 一次性支付
    UPGRADE = "upgrade"  # 套餐升级
    RENEWAL = "renewal"  # 续费


class PaymentProvider(str, enum.Enum):
    """支付提供商"""

    PAYPAL = "paypal"
    STRIPE = "stripe"  # 为未来扩展预留
    MANUAL = "manual"  # 手动处理


class Payment(Base):
    """支付记录表"""

    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    subscription_id = Column(
        Integer, ForeignKey("subscriptions.id"), nullable=True
    )

    # 支付基本信息
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), nullable=False, default="USD")
    status = Column(
        Enum(PaymentStatus), nullable=False, default=PaymentStatus.PENDING
    )
    payment_type = Column(Enum(PaymentType), nullable=False)
    provider = Column(
        Enum(PaymentProvider), nullable=False, default=PaymentProvider.PAYPAL
    )

    # PayPal 相关信息
    paypal_order_id = Column(String(255), unique=True, nullable=True)
    paypal_payment_id = Column(String(255), nullable=True)
    paypal_payer_id = Column(String(255), nullable=True)
    paypal_subscription_id = Column(String(255), nullable=True)

    # 套餐信息
    subscription_tier = Column(String(50), nullable=True)
    billing_cycle = Column(String(20), nullable=True)  # monthly

    # 支付详情
    description = Column(Text, nullable=True)
    payment_method = Column(String(100), nullable=True)

    # 退款信息
    refund_amount = Column(Numeric(10, 2), nullable=True, default=0)
    refund_reason = Column(Text, nullable=True)
    refunded_at = Column(DateTime(timezone=True), nullable=True)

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
    completed_at = Column(DateTime(timezone=True), nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)  # 支付过期时间

    # 关联关系
    user = relationship("User", back_populates="payments")
    subscription = relationship("Subscription")

    def __repr__(self):
        return (
            f"<Payment(id={self.id}, user_id={self.user_id}, "
            f"amount={self.amount}, status={self.status})>"
        )


class PaymentWebhook(Base):
    """PayPal Webhook 记录表"""

    __tablename__ = "payment_webhooks"

    id = Column(Integer, primary_key=True, index=True)
    webhook_id = Column(String(255), unique=True, nullable=False)
    event_type = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)

    # Webhook 数据
    raw_data = Column(Text, nullable=False)  # 原始JSON数据
    processed = Column(Boolean, nullable=False, default=False)
    processing_error = Column(Text, nullable=True)

    # 关联的支付或订阅
    payment_id = Column(Integer, ForeignKey("payments.id"), nullable=True)
    subscription_id = Column(
        Integer, ForeignKey("subscriptions.id"), nullable=True
    )

    # 元数据
    received_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    processed_at = Column(DateTime(timezone=True), nullable=True)

    def __repr__(self):
        return (
            f"<PaymentWebhook(id={self.id}, event_type={self.event_type}, "
            f"processed={self.processed})>"
        )


class CreditTransaction(Base):
    """积分交易记录表"""

    __tablename__ = "credit_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # 交易信息
    amount = Column(Integer, nullable=False)  # 正数为增加，负数为扣除
    transaction_type = Column(String(50), nullable=False)  # 交易类型
    description = Column(Text, nullable=True)

    # 关联信息
    video_task_id = Column(
        Integer, ForeignKey("video_tasks.id"), nullable=True
    )
    payment_id = Column(Integer, ForeignKey("payments.id"), nullable=True)

    # 余额快照
    balance_before = Column(Integer, nullable=False, default=0)
    balance_after = Column(Integer, nullable=False, default=0)

    # 元数据
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # 关联关系
    user = relationship("User")
    video_task = relationship("VideoTask")
    payment = relationship("Payment")

    def __repr__(self):
        return (
            f"<CreditTransaction(id={self.id}, user_id={self.user_id}, "
            f"amount={self.amount}, type={self.transaction_type})>"
        )


# 积分交易类型常量
CREDIT_TRANSACTION_TYPES = {
    "SUBSCRIPTION_GRANT": "订阅获得积分",
    "VIDEO_GENERATION": "视频生成消费",
    "VIDEO_FAILED_REFUND": "生成失败退款",
    "MANUAL_ADJUSTMENT": "手动调整",
    "MONTHLY_RESET": "月度重置",
    "UPGRADE_BONUS": "升级奖励",
    "REFUND": "退款返还",
}
