from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.subscription import (
    AllTiersResponse,
    SubscriptionTierConfig,
    SubscriptionResponse,
    SubscriptionUpgradeRequest,
    SubscriptionCancelRequest,
    SubscriptionStatsResponse,
    SubscriptionWithConfig,
    UserQuotaResponse,
)
from app.models.subscription import SubscriptionTier
from app.services.subscription_service import (
    SubscriptionService,
    SubscriptionServiceError,
)
from app.core.auth import get_current_user
from app.utils.logger import logger

# 订阅套餐配置（与前端保持一致）
SUBSCRIPTION_TIERS_CONFIG = {
    SubscriptionTier.FREE: {
        "name": "Free",
        "name_zh": "免费版",
        "description": "Perfect for trying out Orange.ai",
        "description_zh": "完美的Orange.ai体验入门",
        "price_monthly": 0,
        "price_yearly": 0,
        "credits_monthly": 0,
        "credits_yearly": 0,
        "max_concurrent_tasks": 1,
        "priority": "low",
        "features": [
            "2 lifetime video generations",
            "Basic AI models",
            "Standard resolution (720P)",
            "Watermark on videos",
            "Community support",
        ],
        "features_zh": [
            "终身2次视频生成",
            "基础AI模型",
            "标准分辨率 (720P)",
            "视频水印",
            "社区支持",
        ],
        "lifetime_quota": 2,
        "popular": False,
        "paypal_plan_id_monthly": "",
        "paypal_plan_id_yearly": "",
    },
    SubscriptionTier.STANDARD: {
        "name": "Standard",
        "name_zh": "标准版",
        "description": "Great for regular content creators",
        "description_zh": "常规内容创作者的理想选择",
        "price_monthly": 29,
        "price_yearly": 299,
        "credits_monthly": 300,
        "credits_yearly": 3600,
        "max_concurrent_tasks": 3,
        "priority": "normal",
        "features": [
            "300 credits per month (10 videos)",
            "All AI models available",
            "Up to 1080P resolution",
            "No watermark",
            "Priority processing",
            "Email support",
        ],
        "features_zh": [
            "每月300积分 (10个视频)",
            "所有AI模型可用",
            "最高1080P分辨率",
            "无水印",
            "优先处理",
            "邮件支持",
        ],
        "lifetime_quota": None,
        "popular": False,
        "paypal_plan_id_monthly": "P-STANDARD-MONTHLY",
        "paypal_plan_id_yearly": "P-STANDARD-YEARLY",
    },
    SubscriptionTier.PRO: {
        "name": "Pro",
        "name_zh": "专业版",
        "description": "Best for professional creators",
        "description_zh": "专业创作者的最佳选择",
        "price_monthly": 59,
        "price_yearly": 599,
        "credits_monthly": 750,
        "credits_yearly": 9000,
        "max_concurrent_tasks": 5,
        "priority": "high",
        "features": [
            "750 credits per month (25 videos)",
            "Latest AI models & features",
            "Up to 4K resolution",
            "Advanced camera movements",
            "Batch processing",
            "Priority support",
            "Analytics dashboard",
        ],
        "features_zh": [
            "每月750积分 (25个视频)",
            "最新AI模型和功能",
            "最高4K分辨率",
            "高级运镜功能",
            "批量处理",
            "优先支持",
            "数据分析面板",
        ],
        "lifetime_quota": None,
        "popular": True,
        "paypal_plan_id_monthly": "P-PRO-MONTHLY",
        "paypal_plan_id_yearly": "P-PRO-YEARLY",
    },
    SubscriptionTier.ULTIMATE: {
        "name": "Ultimate",
        "name_zh": "旗舰版",
        "description": "For agencies and power users",
        "description_zh": "企业和重度用户专享",
        "price_monthly": 149,
        "price_yearly": 1499,
        "credits_monthly": 2250,
        "credits_yearly": 27000,
        "max_concurrent_tasks": 10,
        "priority": "highest",
        "features": [
            "2250 credits per month (75 videos)",
            "Exclusive beta features",
            "Custom AI model training",
            "White-label options",
            "API access",
            "Dedicated support",
            "Custom integrations",
            "Advanced analytics",
        ],
        "features_zh": [
            "每月2250积分 (75个视频)",
            "专享Beta功能",
            "自定义AI模型训练",
            "白标选项",
            "API访问",
            "专属支持",
            "自定义集成",
            "高级数据分析",
        ],
        "lifetime_quota": None,
        "popular": False,
        "paypal_plan_id_monthly": "P-ULTIMATE-MONTHLY",
        "paypal_plan_id_yearly": "P-ULTIMATE-YEARLY",
    },
}

router = APIRouter()


@router.get("/tiers", response_model=AllTiersResponse)
async def get_subscription_tiers(
    current_user: Optional[User] = Depends(get_current_user),
):
    """获取所有订阅套餐配置"""
    try:
        tiers = []
        for tier, config in SUBSCRIPTION_TIERS_CONFIG.items():
            tier_config = SubscriptionTierConfig(tier=tier, **config)
            tiers.append(tier_config)

        # 获取当前用户的套餐等级
        current_tier = None
        if current_user:
            # 这里可以添加获取当前用户套餐的逻辑
            pass

        return AllTiersResponse(tiers=tiers, current_user_tier=current_tier)

    except Exception as e:
        logger.error(f"获取订阅套餐失败: {e}")
        raise HTTPException(status_code=500, detail="获取套餐信息失败")


@router.get("/current", response_model=SubscriptionWithConfig)
async def get_current_subscription(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取当前用户的订阅信息"""
    try:
        subscription_service = SubscriptionService(db)
        subscription = subscription_service.get_user_subscription(
            current_user.id
        )

        if not subscription:
            # 为新用户创建免费订阅
            subscription = subscription_service.create_free_subscription(
                current_user.id
            )

        # 获取套餐配置
        tier_value = SubscriptionTier(subscription.tier)  # 确保是枚举类型
        config = SUBSCRIPTION_TIERS_CONFIG[tier_value]
        tier_config = SubscriptionTierConfig(tier=tier_value, **config)

        # 获取配额信息
        quota = subscription_service.get_user_quota(current_user.id)

        subscription_response = SubscriptionResponse.from_orm(subscription)
        # 手动设置quota，因为from_orm不会自动处理这个关系
        subscription_response.quota = (
            UserQuotaResponse.from_orm(quota) if quota else None
        )

        return SubscriptionWithConfig(
            **subscription_response.dict(), config=tier_config
        )

    except SubscriptionServiceError as e:
        logger.error(f"获取用户订阅失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"获取当前订阅失败: {e}")
        raise HTTPException(status_code=500, detail="获取订阅信息失败")


@router.get("/stats", response_model=SubscriptionStatsResponse)
async def get_subscription_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """获取用户订阅统计信息"""
    try:
        subscription_service = SubscriptionService(db)
        stats = subscription_service.get_subscription_stats(current_user.id)

        return SubscriptionStatsResponse(**stats)

    except SubscriptionServiceError as e:
        logger.error(f"获取订阅统计失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"获取订阅统计失败: {e}")
        raise HTTPException(status_code=500, detail="获取统计信息失败")


@router.post("/upgrade")
async def upgrade_subscription(
    upgrade_request: SubscriptionUpgradeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """升级用户订阅"""
    try:
        subscription_service = SubscriptionService(db)

        # 调用订阅升级服务
        result = await subscription_service.upgrade_subscription(
            user_id=current_user.id,
            new_tier=upgrade_request.new_tier,
            billing_cycle=upgrade_request.billing_cycle,
        )

        logger.info(
            f"用户 {current_user.id} 发起订阅升级: {upgrade_request.new_tier}"
        )

        return {
            "success": True,
            "message": "订阅升级请求已创建",
            "data": result,
        }

    except SubscriptionServiceError as e:
        logger.error(f"订阅升级失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"订阅升级失败: {e}")
        raise HTTPException(status_code=500, detail="订阅升级失败")


@router.post("/cancel")
async def cancel_subscription(
    cancel_request: SubscriptionCancelRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """取消用户订阅"""
    try:
        subscription_service = SubscriptionService(db)

        # 调用订阅取消服务
        success = await subscription_service.cancel_subscription(
            user_id=current_user.id, reason=cancel_request.reason
        )

        if success:
            logger.info(f"用户 {current_user.id} 订阅取消成功")
            return {"success": True, "message": "订阅已成功取消"}
        else:
            raise HTTPException(status_code=400, detail="订阅取消失败")

    except SubscriptionServiceError as e:
        logger.error(f"订阅取消失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"订阅取消失败: {e}")
        raise HTTPException(status_code=500, detail="订阅取消失败")


@router.get("/can-generate")
async def can_generate_video(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """检查用户是否可以生成视频"""
    try:
        subscription_service = SubscriptionService(db)
        can_generate, reason = subscription_service.can_generate_video(
            current_user.id
        )

        return {"can_generate": can_generate, "reason": reason}

    except Exception as e:
        logger.error(f"检查生成权限失败: {e}")
        raise HTTPException(status_code=500, detail="检查权限失败")
