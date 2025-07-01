from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session

from decimal import Decimal

from app.models.subscription import (
    Subscription,
    UserQuota,
    SubscriptionTier,
    SubscriptionStatus,
    SUBSCRIPTION_TIERS_CONFIG,
)
from app.models.payment import (
    Payment,
    CreditTransaction,
    PaymentStatus,
    PaymentType,
)
from app.models.user import User
from app.services.paypal_service import paypal_service, PayPalServiceError
from app.utils.logger import logger


class SubscriptionServiceError(Exception):
    """订阅服务错误"""

    pass


class SubscriptionService:
    """订阅服务类"""

    def __init__(self, db: Session):
        self.db = db

    def create_free_subscription(self, user_id: int) -> Subscription:
        """为新用户创建免费订阅"""
        try:
            # 检查用户是否已有订阅
            existing_subscription = (
                self.db.query(Subscription)
                .filter(Subscription.user_id == user_id)
                .first()
            )

            if existing_subscription:
                logger.warning(f"用户 {user_id} 已有订阅，跳过创建")
                return existing_subscription

            # 创建免费订阅
            subscription = Subscription(
                user_id=user_id,
                tier=SubscriptionTier.FREE,
                status=SubscriptionStatus.ACTIVE,
            )
            self.db.add(subscription)
            self.db.flush()

            # 创建对应的配额
            config = SUBSCRIPTION_TIERS_CONFIG[SubscriptionTier.FREE]
            quota = UserQuota(
                user_id=user_id,
                subscription_id=subscription.id,
                total_credits=config["credits_monthly"],
                used_credits=0,
                remaining_credits=config["credits_monthly"],
                lifetime_video_count=0,
                lifetime_max_videos=config["lifetime_videos"],
            )
            self.db.add(quota)
            self.db.commit()

            logger.info(f"为用户 {user_id} 创建免费订阅成功")
            return subscription

        except Exception as e:
            self.db.rollback()
            logger.error(f"创建免费订阅失败: {e}")
            raise SubscriptionServiceError(f"创建免费订阅失败: {str(e)}")

    def get_user_subscription(self, user_id: int) -> Optional[Subscription]:
        """获取用户当前订阅"""
        return (
            self.db.query(Subscription)
            .filter(Subscription.user_id == user_id)
            .first()
        )

    def get_user_quota(self, user_id: int) -> Optional[UserQuota]:
        """获取用户配额信息"""
        return (
            self.db.query(UserQuota)
            .filter(UserQuota.user_id == user_id)
            .first()
        )

    def can_generate_video(self, user_id: int) -> tuple[bool, str]:
        """检查用户是否可以生成视频"""
        quota = self.get_user_quota(user_id)
        if not quota:
            return False, "未找到用户配额信息"

        subscription = self.get_user_subscription(user_id)
        if not subscription:
            return False, "未找到用户订阅信息"

        # Free用户检查生命周期限制
        subscription_tier = getattr(subscription, "tier", None)
        if subscription_tier == SubscriptionTier.FREE:
            lifetime_video_count = getattr(quota, "lifetime_video_count", 0)
            lifetime_max_videos = getattr(quota, "lifetime_max_videos", 0)
            if lifetime_video_count >= lifetime_max_videos:
                return (
                    False,
                    f"免费用户已达到生命周期限制({lifetime_max_videos}次)",
                )
            return True, "可以生成视频"

        # 付费用户检查积分余额
        remaining_credits = getattr(quota, "remaining_credits", 0)
        if remaining_credits <= 0:
            return False, "积分余额不足"

        return True, "可以生成视频"

    def consume_quota(
        self, user_id: int, credits: int = 30, task_id: Optional[int] = None
    ) -> bool:
        """消费用户配额"""
        try:
            quota = self.get_user_quota(user_id)
            subscription = self.get_user_subscription(user_id)

            if not quota or not subscription:
                raise SubscriptionServiceError("未找到用户订阅或配额信息")

            # 检查是否可以消费
            can_generate, reason = self.can_generate_video(user_id)
            if not can_generate:
                raise SubscriptionServiceError(reason)

            balance_before = quota.remaining_credits

            # Free用户只增加生命周期计数
            subscription_tier = getattr(subscription, "tier", None)
            if subscription_tier == SubscriptionTier.FREE:
                current_count = getattr(quota, "lifetime_video_count", 0)
                setattr(quota, "lifetime_video_count", current_count + 1)
                balance_after = getattr(quota, "remaining_credits", 0)  # 不变

                # 记录交易
                new_count = getattr(quota, "lifetime_video_count", 0)
                max_videos = getattr(quota, "lifetime_max_videos", 0)
                transaction = CreditTransaction(
                    user_id=user_id,
                    amount=-1,  # 消耗1次
                    transaction_type="VIDEO_GENERATION",
                    description=f"免费用户视频生成 (第{new_count}次)",
                    video_task_id=task_id,
                    balance_before=max_videos - (new_count - 1),
                    balance_after=max_videos - new_count,
                )
            else:
                # 付费用户扣除积分
                current_used = getattr(quota, "used_credits", 0)
                current_remaining = getattr(quota, "remaining_credits", 0)
                setattr(quota, "used_credits", current_used + credits)
                setattr(
                    quota, "remaining_credits", current_remaining - credits
                )
                balance_after = getattr(quota, "remaining_credits", 0)

                # 记录积分交易
                transaction = CreditTransaction(
                    user_id=user_id,
                    amount=-credits,
                    transaction_type="VIDEO_GENERATION",
                    description=f"视频生成消费 {credits} 积分",
                    video_task_id=task_id,
                    balance_before=balance_before,
                    balance_after=balance_after,
                )

            self.db.add(transaction)
            self.db.commit()

            logger.info(f"用户 {user_id} 配额消费成功: {credits} 积分")
            return True

        except Exception as e:
            self.db.rollback()
            logger.error(f"配额消费失败: {e}")
            raise SubscriptionServiceError(f"配额消费失败: {str(e)}")

    def refund_quota(
        self,
        user_id: int,
        credits: int = 30,
        reason: str = "生成失败退款",
        task_id: Optional[int] = None,
    ) -> bool:
        """退还用户配额"""
        try:
            quota = self.get_user_quota(user_id)
            subscription = self.get_user_subscription(user_id)

            if not quota or not subscription:
                raise SubscriptionServiceError("未找到用户订阅或配额信息")

            balance_before = getattr(quota, "remaining_credits", 0)

            # Free用户减少生命周期计数
            subscription_tier = getattr(subscription, "tier", None)
            if subscription_tier == SubscriptionTier.FREE:
                current_count = getattr(quota, "lifetime_video_count", 0)
                if current_count > 0:
                    setattr(quota, "lifetime_video_count", current_count - 1)
                balance_after = getattr(quota, "remaining_credits", 0)  # 不变

                # 记录交易
                new_count = getattr(quota, "lifetime_video_count", 0)
                max_videos = getattr(quota, "lifetime_max_videos", 0)
                transaction = CreditTransaction(
                    user_id=user_id,
                    amount=1,  # 退还1次
                    transaction_type="VIDEO_FAILED_REFUND",
                    description=f"免费用户{reason}",
                    video_task_id=task_id,
                    balance_before=max_videos - (new_count + 1),
                    balance_after=max_videos - new_count,
                )
            else:
                # 付费用户退还积分
                current_used = getattr(quota, "used_credits", 0)
                current_remaining = getattr(quota, "remaining_credits", 0)
                setattr(quota, "used_credits", max(0, current_used - credits))
                setattr(
                    quota, "remaining_credits", current_remaining + credits
                )
                balance_after = getattr(quota, "remaining_credits", 0)

                # 记录积分交易
                transaction = CreditTransaction(
                    user_id=user_id,
                    amount=credits,
                    transaction_type="VIDEO_FAILED_REFUND",
                    description=f"{reason}: 退还 {credits} 积分",
                    video_task_id=task_id,
                    balance_before=balance_before,
                    balance_after=balance_after,
                )

            self.db.add(transaction)
            self.db.commit()

            logger.info(f"用户 {user_id} 配额退还成功: {credits} 积分")
            return True

        except Exception as e:
            self.db.rollback()
            logger.error(f"配额退还失败: {e}")
            raise SubscriptionServiceError(f"配额退还失败: {str(e)}")

    def get_subscription_stats(self, user_id: int) -> Dict[str, Any]:
        """获取用户订阅统计信息"""
        subscription = self.get_user_subscription(user_id)
        quota = self.get_user_quota(user_id)

        if not subscription or not quota:
            raise SubscriptionServiceError("未找到用户订阅或配额信息")

        # 计算使用率
        subscription_tier = getattr(subscription, "tier", None)
        if subscription_tier == SubscriptionTier.FREE:
            # 免费用户：将生命周期次数转换为等效积分（每次30积分）
            lifetime_max_videos = getattr(quota, "lifetime_max_videos", 0)
            lifetime_video_count = getattr(quota, "lifetime_video_count", 0)
            total = lifetime_max_videos * 30  # 转换为等效积分
            used = lifetime_video_count * 30  # 转换为等效积分
            remaining = max(0, total - used) if total > 0 else 0
            usage_percentage = (used / total * 100) if total > 0 else 0
        else:
            total = getattr(quota, "total_credits", 0)
            used = getattr(quota, "used_credits", 0)
            remaining = getattr(quota, "remaining_credits", 0)
            usage_percentage = (used / total * 100) if total > 0 else 0

        # 计算距离重置的天数
        days_until_reset = None
        current_period_end = getattr(subscription, "current_period_end", None)
        if current_period_end is not None:
            delta = current_period_end - datetime.now(timezone.utc)
            days_until_reset = max(0, delta.days)

        return {
            "user_id": user_id,
            "current_tier": getattr(subscription, "tier", None),
            "current_status": getattr(subscription, "status", None),
            "total_credits": total,
            "used_credits": used,
            "remaining_credits": remaining,
            "usage_percentage": round(float(usage_percentage), 2),
            "days_until_reset": days_until_reset,
            "lifetime_video_count": getattr(quota, "lifetime_video_count", 0),
            "can_generate_video": self.can_generate_video(user_id)[0],
            "next_reset_date": current_period_end,
        }

    def get_all_tiers(self) -> List[Dict[str, Any]]:
        """获取所有套餐配置"""
        tiers = []
        for tier, config in SUBSCRIPTION_TIERS_CONFIG.items():
            tier_info = {"tier": tier, **config}
            tiers.append(tier_info)
        return tiers

    async def upgrade_subscription(
        self,
        user_id: int,
        new_tier: SubscriptionTier,
        billing_cycle: str = "monthly",
    ) -> Dict[str, Any]:
        """升级用户订阅 - 返回PayPal订阅信息"""
        try:
            user = self.db.query(User).filter(User.id == user_id).first()
            if not user:
                raise SubscriptionServiceError("用户不存在")

            subscription = self.get_user_subscription(user_id)
            if not subscription:
                subscription = self.create_free_subscription(user_id)

            # 检查是否为有效升级
            if new_tier == SubscriptionTier.FREE:
                raise SubscriptionServiceError("不能降级到免费套餐")

            config = SUBSCRIPTION_TIERS_CONFIG[new_tier]

            # 创建PayPal订阅计划
            plan_info = await paypal_service.create_subscription_plan(
                new_tier, billing_cycle
            )

            # 创建PayPal订阅
            from app.config import settings

            paypal_subscription = await paypal_service.create_subscription(
                plan_id=plan_info["id"],
                subscriber_email=user.email,
                return_url=settings.PAYPAL_SUCCESS_URL,
                cancel_url=settings.PAYPAL_CANCEL_URL,
            )

            # 创建支付记录
            amount = (
                config["price_yearly"]
                if billing_cycle == "yearly"
                else config["price_monthly"]
            )
            payment = Payment(
                user_id=user_id,
                subscription_id=subscription.id,
                amount=Decimal(str(amount)),
                currency="USD",
                status=PaymentStatus.PENDING,
                payment_type=PaymentType.SUBSCRIPTION,
                subscription_tier=new_tier.value,
                billing_cycle=billing_cycle,
                paypal_subscription_id=paypal_subscription["id"],
                description=f"升级到 {config['name']} 套餐 ({billing_cycle})",
            )
            self.db.add(payment)
            self.db.commit()

            # 提取approval_url
            approval_url = None
            for link in paypal_subscription.get("links", []):
                if link.get("rel") == "approve":
                    approval_url = link.get("href")
                    break

            logger.info(f"用户 {user_id} 订阅升级PayPal订单创建成功")

            return {
                "paypal_subscription_id": paypal_subscription["id"],
                "approval_url": approval_url,
                "payment_id": payment.id,
                "new_tier": new_tier.value,
                "amount": amount,
                "billing_cycle": billing_cycle,
            }

        except PayPalServiceError as e:
            logger.error(f"PayPal订阅创建失败: {e}")
            raise SubscriptionServiceError(f"PayPal订阅创建失败: {str(e)}")
        except Exception as e:
            self.db.rollback()
            logger.error(f"订阅升级失败: {e}")
            raise SubscriptionServiceError(f"订阅升级失败: {str(e)}")

    async def cancel_subscription(
        self, user_id: int, reason: Optional[str] = None
    ) -> bool:
        """取消用户订阅"""
        try:
            subscription = self.get_user_subscription(user_id)
            if not subscription:
                raise SubscriptionServiceError("未找到用户订阅")

            subscription_tier = getattr(subscription, "tier", None)
            if subscription_tier == SubscriptionTier.FREE:
                raise SubscriptionServiceError("免费用户无需取消订阅")

            # 取消PayPal订阅
            paypal_subscription_id = getattr(
                subscription, "paypal_subscription_id", None
            )
            if paypal_subscription_id:
                await paypal_service.cancel_subscription(
                    str(paypal_subscription_id),
                    reason or "用户主动取消",
                )

            # 更新订阅状态为取消
            setattr(subscription, "status", SubscriptionStatus.CANCELLED)
            setattr(subscription, "cancelled_at", datetime.now(timezone.utc))

            self.db.commit()
            logger.info(f"用户 {user_id} 订阅取消成功")
            return True

        except Exception as e:
            self.db.rollback()
            logger.error(f"订阅取消失败: {e}")
            raise SubscriptionServiceError(f"订阅取消失败: {str(e)}")


# 创建订阅服务实例的辅助函数
def get_subscription_service(db: Session) -> SubscriptionService:
    """获取订阅服务实例"""
    return SubscriptionService(db)
