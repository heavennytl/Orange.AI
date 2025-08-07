# 订阅相关的定时任务
"""
定时任务说明：

1. 积分重置任务 (每天凌晨2点执行)
   - 目的：检查付费用户的30天订阅周期是否到期，如果到期则重置积分
   - 重置规则：
     * Standard套餐：重置为1000积分
     * Pro套餐：重置为4500积分
     * Ultimate套餐：重置为15000积分
   - 执行逻辑：只有当用户的current_period_end <= 当前时间时才重置
   - 频率：每天检查，但只有真正到期的用户才会被重置

2. 过期订阅检查 (每天凌晨3点执行)
   - 目的：检查付费订阅是否过期，自动降级到免费套餐
   - 处理：将过期用户降级为免费套餐（0积分，无体验期）

3. 免费用户体验期检查 (每天凌晨4点执行)
   - 目的：检查免费用户的30天体验期是否过期
   - 处理：体验期过期的用户积分清零
   - 注意：只有新注册用户才有30天体验期，付费降级用户无体验期
"""

import logging
from datetime import timedelta
from pathlib import Path

# crontab配置已移至video_tasks.py
from dotenv import load_dotenv
from sqlalchemy.orm import Session

# 加载环境变量
env_path = Path(__file__).parent.parent.parent / ".env"
load_dotenv(env_path)

# 本地应用导入（环境变量加载后）
from app.database import get_db  # noqa: E402
from app.models.subscription import (  # noqa: E402
    Subscription,
    UserQuota,
    SubscriptionTier,
    SubscriptionStatus,
    SUBSCRIPTION_TIERS_CONFIG,
)
from app.models.payment import (  # noqa: E402
    CreditTransaction,
    Payment,
    PaymentStatus,
)
from app.services.subscription_service import SubscriptionService  # noqa: E402
from app.utils.logger import logger  # noqa: E402
from app.utils.timezone_utils import utc_now  # noqa: E402

# 设置日志
logging.basicConfig(level=logging.INFO)

# 导入现有的Celery应用实例
from app.tasks.video_tasks import celery_app  # noqa: E402


@celery_app.task(bind=True, name="subscription_tasks.reset_monthly_credits")
def reset_monthly_credits(self):
    """
    重置付费用户的月度积分

    该任务会：
    1. 查询所有需要重置积分的付费订阅（周期已到期的）
    2. 根据订阅等级重置对应的月度积分
    3. 更新积分重置日期和下个周期时间
    4. 记录重置日志和交易记录

    注意：只有当用户的订阅周期真正到期时才会重置积分
    """
    logger.info("开始执行月度积分重置任务")

    try:
        # 获取数据库会话
        db: Session = next(get_db())

        # 查询所有需要重置的付费订阅
        reset_count = 0
        error_count = 0

        # 获取当前时间
        now = utc_now()

        # 🔥 查询所有活跃的付费订阅，且周期已到期的
        # 注意：使用 <= 确保在到期时间点重置，避免与过期检查冲突
        paid_subscriptions = (
            db.query(Subscription)
            .filter(
                Subscription.status == SubscriptionStatus.ACTIVE,
                Subscription.tier != SubscriptionTier.FREE,
                Subscription.current_period_end.isnot(None),
                Subscription.current_period_end <= now  # 🔥 到期时重置并延长周期
            )
            .all()
        )

        logger.info(f"找到 {len(paid_subscriptions)} 个需要重置积分的付费订阅")

        for subscription in paid_subscriptions:
            # 🔥 为每个用户使用独立事务，避免单个失败影响其他用户
            try:
                # 开始独立事务
                with db.begin():
                    success = _reset_user_credits(db, subscription)
                    if success:
                        reset_count += 1
                        user_id = getattr(subscription, 'user_id')
                        logger.info(f"用户 {user_id} 积分重置成功")
                    else:
                        error_count += 1
                        db.rollback()

            except Exception as e:
                user_id = getattr(subscription, 'user_id', 'unknown')
                logger.error(f"重置用户 {user_id} 积分失败: {e}")
                error_count += 1
                db.rollback()
                continue

        logger.info(
            f"月度积分重置任务完成: 成功重置 {reset_count} 个用户，"
            f"失败 {error_count} 个"
        )

        return {
            "success": True,
            "reset_count": reset_count,
            "error_count": error_count,
            "message": f"成功重置 {reset_count} 个用户积分"
        }

    except Exception as e:
        logger.error(f"月度积分重置任务执行失败: {e}")
        if 'db' in locals():
            db.rollback()
        return {
            "success": False,
            "error": str(e),
            "message": "积分重置任务执行失败"
        }
    finally:
        if 'db' in locals():
            db.close()


def _reset_user_credits(db: Session, subscription: Subscription) -> bool:
    """
    重置单个用户的积分

    重置规则：
    - Standard套餐：重置为1000积分
    - Pro套餐：重置为4500积分
    - Ultimate套餐：重置为15000积分
    - 重置周期：每30天

    Args:
        db: 数据库会话
        subscription: 用户订阅信息

    Returns:
        bool: 重置是否成功
    """
    try:
        # 获取用户配额
        quota = (
            db.query(UserQuota)
            .filter(UserQuota.subscription_id == subscription.id)
            .first()
        )

        if not quota:
            logger.error(f"未找到订阅 {subscription.id} 的配额信息")
            return False

        # 获取套餐配置
        subscription_tier = getattr(subscription, "tier")
        tier_config = SUBSCRIPTION_TIERS_CONFIG.get(subscription_tier)
        if not tier_config:
            logger.error(f"未找到套餐 {subscription_tier} 的配置")
            return False

        # 🔥 获取该套餐的月度积分配额
        monthly_credits = tier_config["credits_monthly"]
        # Standard: 1000, Pro: 4500, Ultimate: 15000

        # 记录重置前的状态
        old_remaining = getattr(quota, "remaining_credits", 0)

        # 🔥 重置积分到套餐的月度配额
        now = utc_now()
        db.query(UserQuota).filter(
            UserQuota.id == quota.id
        ).update({
            "total_credits": monthly_credits,
            "remaining_credits": monthly_credits,
            "used_credits": 0,
            "last_reset_date": now,
            "credits_reset_date": now + timedelta(days=30)
        })

        # 更新订阅周期（开始新的30天周期）
        db.query(Subscription).filter(
            Subscription.id == subscription.id
        ).update({
            "current_period_start": now,
            "current_period_end": now + timedelta(days=30)
        })

        # 记录积分重置交易
        user_id = getattr(subscription, "user_id")
        transaction = CreditTransaction(
            user_id=user_id,
            amount=monthly_credits,
            transaction_type="MONTHLY_RESET",
            description=(
                f"月度积分重置: {subscription_tier.value} 套餐 "
                f"({monthly_credits}积分)"
            ),
            balance_before=old_remaining,
            balance_after=monthly_credits,
        )
        db.add(transaction)

        logger.info(
            f"用户 {user_id} 积分重置成功: "
            f"{old_remaining} -> {monthly_credits} 积分 "
            f"({subscription_tier.value}套餐)"
        )

        return True

    except Exception as e:
        logger.error(f"重置用户 {subscription.user_id} 积分失败: {e}")
        return False


@celery_app.task(
    bind=True, name="subscription_tasks.check_expired_subscriptions"
)
def check_expired_subscriptions(self):
    """
    检查并处理过期订阅

    该任务会：
    1. 查询所有过期的付费订阅
    2. 将状态更新为EXPIRED
    3. 自动降级到免费套餐
    4. 发送通知（后续实现）
    """
    logger.info("开始检查过期订阅")

    try:
        # 获取数据库会话
        db: Session = next(get_db())

        # 获取当前时间
        now = utc_now()

        # 🔥 查询真正过期的付费订阅（超过宽限期）
        # 给予1小时宽限期，避免与积分重置任务冲突
        grace_period = timedelta(hours=1)
        expired_subscriptions = (
            db.query(Subscription)
            .filter(
                Subscription.status == SubscriptionStatus.ACTIVE,
                Subscription.tier != SubscriptionTier.FREE,
                Subscription.current_period_end.isnot(None),
                Subscription.current_period_end < (now - grace_period)
            )
            .all()
        )

        logger.info(f"找到 {len(expired_subscriptions)} 个过期订阅")

        expired_count = 0
        error_count = 0

        for subscription in expired_subscriptions:
            try:
                # 更新订阅状态为过期
                db.query(Subscription).filter(
                    Subscription.id == subscription.id
                ).update({"status": SubscriptionStatus.EXPIRED.value})

                # 使用订阅服务自动降级到免费套餐
                subscription_service = SubscriptionService(db)
                success = subscription_service.downgrade_to_free(
                    getattr(subscription, "user_id"), "订阅过期"
                )
                if success:
                    expired_count += 1
                else:
                    error_count += 1

            except Exception as e:
                subscription_id = getattr(subscription, "id", "unknown")
                logger.error(f"处理过期订阅 {subscription_id} 失败: {e}")
                error_count += 1
                continue

        # 提交所有更改
        db.commit()

        logger.info(
            f"过期订阅检查完成: 处理 {expired_count} 个过期订阅，"
            f"失败 {error_count} 个"
        )

        return {
            "success": True,
            "expired_count": expired_count,
            "error_count": error_count,
            "message": f"处理 {expired_count} 个过期订阅"
        }

    except Exception as e:
        logger.error(f"检查过期订阅任务失败: {e}")
        if 'db' in locals():
            db.rollback()
        return {
            "success": False,
            "error": str(e),
            "message": "检查过期订阅任务失败"
        }
    finally:
        if 'db' in locals():
            db.close()


@celery_app.task(bind=True, name="subscription_tasks.check_free_trial_expiry")
def check_free_trial_expiry(self):
    """
    检查免费用户体验期过期

    该任务会：
    1. 查询所有免费用户
    2. 检查体验期是否过期
    3. 过期用户积分清零
    """
    logger.info("开始检查免费用户体验期过期")

    try:
        # 获取数据库会话
        db: Session = next(get_db())

        # 获取当前时间
        now = utc_now()

        # 查询所有免费用户
        free_subscriptions = (
            db.query(Subscription)
            .filter(
                Subscription.status == SubscriptionStatus.ACTIVE,
                Subscription.tier == SubscriptionTier.FREE
            )
            .all()
        )

        logger.info(f"找到 {len(free_subscriptions)} 个免费用户")

        expired_count = 0
        error_count = 0

        for subscription in free_subscriptions:
            try:
                subscription_service = SubscriptionService(db)
                user_id = getattr(subscription, "user_id")
                is_expired = subscription_service.check_free_user_expiry(
                    user_id
                )
                if is_expired:
                    expired_count += 1

            except Exception as e:
                user_id = getattr(subscription, "user_id", "unknown")
                logger.error(f"检查用户 {user_id} 体验期失败: {e}")
                error_count += 1
                continue

        logger.info(
            f"免费用户体验期检查完成: {expired_count} 个用户体验期过期，"
            f"失败 {error_count} 个"
        )

        return {
            "success": True,
            "expired_count": expired_count,
            "error_count": error_count,
            "message": f"{expired_count} 个免费用户体验期过期"
        }

    except Exception as e:
        logger.error(f"检查免费用户体验期任务失败: {e}")
        return {
            "success": False,
            "error": str(e),
            "message": "检查免费用户体验期任务失败"
        }
    finally:
        if 'db' in locals():
            db.close()


# 降级逻辑已移至 SubscriptionService.downgrade_to_free() 方法


@celery_app.task(bind=True, name="subscription_tasks.cleanup_expired_payments")
def cleanup_expired_payments(self):
    """
    清理过期的支付记录

    该任务会：
    1. 查询所有过期的PENDING支付
    2. 将状态更新为EXPIRED
    3. 记录清理统计信息

    执行频率：每10分钟执行一次
    """
    logger.info("开始清理过期支付记录")

    try:
        # 获取数据库会话
        db: Session = next(get_db())

        # 获取当前时间
        now = utc_now()

        # 🔥 查询所有过期的PENDING支付
        expired_payments = (
            db.query(Payment)
            .filter(
                Payment.status == PaymentStatus.PENDING,
                Payment.expires_at.isnot(None),
                Payment.expires_at <= now
            )
            .all()
        )

        logger.info(f"找到 {len(expired_payments)} 个过期支付记录")

        expired_count = 0
        error_count = 0

        for payment in expired_payments:
            try:
                # 更新支付状态为过期
                db.query(Payment).filter(
                    Payment.id == payment.id
                ).update({
                    "status": PaymentStatus.CANCELLED,  # 使用CANCELLED而不是EXPIRED
                    "updated_at": now
                })

                expired_count += 1
                logger.info(
                    f"支付记录 {payment.id} 已过期，"
                    f"用户: {payment.user_id}, "
                    f"金额: ${payment.amount}"
                )

            except Exception as e:
                payment_id = getattr(payment, "id", "unknown")
                logger.error(f"处理过期支付 {payment_id} 失败: {e}")
                error_count += 1
                continue

        # 提交所有更改
        db.commit()

        logger.info(
            f"过期支付清理完成: 清理 {expired_count} 个过期支付，"
            f"失败 {error_count} 个"
        )

        return {
            "success": True,
            "expired_count": expired_count,
            "error_count": error_count,
            "message": f"清理 {expired_count} 个过期支付"
        }

    except Exception as e:
        logger.error(f"清理过期支付任务失败: {e}")
        return {
            "success": False,
            "error": str(e),
            "message": "清理过期支付任务失败"
        }
    finally:
        if 'db' in locals():
            db.close()
