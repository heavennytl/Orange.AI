import base64
from typing import Dict, Any
import httpx
from datetime import datetime, timezone

from app.config import settings
from app.utils.logger import logger
from app.models.subscription import SubscriptionTier


class PayPalServiceError(Exception):
    """PayPal服务错误"""

    pass


# 订阅套餐配置（🔥 统一为PRD标准）
SUBSCRIPTION_TIERS_CONFIG = {
    SubscriptionTier.FREE: {
        "name": "Free",
        "name_zh": "免费版",
        "price_monthly": 0,
        "price_yearly": 0,
        "credits_monthly": 0,  # 🔥 FREE用户月度积分为0
        "lifetime_quota": 60,  # 🔥 FREE用户有60个生命周期积分
    },
    SubscriptionTier.STANDARD: {
        "name": "Standard",
        "name_zh": "标准版",
        "price_monthly": 12.99,
        "price_yearly": 129.99,
        "credits_monthly": 1000,
        "lifetime_quota": None,  # 无限制
    },
    SubscriptionTier.PRO: {
        "name": "Pro",
        "name_zh": "专业版",
        "price_monthly": 44.99,
        "price_yearly": 449.99,
        "credits_monthly": 4500,
        "lifetime_quota": None,
    },
    SubscriptionTier.ULTIMATE: {
        "name": "Ultimate",
        "name_zh": "旗舰版",
        "price_monthly": 129.99,
        "price_yearly": 1299.99,
        "credits_monthly": 15000,
        "lifetime_quota": None,
    },
}


class PayPalService:
    """PayPal支付服务"""

    def __init__(self):
        self.client_id = settings.PAYPAL_CLIENT_ID
        self.client_secret = settings.PAYPAL_CLIENT_SECRET
        self.sandbox = settings.PAYPAL_SANDBOX

        # PayPal API 基础URL
        if self.sandbox:
            self.base_url = "https://api-m.sandbox.paypal.com"
        else:
            self.base_url = "https://api-m.paypal.com"

        self._access_token = None
        self._token_expires_at = None

    async def get_access_token(self) -> str:
        """获取PayPal访问令牌"""
        # 检查是否有有效的令牌
        if (
            self._access_token
            and self._token_expires_at
            and datetime.now(timezone.utc)
            < datetime.fromtimestamp(self._token_expires_at, timezone.utc)
        ):
            return self._access_token

        # 获取新的访问令牌
        auth_string = f"{self.client_id}:{self.client_secret}"
        auth_bytes = auth_string.encode("ascii")
        auth_b64 = base64.b64encode(auth_bytes).decode("ascii")

        headers = {
            "Accept": "application/json",
            "Accept-Language": "en_US",
            "Authorization": f"Basic {auth_b64}",
            "Content-Type": "application/x-www-form-urlencoded",
        }

        data = "grant_type=client_credentials"

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/v1/oauth2/token",
                    headers=headers,
                    content=data,
                )
                response.raise_for_status()

                token_data = response.json()
                self._access_token = token_data["access_token"]

                # 设置令牌过期时间（提前5分钟过期）
                expires_in = token_data.get("expires_in", 3600) - 300
                self._token_expires_at = (
                    datetime.now(timezone.utc).timestamp() + expires_in
                )

                logger.info("PayPal访问令牌获取成功")
                return self._access_token

        except Exception as e:
            logger.error(f"获取PayPal访问令牌失败: {e}")
            raise PayPalServiceError(f"获取访问令牌失败: {str(e)}")

    async def create_product(self, tier: SubscriptionTier) -> Dict[str, Any]:
        """创建PayPal产品"""
        config = SUBSCRIPTION_TIERS_CONFIG[tier]

        product_data = {
            "id": f"orange-ai-{tier.value}",
            "name": f"Orange.ai {config['name']} Subscription",
            "description": (
                f"{config['name']} subscription plan for Orange.ai "
                "video generation service"
            ),
            "type": "SERVICE",
            "category": "SOFTWARE",
            "home_url": "https://orangeai.me",
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {await self.get_access_token()}",
            "PayPal-Request-Id": f"product-{tier.value}",
            "Prefer": "return=representation",
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/v1/catalogs/products",
                    headers=headers,
                    json=product_data,
                )

                if response.status_code == 201:
                    product_info = response.json()
                    logger.info(f"PayPal产品创建成功: {product_info['id']}")
                    return product_info
                elif response.status_code == 422:
                    # 检查是否是产品已存在的错误
                    error_data = response.json()
                    if any(
                        detail.get("issue") == "DUPLICATE_RESOURCE_IDENTIFIER"
                        for detail in error_data.get("details", [])
                    ):
                        logger.info(f"PayPal产品已存在: {product_data['id']}")
                        return {
                            "id": product_data["id"],
                            "name": product_data["name"],
                        }
                    else:
                        raise PayPalServiceError(f"创建产品失败: {error_data}")
                else:
                    error_data = response.json()
                    raise PayPalServiceError(f"创建产品失败: {error_data}")

        except Exception as e:
            if "PayPalServiceError" in str(type(e)):
                raise e
            logger.error(f"创建PayPal产品失败: {e}")
            raise PayPalServiceError(f"创建产品失败: {str(e)}")

    async def create_subscription_plan(
        self, tier: SubscriptionTier, billing_cycle: str = "monthly"
    ) -> Dict[str, Any]:
        """创建PayPal订阅计划"""
        # Free用户不应该创建PayPal订阅计划
        if tier == SubscriptionTier.FREE:
            raise PayPalServiceError("Free用户不需要PayPal订阅计划")

        # 先确保产品存在
        await self.create_product(tier)

        config = SUBSCRIPTION_TIERS_CONFIG[tier]

        # 确定价格和周期
        # 只支持月度订阅
        amount = config["price_monthly"]
        interval_unit = "MONTH"
        interval_count = 1
        plan_data = {
            "product_id": f"orange-ai-{tier.value}",
            "name": f"Orange.ai {config['name']} Plan ({billing_cycle})",
            "description": f"{config['name']} subscription plan",
            "status": "ACTIVE",
            "billing_cycles": [
                {
                    "frequency": {
                        "interval_unit": interval_unit,
                        "interval_count": interval_count,
                    },
                    "tenure_type": "REGULAR",
                    "sequence": 1,
                    "total_cycles": 0,  # 无限循环
                    "pricing_scheme": {
                        "fixed_price": {
                            "value": str(amount),
                            "currency_code": "USD",
                        }
                    },
                }
            ],
            "payment_preferences": {
                "auto_bill_outstanding": True,
                "setup_fee": {"value": "0", "currency_code": "USD"},
                "setup_fee_failure_action": "CONTINUE",
                "payment_failure_threshold": 3,
            },
            "taxes": {"percentage": "0", "inclusive": False},
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {await self.get_access_token()}",
            "PayPal-Request-Id": f"plan-{tier.value}-{billing_cycle}",
            "Prefer": "return=representation",
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/v1/billing/plans",
                    headers=headers,
                    json=plan_data,
                )

                if response.status_code in [200, 201]:
                    plan_info = response.json()
                    if response.status_code == 201:
                        logger.info(
                            f"PayPal订阅计划创建成功: {plan_info['id']}"
                        )
                    else:
                        logger.info(f"PayPal订阅计划已存在: {plan_info['id']}")
                    return plan_info
                else:
                    error_data = response.json()
                    raise PayPalServiceError(f"创建订阅计划失败: {error_data}")

        except Exception as e:
            if "PayPalServiceError" in str(type(e)):
                raise e
            logger.error(f"创建PayPal订阅计划失败: {e}")
            raise PayPalServiceError(f"创建订阅计划失败: {str(e)}")

    async def create_subscription(
        self,
        plan_id: str,
        subscriber_email: str,
        return_url: str,
        cancel_url: str,
    ) -> Dict[str, Any]:
        """创建PayPal订阅"""
        subscription_data = {
            "plan_id": plan_id,
            "subscriber": {"email_address": subscriber_email},
            "application_context": {
                "brand_name": "Orange.ai",
                "locale": "en-US",
                "shipping_preference": "NO_SHIPPING",
                "user_action": "SUBSCRIBE_NOW",
                "payment_method": {
                    "payer_selected": "PAYPAL",
                    "payee_preferred": "IMMEDIATE_PAYMENT_REQUIRED",
                },
                "return_url": return_url,
                "cancel_url": cancel_url,
            },
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {await self.get_access_token()}",
            "PayPal-Request-Id": f"sub-{datetime.now().timestamp()}",
            "Prefer": "return=representation",
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/v1/billing/subscriptions",
                    headers=headers,
                    json=subscription_data,
                )

                if response.status_code == 201:
                    subscription_info = response.json()
                    logger.info(
                        f"PayPal订阅创建成功: {subscription_info['id']}"
                    )
                    return subscription_info
                else:
                    error_data = response.json()
                    raise PayPalServiceError(f"创建订阅失败: {error_data}")

        except Exception as e:
            logger.error(f"创建PayPal订阅失败: {e}")
            raise PayPalServiceError(f"创建订阅失败: {str(e)}")

    async def get_subscription_details(
        self, subscription_id: str
    ) -> Dict[str, Any]:
        """获取PayPal订阅详情"""
        headers = {
            "Authorization": f"Bearer {await self.get_access_token()}",
            "Accept": "application/json",
        }

        try:
            async with httpx.AsyncClient() as client:
                url = (
                    f"{self.base_url}/v1/billing/subscriptions/"
                    f"{subscription_id}"
                )
                response = await client.get(url, headers=headers)
                response.raise_for_status()

                subscription_data = response.json()
                logger.info(f"获取PayPal订阅详情成功: {subscription_id}")
                return subscription_data

        except Exception as e:
            logger.error(f"获取PayPal订阅详情失败: {e}")
            raise PayPalServiceError(f"获取订阅详情失败: {str(e)}")

    async def cancel_subscription(
        self, subscription_id: str, reason: str = "User requested cancellation"
    ) -> bool:
        """取消PayPal订阅"""
        cancel_data = {"reason": reason}

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {await self.get_access_token()}",
        }

        try:
            async with httpx.AsyncClient() as client:
                cancel_url = (
                    f"{self.base_url}/v1/billing/subscriptions/"
                    f"{subscription_id}/cancel"
                )
                response = await client.post(
                    cancel_url, headers=headers, json=cancel_data
                )

                if response.status_code == 204:
                    logger.info(f"PayPal订阅取消成功: {subscription_id}")
                    return True
                else:
                    error_data = response.json()
                    raise PayPalServiceError(f"取消订阅失败: {error_data}")

        except Exception as e:
            logger.error(f"取消PayPal订阅失败: {e}")
            raise PayPalServiceError(f"取消订阅失败: {str(e)}")

    async def verify_webhook_signature(
        self, webhook_id: str, headers: Dict[str, str], body: bytes
    ) -> bool:
        """验证PayPal Webhook签名"""
        # TODO: 实现PayPal Webhook签名验证
        # 这里先简单返回True，实际生产环境需要验证签名
        return True

    def parse_webhook_event(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """解析PayPal Webhook事件"""
        try:
            event_type = payload.get("event_type")
            resource = payload.get("resource", {})

            parsed_event = {
                "event_id": payload.get("id"),
                "event_type": event_type,
                "create_time": payload.get("create_time"),
                "resource_type": payload.get("resource_type"),
                "resource": resource,
            }

            # 根据事件类型解析不同的资源信息
            if event_type and "BILLING.SUBSCRIPTION" in event_type:
                parsed_event["subscription_id"] = resource.get("id")
                parsed_event["status"] = resource.get("status")

            elif event_type and "PAYMENT" in event_type:
                parsed_event["payment_id"] = resource.get("id")
                parsed_event["amount"] = resource.get("amount", {})
                parsed_event["status"] = resource.get("status")

            logger.info(f"PayPal Webhook事件解析成功: {event_type}")
            return parsed_event

        except Exception as e:
            logger.error(f"解析PayPal Webhook事件失败: {e}")
            raise PayPalServiceError(f"解析Webhook事件失败: {str(e)}")


# 创建全局PayPal服务实例
paypal_service = PayPalService()
