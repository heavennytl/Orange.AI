#!/usr/bin/env python3
"""
测试PayPal Webhook接收功能
"""
import asyncio
import json
import httpx


async def test_webhook():
    """测试PayPal webhook接收"""

    # 模拟PayPal发送的订阅激活webhook事件
    webhook_data = {
        "id": "WH-TEST-12345",
        "event_version": "1.0",
        "create_time": "2025-07-17T10:30:00Z",
        "resource_type": "subscription",
        "event_type": "BILLING.SUBSCRIPTION.ACTIVATED",
        "summary": "Subscription activated",
        "resource": {
            "id": "I-KCY2UJNLM1NX",  # 使用之前创建的订阅ID
            "plan_id": "P-8TM09856Y2057344LNB4GR6I",
            "status": "ACTIVE",
            "subscriber": {
                "email_address": "test@orangeai.me"
            },
            "billing_info": {
                "outstanding_balance": {
                    "currency_code": "USD",
                    "value": "0.00"
                }
            }
        }
    }

    print("🔍 测试PayPal Webhook接收...")

    async with httpx.AsyncClient() as client:
        # 发送webhook到后端
        webhook_response = await client.post(
            "http://47.250.188.111/api/v1/payments/webhook/paypal",
            json=webhook_data,
            headers={
                "Content-Type": "application/json",
                "PayPal-Transmission-Id": "test-transmission-id",
                "PayPal-Cert-Id": "test-cert-id",
                "PayPal-Auth-Algo": "SHA256withRSA",
                "PayPal-Transmission-Sig": "test-signature",
                "PayPal-Transmission-Time": "2025-07-17T10:30:00Z"
            },
            timeout=30.0
        )

        print(f"Webhook响应状态码: {webhook_response.status_code}")

        if webhook_response.status_code == 200:
            response_data = webhook_response.json()
            print("✅ Webhook处理成功!")
            print(json.dumps(response_data, indent=2, ensure_ascii=False))
            return True
        else:
            print(f"❌ Webhook处理失败: {webhook_response.status_code}")
            try:
                error_data = webhook_response.json()
                print(f"错误详情: {error_data}")
            except Exception:
                print(f"错误内容: {webhook_response.text}")
            return False


async def test_payment_history():
    """测试支付历史查询"""

    print("\n🔍 测试支付历史查询...")

    # 先登录获取cookie
    async with httpx.AsyncClient() as client:
        login_response = await client.post(
            "http://47.250.188.111/api/v1/auth/login",
            json={
                "email": "test@orangeai.me",
                "password": "test123456"
            }
        )

        if login_response.status_code != 200:
            print(f"❌ 登录失败: {login_response.status_code}")
            return False

        cookies = login_response.cookies

        # 查询支付历史
        history_response = await client.get(
            "http://47.250.188.111/api/v1/payments/"
            "history?page=1&page_size=5",
            cookies=cookies
        )

        print(f"支付历史查询状态码: {history_response.status_code}")

        if history_response.status_code == 200:
            history_data = history_response.json()
            print("✅ 支付历史查询成功!")
            print(f"总支付记录数: {history_data.get('total', 0)}")

            payments = history_data.get('payments', [])
            for payment in payments:
                payment_info = (
                    f"- 支付ID: {payment['id']}, "
                    f"金额: ${payment['amount']}, "
                    f"状态: {payment['status']}, "
                    f"套餐: {payment['subscription_tier']}"
                )
                print(payment_info)

            return True
        else:
            print(f"❌ 支付历史查询失败: {history_response.status_code}")
            return False


if __name__ == "__main__":
    print("🚀 开始PayPal Webhook和支付历史测试...")

    # 测试webhook
    webhook_result = asyncio.run(test_webhook())

    # 测试支付历史
    history_result = asyncio.run(test_payment_history())

    print("\n测试结果:")
    print(f"Webhook测试: {'✅ 成功' if webhook_result else '❌ 失败'}")
    print(f"支付历史测试: {'✅ 成功' if history_result else '❌ 失败'}")
