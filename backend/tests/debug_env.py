#!/usr/bin/env python3
"""
调试环境变量加载
"""
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# 添加项目路径
sys.path.append('/var/www/OrangeAI/backend')


def debug_env():
    print("🔍 调试环境变量加载...")

    # 检查.env文件路径
    env_path = Path('/var/www/OrangeAI/.env')
    print(f"预期的.env文件路径: {env_path}")
    print(f".env文件是否存在: {env_path.exists()}")

    if env_path.exists():
        print(f".env文件大小: {env_path.stat().st_size} bytes")

        # 读取.env文件内容
        with open(env_path, 'r') as f:
            content = f.read()
            print("\n📄 .env文件中的PayPal配置:")
            for i, line in enumerate(content.split('\n')):
                if 'PAYPAL' in line and not line.strip().startswith('#'):
                    print(f"  第{i+1}行: {line}")

    # 清除现有环境变量
    print("\n🧹 清除现有PayPal环境变量...")
    for key in ['PAYPAL_SANDBOX', 'PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET']:
        if key in os.environ:
            del os.environ[key]
            print(f"  已清除: {key}")

    # 强制重新加载环境变量
    print("\n🔄 强制重新加载环境变量...")
    load_result = load_dotenv(env_path, override=True)
    print(f"load_dotenv(override=True)结果: {load_result}")

    # 检查PayPal配置
    print("\n📋 重新加载后的环境变量检查:")
    paypal_sandbox = os.getenv("PAYPAL_SANDBOX")
    paypal_client_id = os.getenv("PAYPAL_CLIENT_ID", "未设置")
    paypal_client_secret = os.getenv("PAYPAL_CLIENT_SECRET", "未设置")

    print(f"PAYPAL_SANDBOX: '{paypal_sandbox}'")
    print(f"PAYPAL_CLIENT_ID: {paypal_client_id}")
    if paypal_client_secret != "未设置":
        print(f"PAYPAL_CLIENT_SECRET: {paypal_client_secret[:20]}...")

    # 重新导入settings检查
    print("\n⚙️  重新导入Settings配置检查:")
    try:
        # 清除模块缓存
        import sys
        modules_to_clear = [mod for mod in sys.modules.keys()
                            if mod.startswith('app.')]
        for mod in modules_to_clear:
            if mod in sys.modules:
                del sys.modules[mod]

        from app.config import settings
        print(f"settings.PAYPAL_SANDBOX: {settings.PAYPAL_SANDBOX}")
        print(f"settings.PAYPAL_CLIENT_ID: {settings.PAYPAL_CLIENT_ID}")
        if settings.PAYPAL_CLIENT_SECRET:
            print(f"settings.PAYPAL_CLIENT_SECRET: "
                  f"{settings.PAYPAL_CLIENT_SECRET[:20]}...")

        # 检查PayPal服务
        from app.services.paypal_service import paypal_service
        print(f"paypal_service.sandbox: {paypal_service.sandbox}")
        print(f"paypal_service.base_url: {paypal_service.base_url}")
        print(f"paypal_service.client_id: {paypal_service.client_id}")

    except Exception as e:
        print(f"❌ 导入配置失败: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    debug_env()
