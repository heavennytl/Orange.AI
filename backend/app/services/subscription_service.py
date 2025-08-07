
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from datetime import timedelta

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
from app.utils.timezone_utils import utc_now


class SubscriptionServiceError(Exception):
    """订阅服务错误"""

    pass


class SubscriptionService:
    """订阅服务类"""

    def __init__(self, db: Session):
        self.db = db

    def create_free_subscription(self, user_id: int) -> Subscription:
        """
        为新用户创建免费订阅

        注意：只有新用户注册时才给予60积分的30天体验期
        付费用户降级到免费套餐时不会调用此方法
        """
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

            # 创建免费订阅 - Free用户1个月体验期
            subscription = Subscription(
                user_id=user_id,
                tier=SubscriptionTier.FREE,
                status=SubscriptionStatus.ACTIVE,
                billing_cycle=None,  # Free用户无计费周期
                current_period_start=utc_now(),  # 体验期开始时间
                current_period_end=utc_now() + timedelta(days=30),  # 30天体验期
                paypal_subscription_id=None,  # Free用户无PayPal订阅
                paypal_plan_id=None,  # Free用户无PayPal计划
            )
            self.db.add(subscription)
            self.db.flush()

            # 创建对应的配额
            config = SUBSCRIPTION_TIERS_CONFIG[SubscriptionTier.FREE]
            # 🔥 FREE用户1个月体验期60积分
            free_credits = config["lifetime_quota"]  # 60积分
            quota = UserQuota(
                user_id=user_id,
                subscription_id=subscription.id,
                total_credits=free_credits,  # Free用户体验期60积分
                used_credits=0,
                remaining_credits=free_credits,  # 初始剩余60积分
                credits_reset_date=utc_now() + timedelta(days=30),  # 30天后过期
                last_reset_date=utc_now(),  # 记录创建时间
                lifetime_video_count=0,
                lifetime_max_videos=None,  # 不再使用次数限制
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

    def can_generate_video(
        self, user_id: int, required_credits: int = 30
    ) -> tuple[bool, str]:
        """检查用户是否可以生成视频"""
        quota = self.get_user_quota(user_id)
        if not quota:
            return False, "未找到用户配额信息"

        subscription = self.get_user_subscription(user_id)
        if not subscription:
            return False, "未找到用户订阅信息"

        # 🔥 检查免费用户体验期是否过期
        subscription_tier = getattr(subscription, "tier", None)
        if subscription_tier == SubscriptionTier.FREE:
            credits_reset_date = getattr(quota, "credits_reset_date", None)
            if credits_reset_date and utc_now() >= credits_reset_date:
                # 体验期已过期，立即清零积分
                self.check_free_user_expiry(user_id)
                return False, "免费体验期已过期，请升级到付费套餐继续使用"

        # 所有用户统一检查积分余额
        remaining_credits = getattr(quota, "remaining_credits", 0)
        if remaining_credits < required_credits:
            return False, f"积分不足，当前余额{remaining_credits}，需要{required_credits}"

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

            # 所有用户统一扣除积分
            current_used = getattr(quota, "used_credits", 0)
            current_remaining = getattr(quota, "remaining_credits", 0)
            setattr(quota, "used_credits", current_used + credits)
            setattr(quota, "remaining_credits", current_remaining - credits)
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

            # 所有用户统一退还积分
            current_used = getattr(quota, "used_credits", 0)
            current_remaining = getattr(quota, "remaining_credits", 0)
            setattr(quota, "used_credits", max(0, current_used - credits))
            setattr(quota, "remaining_credits", current_remaining + credits)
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

        # 计算使用率 - 所有用户统一按积分制
        total = getattr(quota, "total_credits", 0)
        used = getattr(quota, "used_credits", 0)
        remaining = getattr(quota, "remaining_credits", 0)
        usage_percentage = (used / total * 100) if total > 0 else 0

        # 🔥 计算距离重置的天数 - 统一30天周期管理
        days_until_reset = None
        current_period_end = None
        subscription_tier = getattr(
            subscription, "tier", SubscriptionTier.FREE
        )

        # 所有用户都有30天周期（免费用户为体验期，付费用户为重置周期）
        if subscription_tier == SubscriptionTier.FREE:
            # 免费用户使用credits_reset_date作为体验期结束时间
            current_period_end = getattr(quota, "credits_reset_date", None)
        else:
            # 付费用户使用subscription的current_period_end
            current_period_end = getattr(
                subscription, "current_period_end", None
            )

        if current_period_end is not None:
            delta = current_period_end - utc_now()
            days_until_reset = max(0, delta.days)

        return {
            "user_id": user_id,
            "current_tier": subscription_tier,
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
        billing_cycle: str = "monthly",  # 固定为月度订阅
        is_manual: bool = True  # 是否为手动升级
    ) -> Dict[str, Any]:
        """升级用户订阅 - 返回PayPal订阅信息"""
        try:
            user = self.db.query(User).filter(User.id == user_id).first()
            if not user:
                raise SubscriptionServiceError("用户不存在")

            subscription = self.get_user_subscription(user_id)
            if not subscription:
                subscription = self.create_free_subscription(user_id)

            # 🔥 修复降级限制逻辑：区分手动升级vs自动降级
            if is_manual and new_tier == SubscriptionTier.FREE:
                raise SubscriptionServiceError("手动升级不能选择免费套餐")
            # 自动降级时允许降级到免费套餐（续费失败、主动取消等场景）

            # 🔥 检查是否有进行中的支付，防止重复订阅（忽略过期支付）
            from app.utils.timezone_utils import utc_now
            now = utc_now()

            pending_payment = (
                self.db.query(Payment)
                .filter(
                    Payment.user_id == user_id,
                    Payment.status == PaymentStatus.PENDING,
                    Payment.payment_type == PaymentType.SUBSCRIPTION,
                    # 🔥 只检查未过期的支付，过期支付将被自动清理
                    Payment.expires_at > now
                )
                .first()
            )

            if pending_payment:
                # 🔥 提供更友好的错误信息，包含过期时间
                expires_in_minutes = int(
                    (pending_payment.expires_at - now).total_seconds() / 60
                )
                raise SubscriptionServiceError(
                    f"您有一个正在处理中的订阅升级，请完成当前支付或等待 "
                    f"{expires_in_minutes} 分钟后重试"
                )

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

            # 获取当前套餐价格
            current_tier = getattr(subscription, "tier", SubscriptionTier.FREE)
            current_config = SUBSCRIPTION_TIERS_CONFIG[current_tier]

            # 计算差价（直接差价，不考虑剩余天数）
            current_price = current_config["price_monthly"]
            new_price = config["price_monthly"]
            amount = new_price - current_price

            # 🔥 设置支付过期时间（30分钟后）
            from app.utils.timezone_utils import utc_now
            from datetime import timedelta
            expires_at = utc_now() + timedelta(minutes=30)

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
                expires_at=expires_at,  # 🔥 设置过期时间
            )
            self.db.add(payment)
            self.db.commit()

            # 提取approval_url
            approval_url = None
            for link in paypal_subscription.get("links", []):
                if link.get("rel") == "approve":
                    approval_url = link.get("href")
                    break

            # 🔥 添加详细调试日志
            logger.info("PayPal订阅创建详情:")
            links = paypal_subscription.get("links", [])
            logger.info(f"  - PayPal返回的links: {links}")
            logger.info(f"  - 提取的approval_url: {approval_url}")

            result = {
                "paypal_subscription_id": paypal_subscription["id"],
                "approval_url": approval_url,
                "payment_id": payment.id,
                "new_tier": new_tier.value,
                "amount": amount,
                "billing_cycle": billing_cycle,
            }

            logger.info(f"用户 {user_id} 订阅升级PayPal订单创建成功，返回数据: {result}")
            return result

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
            setattr(subscription, "cancelled_at", utc_now())

            self.db.commit()
            logger.info(f"用户 {user_id} 订阅取消成功")
            return True

        except Exception as e:
            self.db.rollback()
            logger.error(f"订阅取消失败: {e}")
            raise SubscriptionServiceError(f"订阅取消失败: {str(e)}")

    def downgrade_to_free(
        self, user_id: int, reason: str = "订阅过期"
    ) -> bool:
        """
        将用户降级到免费套餐

        用于以下场景：
        - 订阅过期
        - 续费失败
        - 用户主动取消订阅后的处理

        注意：降级到免费套餐时不给予体验期积分，积分清零
        只有新用户注册时才给予60积分的体验期

        Args:
            user_id: 用户ID
            reason: 降级原因

        Returns:
            bool: 降级是否成功
        """
        try:
            subscription = self.get_user_subscription(user_id)
            if not subscription:
                raise SubscriptionServiceError("未找到用户订阅")

            current_tier = getattr(subscription, "tier", None)
            if current_tier == SubscriptionTier.FREE:
                logger.info(f"用户 {user_id} 已经是免费套餐，无需降级")
                return True

            # 更新订阅信息为免费套餐
            now = utc_now()
            self.db.query(Subscription).filter(
                Subscription.id == subscription.id
            ).update({
                "tier": SubscriptionTier.FREE.value,
                "status": SubscriptionStatus.ACTIVE.value,
                "billing_cycle": None,
                "current_period_start": now,
                "current_period_end": now + timedelta(days=30),
                "paypal_subscription_id": None,
                "paypal_plan_id": None,
            })

            # 获取用户配额
            quota = self.get_user_quota(user_id)
            if quota:
                old_remaining = quota.remaining_credits

                # 🔥 降级到免费套餐：积分清零，无体验期
                # 只有新用户注册时才给予60积分体验期
                self.db.query(UserQuota).filter(
                    UserQuota.id == quota.id
                ).update({
                    "total_credits": 0,
                    "remaining_credits": 0,
                    "used_credits": 0,
                    "credits_reset_date": None,  # 无重置日期
                    "last_reset_date": utc_now(),
                })

                # 记录降级交易
                from app.models.payment import CreditTransaction
                transaction = CreditTransaction(
                    user_id=user_id,
                    amount=-old_remaining,  # 负数表示扣除
                    transaction_type="DOWNGRADE_TO_FREE",
                    description=f"{reason}：降级到免费套餐，积分清零",
                    balance_before=old_remaining,
                    balance_after=0,
                )
                self.db.add(transaction)

            self.db.commit()
            logger.info(
                f"用户 {user_id} 成功降级到免费套餐，原因：{reason}，"
                f"积分从 {old_remaining} 清零到 0"
            )
            return True

        except Exception as e:
            self.db.rollback()
            logger.error(f"用户 {user_id} 降级到免费套餐失败: {e}")
            raise SubscriptionServiceError(f"降级到免费套餐失败: {str(e)}")

    def check_free_user_expiry(self, user_id: int) -> bool:
        """
        检查免费用户体验期是否过期

        Args:
            user_id: 用户ID

        Returns:
            bool: 是否已过期
        """
        try:
            subscription = self.get_user_subscription(user_id)
            quota = self.get_user_quota(user_id)

            if not subscription or not quota:
                return False

            # 只检查免费用户
            subscription_tier = getattr(subscription, "tier", None)
            if subscription_tier != SubscriptionTier.FREE:
                return False

            # 检查体验期是否过期
            credits_reset_date = getattr(quota, "credits_reset_date", None)
            if credits_reset_date and utc_now() >= credits_reset_date:
                # 体验期已过期，清零积分
                old_remaining = getattr(quota, "remaining_credits", 0)
                self.db.query(UserQuota).filter(
                    UserQuota.id == quota.id
                ).update({
                    "total_credits": 0,
                    "remaining_credits": 0,
                    "used_credits": 0,
                })

                # 记录过期交易
                from app.models.payment import CreditTransaction
                transaction = CreditTransaction(
                    user_id=user_id,
                    amount=-old_remaining,
                    transaction_type="FREE_TRIAL_EXPIRED",
                    description="免费体验期过期，积分清零",
                    balance_before=old_remaining,
                    balance_after=0,
                )
                self.db.add(transaction)
                self.db.commit()

                logger.info(f"用户 {user_id} 免费体验期已过期，积分已清零")
                return True

            return False

        except Exception as e:
            self.db.rollback()
            logger.error(f"检查用户 {user_id} 体验期过期失败: {e}")
            return False


# 创建订阅服务实例的辅助函数
def get_subscription_service(db: Session) -> SubscriptionService:
    """获取订阅服务实例"""
    return SubscriptionService(db)
