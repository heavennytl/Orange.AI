from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

from app.models.payment import PaymentStatus, PaymentType, PaymentProvider
from app.models.subscription import SubscriptionTier


class PaymentBase(BaseModel):
    """支付基础模型"""

    amount: Decimal
    currency: str = "USD"
    payment_type: PaymentType
    provider: PaymentProvider = PaymentProvider.PAYPAL
    description: Optional[str] = None


class PaymentCreate(PaymentBase):
    """创建支付模型"""

    user_id: int
    subscription_id: Optional[int] = None
    subscription_tier: Optional[str] = None
    billing_cycle: Optional[str] = None


class PaymentUpdate(BaseModel):
    """更新支付模型"""

    status: Optional[PaymentStatus] = None
    paypal_order_id: Optional[str] = None
    paypal_payment_id: Optional[str] = None
    paypal_payer_id: Optional[str] = None
    paypal_subscription_id: Optional[str] = None
    payment_method: Optional[str] = None
    completed_at: Optional[datetime] = None


class PaymentResponse(PaymentBase):
    """支付响应模型"""

    id: int
    user_id: int
    subscription_id: Optional[int]
    status: PaymentStatus
    paypal_order_id: Optional[str]
    paypal_payment_id: Optional[str]
    paypal_payer_id: Optional[str]
    paypal_subscription_id: Optional[str]
    subscription_tier: Optional[str]
    billing_cycle: Optional[str]
    payment_method: Optional[str]
    refund_amount: Optional[Decimal]
    refund_reason: Optional[str]
    refunded_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class PayPalOrderCreate(BaseModel):
    """PayPal订单创建请求"""

    subscription_tier: SubscriptionTier
    billing_cycle: str = "monthly"  # monthly 或 yearly
    return_url: str
    cancel_url: str


class PayPalOrderResponse(BaseModel):
    """PayPal订单创建响应"""

    order_id: str
    approval_url: str
    status: str


class PayPalSubscriptionCreate(BaseModel):
    """PayPal订阅创建请求"""

    plan_id: str
    subscriber_email: str
    return_url: str
    cancel_url: str


class PayPalSubscriptionResponse(BaseModel):
    """PayPal订阅创建响应"""

    subscription_id: str
    approval_url: str
    status: str


class PayPalWebhookRequest(BaseModel):
    """PayPal Webhook请求模型"""

    id: str
    event_type: str
    resource_type: str
    summary: str
    resource: Dict[str, Any]
    create_time: str
    event_version: str


class CreditTransactionBase(BaseModel):
    """积分交易基础模型"""

    amount: int
    transaction_type: str
    description: Optional[str] = None


class CreditTransactionCreate(CreditTransactionBase):
    """创建积分交易模型"""

    user_id: int
    video_task_id: Optional[int] = None
    payment_id: Optional[int] = None
    balance_before: int
    balance_after: int


class CreditTransactionResponse(CreditTransactionBase):
    """积分交易响应模型"""

    id: int
    user_id: int
    video_task_id: Optional[int]
    payment_id: Optional[int]
    balance_before: int
    balance_after: int
    created_at: datetime

    class Config:
        from_attributes = True


class PaymentHistoryResponse(BaseModel):
    """支付历史响应模型"""

    payments: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RefundRequest(BaseModel):
    """退款请求模型"""

    payment_id: int
    amount: Optional[Decimal] = None  # 部分退款金额，为空则全额退款
    reason: str


class RefundResponse(BaseModel):
    """退款响应模型"""

    payment_id: int
    refund_amount: Decimal
    refund_status: str
    refund_id: Optional[str] = None
    processed_at: datetime


class PaymentStatsResponse(BaseModel):
    """支付统计响应模型"""

    total_payments: int
    total_amount: Decimal
    successful_payments: int
    failed_payments: int
    refunded_amount: Decimal
    current_month_revenue: Decimal
    subscription_revenue: Decimal
    one_time_revenue: Decimal


class PayPalPlanInfo(BaseModel):
    """PayPal计划信息"""

    plan_id: str
    tier: SubscriptionTier
    billing_cycle: str
    amount: Decimal
    currency: str = "USD"
    description: str
