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
)
from app.schemas.payment import (
    PaymentHistoryResponse,
    PaymentStatsResponse,
    PaymentResponse,
)
from app.services.paypal_service import paypal_service
from app.utils.logger import get_logger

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
    """处理订阅激活事件"""
    try:
        subscription_id = event.get("subscription_id")
        if not subscription_id:
            logger.error("订阅激活事件缺少subscription_id")
            return

        from app.models.subscription import (
            Subscription,
            SubscriptionStatus,
            UserQuota,
            SUBSCRIPTION_TIERS_CONFIG,
        )
        from app.models.payment import CreditTransaction

        # 查找订阅
        subscription = (
            db.query(Subscription)
            .filter(Subscription.paypal_subscription_id == subscription_id)
            .first()
        )

        if not subscription:
            logger.warning(f"未找到订阅 {subscription_id}")
            return

        # 查找对应的支付记录来获取新套餐信息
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
                from app.models.subscription import SubscriptionTier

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
                db.query(Subscription).filter(
                    Subscription.paypal_subscription_id == subscription_id
                ).update(
                    {
                        "status": SubscriptionStatus.ACTIVE,
                        "tier": new_tier,
                    }
                )

                # 🔥 更新用户配额 - 积分计算逻辑按用户要求修复
                quota = (
                    db.query(UserQuota)
                    .filter(UserQuota.user_id == subscription.user_id)
                    .first()
                )

                if quota:
                    current_credits_monthly = current_config.get(
                        "credits_monthly", 0
                    )
                    new_credits_monthly = new_config["credits_monthly"]

                    # 🔥 积分增量 = 新套餐月度积分 - 旧套餐月度积分
                    credit_increase = (
                        new_credits_monthly - current_credits_monthly
                    )

                    balance_before = getattr(quota, "remaining_credits", 0)
                    current_total = getattr(quota, "total_credits", 0)

                    # 🔥 修复积分更新逻辑
                    # total_credits: 原有总积分 + 增量积分
                    # remaining_credits: 原有剩余积分 + 增量积分
                    new_total_credits = current_total + credit_increase
                    new_remaining_credits = balance_before + credit_increase

                    db.query(UserQuota).filter(
                        UserQuota.user_id == subscription.user_id
                    ).update(
                        {
                            "total_credits": new_total_credits,
                            "remaining_credits": new_remaining_credits,
                        }
                    )

                    # 记录积分增加交易
                    if credit_increase > 0:
                        transaction = CreditTransaction(
                            user_id=subscription.user_id,
                            amount=credit_increase,
                            transaction_type="UPGRADE_BONUS",
                            description=f"升级到{new_config['name']}套餐获得积分",
                            payment_id=payment.id,
                            balance_before=balance_before,
                            balance_after=balance_before + credit_increase,
                        )
                        db.add(transaction)

                # 更新支付状态
                db.query(Payment).filter(
                    Payment.paypal_subscription_id == subscription_id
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
                db.query(Subscription).filter(
                    Subscription.paypal_subscription_id == subscription_id
                ).update({"status": SubscriptionStatus.ACTIVE})
                db.commit()
                logger.info(f"订阅 {subscription_id} 已激活")
        else:
            # 没有找到支付记录，只激活订阅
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
