#!/usr/bin/env python3
"""
全新的PayPal测试 - 避免缓存问题
"""
import asyncio
import sys
from pathlib import Path
from dotenv import load_dotenv

# 清除所有app模块缓存
modules_to_clear = [mod for mod in sys.modules.keys()
                    if mod.startswith('app.')]
for mod in modules_to_clear:
    if mod in sys.modules:
        del sys.modules[mod]

# 添加项目路径
sys.path.append('/var/www/OrangeAI/backend')

# 强制重新加载环境变量
env_path = Path('/var/www/OrangeAI/.env')
load_dotenv(env_path, override=True)


async def test_fresh_paypal():
    """全新的PayPal测试"""

    try:
        # 重新导入所有模块
        from app.services.paypal_service import PayPalService
        from app.models.subscription import SubscriptionTier
        from app.config import settings

        print("🔍 全新PayPal生产环境测试...")
        env_type = '生产环境' if not settings.PAYPAL_SANDBOX else '沙盒环境'
        print(f"🌐 Settings环境: {env_type}")
        print(f"🔗 Settings Client ID: {settings.PAYPAL_CLIENT_ID}")
        if settings.PAYPAL_CLIENT_SECRET:
            print(f"🔑 Settings Client Secret: "
                  f"{settings.PAYPAL_CLIENT_SECRET[:10]}...")

        # 创建新的PayPal服务实例
        paypal = PayPalService()
        paypal_env = '生产环境' if not paypal.sandbox else '沙盒环境'
        print(f"🌐 PayPal服务环境: {paypal_env}")
        print(f"🔗 PayPal服务 Client ID: {paypal.client_id}")
        print(f"🔗 PayPal服务 Base URL: {paypal.base_url}")

        # 1. 测试访问令牌获取
        print("\n步骤1: 获取访问令牌...")
        try:
            token = await paypal.get_access_token()
            print(f"✅ PayPal访问令牌获取成功: {token[:20]}...")
        except Exception as e:
            print(f"❌ 获取访问令牌失败: {e}")
            return False

        # 2. 创建订阅计划
        print("\n步骤2: 创建标准版订阅计划...")
        try:
            # 创建产品
            product = await paypal.create_product(SubscriptionTier.STANDARD)
            print(f"✅ 产品创建成功: {product.get('id', '未知')}")

            # 创建订阅计划
            plan = await paypal.create_subscription_plan(
                SubscriptionTier.STANDARD, 'monthly')
            plan_id = plan.get('id', '未知')
            print(f"✅ 订阅计划创建成功: {plan_id}")

        except Exception as e:
            print(f"❌ 创建订阅计划失败: {e}")
            return False

        # 3. 测试创建订阅
        print("\n步骤3: 测试创建订阅...")
        try:
            test_subscription = await paypal.create_subscription(
                plan_id=plan_id,
                subscriber_email='test@orangeai.me',
                return_url='https://orangeai.me/subscription/success',
                cancel_url='https://orangeai.me/subscription/cancel'
            )

            # 提取approval_url
            approval_url = None
            for link in test_subscription.get('links', []):
                if link.get('rel') == 'approve':
                    approval_url = link.get('href')
                    break

            print(f"✅ 测试订阅创建成功: "
                  f"{test_subscription.get('id', '未知')}")
            if approval_url:
                print(f"🔗 生产环境支付链接: {approval_url}")

                # 检查链接是否包含sandbox
                if 'sandbox' in approval_url.lower():
                    print("⚠️  警告：支付链接仍然包含sandbox!")
                    return False
                else:
                    print("✅ 确认：这是真实的生产环境支付链接！")

        except Exception as e:
            print(f"❌ 测试订阅创建失败: {e}")
            return False

        print("\n✅ PayPal生产环境配置完成！")
        return True

    except Exception as e:
        print(f"❌ PayPal生产环境测试失败: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    print("🚀 开始全新PayPal生产环境测试...")
    result = asyncio.run(test_fresh_paypal())
    print(f"\n测试结果: {'✅ 成功' if result else '❌ 失败'}")
