from typing import Dict, Any
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timezone

from app.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.models.payment import (
    Payment,
    PaymentStatus,
    PaymentType,
    CreditTransaction,
)
from app.models.subscription import (
    Subscription,
    SubscriptionStatus,
    SubscriptionTier,
    SUBSCRIPTION_TIERS_CONFIG,
)
from app.schemas.payment import (
    PaymentHistoryResponse,
    PaymentStatsResponse,
    PaymentResponse,
)
from app.services.paypal_service import paypal_service
from app.utils.logger import get_logger
from app.utils.timezone_utils import utc_now

logger = get_logger(__name__)

router = APIRouter()


@router.post("/webhook/paypal")
async def paypal_webhook(request: Request, db: Session = Depends(get_db)):
    """处理PayPal Webhook事件"""
    try:
        # 获取原始请求体
        body = await request.body()
        headers = dict(request.headers)

        # 验证PayPal webhook签名（生产环境需要）
        webhook_id = headers.get("paypal-transmission-id", "")
        is_valid = await paypal_service.verify_webhook_signature(
            webhook_id, headers, body
        )

        if not is_valid:
            logger.warning("PayPal webhook签名验证失败")
            raise HTTPException(status_code=400, detail="无效的webhook签名")

        # 解析webhook数据
        try:
            import json

            webhook_data = json.loads(body.decode("utf-8"))
        except json.JSONDecodeError:
            logger.error("PayPal webhook数据解析失败")
            raise HTTPException(status_code=400, detail="无效的JSON数据")

        # 解析事件
        parsed_event = paypal_service.parse_webhook_event(webhook_data)
        event_type = parsed_event.get("event_type")

        logger.info(f"收到PayPal webhook事件: {event_type}")

        # 根据事件类型处理
        if event_type == "BILLING.SUBSCRIPTION.ACTIVATED":
            # 订阅激活
            await _handle_subscription_activated(parsed_event, db)
        elif event_type == "BILLING.SUBSCRIPTION.CANCELLED":
            # 订阅取消
            await _handle_subscription_cancelled(parsed_event, db)
        elif event_type == "BILLING.SUBSCRIPTION.SUSPENDED":
            # 订阅暂停（支付失败）
            await _handle_subscription_suspended(parsed_event, db)
        elif event_type == "BILLING.SUBSCRIPTION.PAYMENT.FAILED":
            # 订阅支付失败
            await _handle_subscription_payment_failed(parsed_event, db)
        elif event_type == "BILLING.SUBSCRIPTION.EXPIRED":
            # 订阅过期
            await _handle_subscription_expired(parsed_event, db)
        elif event_type == "PAYMENT.SALE.COMPLETED":
            # 支付完成
            await _handle_payment_completed(parsed_event, db)
        elif event_type == "PAYMENT.SALE.DENIED":
            # 支付被拒绝
            await _handle_payment_denied(parsed_event, db)
        else:
            logger.info(f"未处理的webhook事件类型: {event_type}")

        return {"status": "success", "message": "Webhook处理成功"}

    except Exception as e:
        logger.error(f"PayPal webhook处理失败: {e}")
        raise HTTPException(status_code=500, detail="Webhook处理失败")


@router.get("/history", response_model=PaymentHistoryResponse)
async def get_payment_history(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取用户支付历史"""
    try:
        # 计算偏移量
        offset = (page - 1) * page_size

        # 查询支付记录
        payments_query = (
            db.query(Payment)
            .filter(Payment.user_id == current_user.id)
            .order_by(Payment.created_at.desc())
        )

        total = payments_query.count()
        payments = payments_query.offset(offset).limit(page_size).all()

        # 转换为响应格式
        payment_responses = [
            PaymentResponse.from_orm(payment) for payment in payments
        ]

        total_pages = (total + page_size - 1) // page_size

        return PaymentHistoryResponse(
            payments=payment_responses,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    except Exception as e:
        logger.error(f"获取支付历史失败: {e}")
        raise HTTPException(status_code=500, detail="获取支付历史失败")


@router.get("/stats", response_model=PaymentStatsResponse)
async def get_payment_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取用户支付统计信息"""
    try:
        # 总支付数
        total_payments = (
            db.query(Payment)
            .filter(Payment.user_id == current_user.id)
            .count()
        )

        # 总金额
        total_amount_raw = (
            db.query(func.sum(Payment.amount))
            .filter(Payment.user_id == current_user.id)
            .scalar()
        )
        total_amount = (
            Decimal(str(total_amount_raw))
            if total_amount_raw
            else Decimal("0")
        )

        # 成功支付数
        successful_payments = (
            db.query(Payment)
            .filter(
                Payment.user_id == current_user.id,
                Payment.status == PaymentStatus.COMPLETED,
            )
            .count()
        )

        # 失败支付数
        failed_payments = (
            db.query(Payment)
            .filter(
                Payment.user_id == current_user.id,
                Payment.status == PaymentStatus.FAILED,
            )
            .count()
        )

        # 退款金额
        refunded_amount_raw = (
            db.query(func.sum(Payment.refund_amount))
            .filter(Payment.user_id == current_user.id)
            .scalar()
        )
        refunded_amount = (
            Decimal(str(refunded_amount_raw))
            if refunded_amount_raw
            else Decimal("0")
        )

        # 当月收入
        current_month = datetime.now().month
        current_year = datetime.now().year
        current_month_revenue_raw = (
            db.query(func.sum(Payment.amount))
            .filter(
                Payment.user_id == current_user.id,
                Payment.status == PaymentStatus.COMPLETED,
                extract("month", Payment.created_at) == current_month,
                extract("year", Payment.created_at) == current_year,
            )
            .scalar()
        )
        current_month_revenue = (
            Decimal(str(current_month_revenue_raw))
            if current_month_revenue_raw
            else Decimal("0")
        )

        # 订阅收入
        subscription_revenue_raw = (
            db.query(func.sum(Payment.amount))
            .filter(
                Payment.user_id == current_user.id,
                Payment.payment_type == PaymentType.SUBSCRIPTION,
                Payment.status == PaymentStatus.COMPLETED,
            )
            .scalar()
        )
        subscription_revenue = (
            Decimal(str(subscription_revenue_raw))
            if subscription_revenue_raw
            else Decimal("0")
        )

        # 一次性收入
        one_time_revenue_raw = (
            db.query(func.sum(Payment.amount))
            .filter(
                Payment.user_id == current_user.id,
                Payment.payment_type == PaymentType.ONE_TIME,
                Payment.status == PaymentStatus.COMPLETED,
            )
            .scalar()
        )
        one_time_revenue = (
            Decimal(str(one_time_revenue_raw))
            if one_time_revenue_raw
            else Decimal("0")
        )

        return PaymentStatsResponse(
            total_payments=total_payments,
            total_amount=total_amount,
            successful_payments=successful_payments,
            failed_payments=failed_payments,
            refunded_amount=refunded_amount,
            current_month_revenue=current_month_revenue,
            subscription_revenue=subscription_revenue,
            one_time_revenue=one_time_revenue,
        )

    except Exception as e:
        logger.error(f"获取支付统计失败: {e}")
        raise HTTPException(status_code=500, detail="获取支付统计失败")


# Webhook事件处理函数


async def _handle_subscription_activated(event: Dict[str, Any], db: Session):
    """
    处理订阅激活事件

    支持两种场景：
    1. 新订阅激活：直接激活现有订阅记录
    2. 订阅升级：PayPal创建新subscription_id，需要更新现有订阅记录
    """
    try:
        subscription_id = event.get("subscription_id")
        if not subscription_id:
            logger.error("订阅激活事件缺少subscription_id")
            return

        from app.models.subscription import UserQuota

        # 查找订阅
        subscription = (
            db.query(Subscription)
            .filter(Subscription.paypal_subscription_id == subscription_id)
            .first()
        )

        if not subscription:
            # 🔥 可能是订阅升级场景，查找对应的支付记录
            payment = (
                db.query(Payment)
                .filter(Payment.paypal_subscription_id == subscription_id)
                .filter(Payment.status == PaymentStatus.PENDING)
                .first()
            )

            if payment:
                # 这是升级场景，查找用户的现有订阅
                subscription = (
                    db.query(Subscription)
                    .filter(Subscription.user_id == payment.user_id)
                    .first()
                )

                if subscription:
                    logger.info(f"检测到订阅升级场景，用户 {payment.user_id}")
                    # 🔥 立即更新订阅的PayPal ID到数据库，确保后续查询能找到记录
                    db.query(Subscription).filter(
                        Subscription.id == subscription.id
                    ).update({"paypal_subscription_id": subscription_id})
                    db.flush()  # 立即同步到数据库，但不提交事务
                    # 同时更新对象属性，保持一致性
                    subscription.paypal_subscription_id = subscription_id
                else:
                    logger.warning(f"升级场景但未找到用户 {payment.user_id} 的订阅")
                    return
            else:
                logger.warning(f"未找到订阅或支付记录 {subscription_id}")
                return

        # 查找对应的支付记录来获取新套餐信息（如果还没有查找过）
        if 'payment' not in locals():
            payment = (
                db.query(Payment)
                .filter(Payment.paypal_subscription_id == subscription_id)
                .filter(Payment.status == PaymentStatus.PENDING)
                .first()
            )

        if payment:
            # 获取新套餐配置
            new_tier_str = getattr(payment, "subscription_tier", None)
            if new_tier_str:
                # 解析新套餐

                # 获取当前和新套餐配置
                current_tier = getattr(
                    subscription, "tier", SubscriptionTier.FREE
                )
                current_config = SUBSCRIPTION_TIERS_CONFIG.get(
                    current_tier, {}
                )

                new_tier = SubscriptionTier(new_tier_str)
                new_config = SUBSCRIPTION_TIERS_CONFIG[new_tier]

                # 🔥 更新订阅信息 - 保持原订阅周期不变，只升级套餐
                # 🔥 保持原来的会员时间周期不变
                # 使用subscription.id而不是paypal_subscription_id，确保能找到记录
                db.query(Subscription).filter(
                    Subscription.id == subscription.id
                ).update(
                    {
                        "status": SubscriptionStatus.ACTIVE,
                        "tier": new_tier,
                    }
                )

                # 🔥 更新用户配额 - 统一月度积分计算逻辑
                quota = (
                    db.query(UserQuota)
                    .filter(UserQuota.user_id == subscription.user_id)
                    .first()
                )

                if quota:
                    # 获取新套餐的月度积分
                    new_credits_monthly = new_config["credits_monthly"]
                    balance_before = getattr(quota, "remaining_credits", 0)

                    # 🔥 统一月度积分替换逻辑
                    # 所有用户（包括免费用户）都使用月度积分概念
                    # 升级时直接替换为新套餐的月度积分

                    # 🔥 统一月度积分替换逻辑
                    # 对于免费用户升级，直接给予完整的新套餐积分
                    if current_tier == SubscriptionTier.FREE:
                        new_total_credits = new_credits_monthly
                        new_remaining_credits = new_credits_monthly
                        credit_change = new_credits_monthly - balance_before
                    else:
                        # 付费用户升级，按增量计算
                        current_credits_monthly = current_config.get(
                            "credits_monthly", 0
                        )
                        credit_increase = (
                            new_credits_monthly - current_credits_monthly
                        )
                        new_total_credits = (
                            quota.total_credits + credit_increase
                        )
                        new_remaining_credits = (
                            balance_before + credit_increase
                        )
                        credit_change = credit_increase

                    # 更新配额
                    db.query(UserQuota).filter(
                        UserQuota.user_id == subscription.user_id
                    ).update(
                        {
                            "total_credits": new_total_credits,
                            "remaining_credits": new_remaining_credits,
                        }
                    )

                    # 记录积分变化交易
                    if credit_change != 0:
                        transaction_type = (
                            "UPGRADE_TO_PAID"
                            if current_tier == SubscriptionTier.FREE
                            else "UPGRADE_BONUS"
                        )
                        description = (
                            f"升级到{new_config['name']}套餐"
                            f"{'获得' if credit_change > 0 else '调整'}"
                            f"{abs(credit_change)}积分"
                        )

                        transaction = CreditTransaction(
                            user_id=subscription.user_id,
                            amount=credit_change,
                            transaction_type=transaction_type,
                            description=description,
                            payment_id=payment.id,
                            balance_before=balance_before,
                            balance_after=new_remaining_credits,
                        )
                        db.add(transaction)

                # 更新支付状态 - 使用payment.id确保能找到记录
                db.query(Payment).filter(
                    Payment.id == payment.id
                ).update(
                    {
                        "status": PaymentStatus.COMPLETED,
                        "completed_at": datetime.now(timezone.utc),
                    }
                )

                db.commit()
                logger.info(
                    f"订阅 {subscription_id} 升级成功，新套餐: {new_tier_str}"
                )
            else:
                # 普通激活，只更新状态
                # 🔥 如果subscription对象存在，使用subscription.id查询
                if subscription:
                    db.query(Subscription).filter(
                        Subscription.id == subscription.id
                    ).update({"status": SubscriptionStatus.ACTIVE})
                else:
                    # 如果没有subscription对象，使用paypal_subscription_id查询
                    db.query(Subscription).filter(
                        Subscription.paypal_subscription_id == subscription_id
                    ).update({"status": SubscriptionStatus.ACTIVE})
                db.commit()
                logger.info(f"订阅 {subscription_id} 已激活")
        else:
            # 没有找到支付记录，只激活订阅
            # 🔥 如果subscription对象存在，使用subscription.id查询
            if subscription:
                db.query(Subscription).filter(
                    Subscription.id == subscription.id
                ).update({"status": SubscriptionStatus.ACTIVE})
            else:
                # 如果没有subscription对象，使用paypal_subscription_id查询
                db.query(Subscription).filter(
                    Subscription.paypal_subscription_id == subscription_id
                ).update({"status": SubscriptionStatus.ACTIVE})
            db.commit()
            logger.info(f"订阅 {subscription_id} 已激活")

    except Exception as e:
        db.rollback()
        logger.error(f"处理订阅激活事件失败: {e}")


async def _handle_subscription_cancelled(event: Dict[str, Any], db: Session):
    """处理订阅取消事件"""
    try:
        subscription_id = event.get("subscription_id")
        if not subscription_id:
            logger.error("订阅取消事件缺少subscription_id")
            return

        from app.models.subscription import Subscription, SubscriptionStatus

        # 更新订阅状态
        subscription = (
            db.query(Subscription)
            .filter(Subscription.paypal_subscription_id == subscription_id)
            .first()
        )

        if subscription:
            # 正确的SQLAlchemy属性更新方式
            db.query(Subscription).filter(
                Subscription.paypal_subscription_id == subscription_id
            ).update(
                {
                    "status": SubscriptionStatus.CANCELLED,
                    "cancelled_at": datetime.now(timezone.utc),
                }
            )
            db.commit()
            logger.info(f"订阅 {subscription_id} 已取消")
        else:
            logger.warning(f"未找到订阅 {subscription_id}")

    except Exception as e:
        logger.error(f"处理订阅取消事件失败: {e}")


async def _handle_payment_completed(event: Dict[str, Any], db: Session):
    """处理支付完成事件"""
    try:
        payment_id = event.get("payment_id")
        if not payment_id:
            logger.error("支付完成事件缺少payment_id")
            return

        from app.models.payment import Payment, PaymentStatus

        # 更新支付状态
        payment = (
            db.query(Payment)
            .filter(Payment.paypal_payment_id == payment_id)
            .first()
        )

        if payment:
            # 正确的SQLAlchemy属性更新方式
            db.query(Payment).filter(
                Payment.paypal_payment_id == payment_id
            ).update(
                {
                    "status": PaymentStatus.COMPLETED,
                    "completed_at": datetime.now(timezone.utc),
                }
            )
            db.commit()
            logger.info(f"支付 {payment_id} 已完成")
        else:
            logger.warning(f"未找到支付 {payment_id}")

    except Exception as e:
        logger.error(f"处理支付完成事件失败: {e}")


async def _handle_payment_denied(event: Dict[str, Any], db: Session):
    """处理支付被拒绝事件"""
    try:
        payment_id = event.get("payment_id")
        if not payment_id:
            logger.error("支付拒绝事件缺少payment_id")
            return

        from app.models.payment import Payment, PaymentStatus

        # 更新支付状态
        payment = (
            db.query(Payment)
            .filter(Payment.paypal_payment_id == payment_id)
            .first()
        )

        if payment:
            # 正确的SQLAlchemy属性更新方式
            db.query(Payment).filter(
                Payment.paypal_payment_id == payment_id
            ).update({"status": PaymentStatus.FAILED})
            db.commit()
            logger.info(f"支付 {payment_id} 被拒绝")
        else:
            logger.warning(f"未找到支付 {payment_id}")

    except Exception as e:
        logger.error(f"处理支付拒绝事件失败: {e}")


async def _handle_subscription_suspended(event: Dict[str, Any], db: Session):
    """处理订阅暂停事件（支付失败导致）"""
    try:
        subscription_id = event.get("subscription_id")
        if not subscription_id:
            logger.error("订阅暂停事件缺少subscription_id")
            return

        # 查找订阅
        subscription = (
            db.query(Subscription)
            .filter(Subscription.paypal_subscription_id == subscription_id)
            .first()
        )

        if subscription:
            # 暂停订阅，但不立即降级，给用户一些时间解决支付问题
            db.query(Subscription).filter(
                Subscription.id == subscription.id
            ).update({"status": SubscriptionStatus.CANCELLED.value})
            db.commit()
            logger.info(f"订阅 {subscription_id} 因支付失败被暂停")
        else:
            logger.warning(f"未找到订阅 {subscription_id}")

    except Exception as e:
        logger.error(f"处理订阅暂停事件失败: {e}")


async def _handle_subscription_payment_failed(
    event: Dict[str, Any], db: Session
):
    """处理订阅支付失败事件"""
    try:
        subscription_id = event.get("subscription_id")
        if not subscription_id:
            logger.error("订阅支付失败事件缺少subscription_id")
            return

        # 查找订阅
        subscription = (
            db.query(Subscription)
            .filter(Subscription.paypal_subscription_id == subscription_id)
            .first()
        )

        if subscription:
            # 记录支付失败，但暂时不处理，等待PayPal重试
            logger.warning(f"订阅 {subscription_id} 支付失败，等待重试")
            # 可以在这里发送邮件通知用户更新支付方式
        else:
            logger.warning(f"未找到订阅 {subscription_id}")

    except Exception as e:
        logger.error(f"处理订阅支付失败事件失败: {e}")


async def _handle_subscription_expired(event: Dict[str, Any], db: Session):
    """处理订阅过期事件"""
    try:
        subscription_id = event.get("subscription_id")
        if not subscription_id:
            logger.error("订阅过期事件缺少subscription_id")
            return

        from app.services.subscription_service import SubscriptionService

        # 查找订阅
        subscription = (
            db.query(Subscription)
            .filter(Subscription.paypal_subscription_id == subscription_id)
            .first()
        )

        if subscription:
            # 自动降级到免费套餐
            subscription_service = SubscriptionService(db)
            success = subscription_service.downgrade_to_free(
                getattr(subscription, "user_id"), "PayPal订阅过期"
            )

            if success:
                logger.info(f"订阅 {subscription_id} 过期，用户已降级到免费套餐")
            else:
                logger.error(f"订阅 {subscription_id} 过期，降级失败")
        else:
            logger.warning(f"未找到订阅 {subscription_id}")

    except Exception as e:
        logger.error(f"处理订阅过期事件失败: {e}")


@router.get("/pending")
async def get_pending_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取用户未完成的支付记录"""
    try:
        now = utc_now()

        # 查询用户未过期的PENDING支付
        pending_payments = (
            db.query(Payment)
            .filter(
                Payment.user_id == current_user.id,
                Payment.status == PaymentStatus.PENDING,
                Payment.expires_at > now
            )
            .order_by(Payment.created_at.desc())
            .all()
        )

        # 转换为响应格式
        payment_responses = [
            PaymentResponse.model_validate(payment)
            for payment in pending_payments
        ]

        return {
            "success": True,
            "data": payment_responses,
            "total": len(payment_responses),
        }

    except Exception as e:
        logger.error(f"获取未完成支付失败: {e}")
        raise HTTPException(status_code=500, detail="获取未完成支付失败")


@router.post("/{payment_id}/cancel")
async def cancel_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """取消指定的支付记录"""
    try:
        # 查询支付记录
        payment = (
            db.query(Payment)
            .filter(
                Payment.id == payment_id,
                Payment.user_id == current_user.id,
                Payment.status == PaymentStatus.PENDING
            )
            .first()
        )

        if not payment:
            raise HTTPException(
                status_code=404,
                detail="支付记录不存在或无法取消"
            )

        # 检查支付是否已过期（简化检查）
        now = utc_now()
        expires_at = getattr(payment, 'expires_at', None)
        if expires_at and expires_at <= now:
            raise HTTPException(
                status_code=400,
                detail="支付已过期，无需手动取消"
            )

        # 更新支付状态为已取消
        db.query(Payment).filter(Payment.id == payment_id).update({
            "status": PaymentStatus.CANCELLED.value,
            "updated_at": now
        })
        db.commit()

        logger.info(f"用户 {current_user.id} 取消了支付 {payment_id}")

        return {
            "success": True,
            "message": "支付已取消",
            "data": {
                "payment_id": payment_id,
                "status": "cancelled",
                "cancelled_at": now.isoformat()
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"取消支付失败: {e}")
        raise HTTPException(status_code=500, detail="取消支付失败")


@router.post("/{payment_id}/continue")
async def continue_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """继续未完成的支付（重新生成PayPal链接）"""
    try:
        # 查询支付记录
        payment = (
            db.query(Payment)
            .filter(
                Payment.id == payment_id,
                Payment.user_id == current_user.id,
                Payment.status == PaymentStatus.PENDING
            )
            .first()
        )

        if not payment:
            raise HTTPException(
                status_code=404,
                detail="支付记录不存在或无法继续"
            )

        # 检查支付是否已过期（简化检查）
        now = utc_now()
        expires_at = getattr(payment, 'expires_at', None)
        if expires_at and expires_at <= now:
            raise HTTPException(
                status_code=400,
                detail="支付已过期，请重新发起支付"
            )

        # 如果有PayPal订阅ID，返回现有的支付链接
        paypal_subscription_id = getattr(
            payment, 'paypal_subscription_id', None
        )
        if paypal_subscription_id:
            # 这里应该调用PayPal API获取订阅的approval_url
            # 为简化实现，返回基本信息
            amount = getattr(payment, 'amount', 0)
            description = getattr(payment, 'description', '')

            return {
                "success": True,
                "message": "支付链接已生成",
                "data": {
                    "payment_id": payment_id,
                    "paypal_subscription_id": paypal_subscription_id,
                    "amount": float(amount) if amount else 0.0,
                    "expires_at": (
                        expires_at.isoformat() if expires_at else None
                    ),
                    "description": description
                }
            }
        else:
            raise HTTPException(
                status_code=400,
                detail="支付记录缺少PayPal信息，请重新发起支付"
            )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"继续支付失败: {e}")
        raise HTTPException(status_code=500, detail="继续支付失败")
