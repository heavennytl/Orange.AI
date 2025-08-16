# 加载环境变量 - 确保在Settings类初始化之前加载
import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

# 自动加载.env文件
env_path = Path(__file__).parent.parent.parent / ".env"
load_dotenv(env_path)


class Settings:
    # 应用基础配置
    APP_NAME: str = "Orange.ai"
    VERSION: str = "1.0.0"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production")  # 生产环境默认

    # 服务器配置
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # 前端URL配置
    FRONTEND_URL: str = os.getenv(
        "FRONTEND_URL",
        "https://orangeai.me",
    )

    # PayPal回调URL配置
    PAYPAL_SUCCESS_URL: str = os.getenv(
        "PAYPAL_SUCCESS_URL",
        f"{os.getenv('FRONTEND_URL', 'https://orangeai.me')}"
        "/subscription/success",
    )
    PAYPAL_CANCEL_URL: str = os.getenv(
        "PAYPAL_CANCEL_URL",
        f"{os.getenv('FRONTEND_URL', 'https://orangeai.me')}"
        "/subscription/cancel",
    )

    # CORS配置
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8000",
        "http://47.250.188.111:3000",  # 服务器前端
        "http://47.250.188.111:8000",  # 服务器后端
        "http://frontend:3000",
        "https://orangeai.me",  # 🔥 新域名
        "https://www.orangeai.me",  # 🔥 新域名 www
    ]

    # 数据库配置
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql://orangeai:orangeai123@localhost:5432/orangeai",
    )

    # Redis配置
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # Celery配置
    CELERY_BROKER_URL: str = os.getenv(
        "CELERY_BROKER_URL", "redis://localhost:6379/0"
    )
    CELERY_RESULT_BACKEND: str = os.getenv(
        "CELERY_RESULT_BACKEND", "redis://localhost:6379/0"
    )

    # JWT配置
    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "your-secret-key-change-in-production",
    )
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8小时，避免频繁登出
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30  # 30天，长时间保持登录状态

    # MiniMax API配置
    MINIMAX_API_KEY: str = os.getenv("MINIMAX_API_KEY", "")
    MINIMAX_GROUP_ID: str = os.getenv("MINIMAX_GROUP_ID", "")
    MINIMAX_BASE_URL: str = "https://api.minimax.chat"

    # PayPal配置
    PAYPAL_CLIENT_ID: str = os.getenv("PAYPAL_CLIENT_ID", "")
    PAYPAL_CLIENT_SECRET: str = os.getenv("PAYPAL_CLIENT_SECRET", "")
    PAYPAL_SANDBOX: bool = (
        os.getenv("PAYPAL_SANDBOX", "true").lower() == "true"
    )
    PAYPAL_WEBHOOK_ID: str = os.getenv("PAYPAL_WEBHOOK_ID", "")
    PAYPAL_WEBHOOK_URL: str = os.getenv(
        "PAYPAL_WEBHOOK_URL",
        f"{os.getenv('BACKEND_URL', 'https://orangeai.me')}"
        "/api/v1/payments/webhook/paypal",
    )

    # 阿里云OSS配置
    ALIYUN_OSS_ACCESS_KEY_ID: str = os.getenv(
        "ALIYUN_OSS_ACCESS_KEY_ID",
        "",
    )
    ALIYUN_OSS_ACCESS_KEY_SECRET: str = os.getenv(
        "ALIYUN_OSS_ACCESS_KEY_SECRET",
        "",
    )
    ALIYUN_OSS_BUCKET: str = os.getenv(
        "ALIYUN_OSS_BUCKET",
        "orangeai1",
    )
    ALIYUN_OSS_ENDPOINT: str = os.getenv(
        "ALIYUN_OSS_ENDPOINT",
        "oss-ap-southeast-3.aliyuncs.com",
    )

    # 邮件配置
    SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.aliyun.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "465"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    FROM_EMAIL: str = os.getenv("FROM_EMAIL", "noreply@orangeai.me")

    # 文件上传配置
    MAX_FILE_SIZE: int = 20 * 1024 * 1024  # 20MB
    ALLOWED_IMAGE_EXTENSIONS: List[str] = ["jpg", "jpeg", "png"]

    # 业务配置
    VIDEO_GENERATION_CREDIT_COST: int = 10  # 默认经济配置(512P)
    FREE_TIER_LIFETIME_QUOTA: int = 60

    # 日志配置
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")
    LOG_DIR: str = os.getenv("LOG_DIR", "/var/www/OrangeAI/logs")
    LOG_FILE: str = os.getenv("LOG_FILE", "/var/www/OrangeAI/logs/app.log")
    LOG_MAX_SIZE: int = int(os.getenv("LOG_MAX_SIZE", "10485760"))
    LOG_BACKUP_COUNT: int = int(os.getenv("LOG_BACKUP_COUNT", "5"))

    # 安全配置
    ALLOWED_HOSTS: List[str] = os.getenv(
        "ALLOWED_HOSTS",
        "orangeai.me,www.orangeai.me,47.250.188.111,localhost,127.0.0.1"
    ).split(",")

    # 访问统计系统配置
    ANALYTICS_ADMIN_USERNAME: str = os.getenv(
        "ANALYTICS_ADMIN_USERNAME", "admin"
    )
    ANALYTICS_ADMIN_PASSWORD: str = os.getenv(
        "ANALYTICS_ADMIN_PASSWORD", "admin123"
    )
    ANALYTICS_SESSION_EXPIRE_HOURS: int = int(
        os.getenv("ANALYTICS_SESSION_EXPIRE_HOURS", "24")
    )
    ANALYTICS_DATA_RETENTION_DAYS: int = int(
        os.getenv("ANALYTICS_DATA_RETENTION_DAYS", "90")
    )

    # 页面访问统计配置
    PAGE_ANALYTICS_RETENTION_DAYS: int = int(
        os.getenv("PAGE_ANALYTICS_RETENTION_DAYS", "30")
    )


settings = Settings()
