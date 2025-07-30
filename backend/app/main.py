from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import (
    auth,
    payments,
    subscriptions,
    users,
    videos,
    websocket,
    analytics
)
from app.config import settings
from app.database import create_tables
from app.utils.logger import get_logger
from app.middleware.security import setup_security_middleware
from app.middleware.analytics import setup_analytics_middleware

# 初始化日志
logger = get_logger(__name__)

app = FastAPI(
    title="Orange.ai API", description="AI视频生成平台API", version="1.0.0"
)


# 启动时创建数据库表
@app.on_event("startup")
def startup_event():
    logger.info("正在启动 Orange.ai API 服务...")
    create_tables()
    logger.info("Orange.ai API 服务启动完成")


# 安全中间件配置
setup_security_middleware(app)

# 访问统计中间件配置
setup_analytics_middleware(app)

# CORS中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API路由
app.include_router(auth.router, prefix="/api/v1/auth", tags=["认证"])
app.include_router(users.router, prefix="/api/v1/users", tags=["用户"])
app.include_router(
    subscriptions.router, prefix="/api/v1/subscriptions", tags=["订阅"]
)
app.include_router(videos.router, prefix="/api/v1/videos", tags=["视频"])
app.include_router(payments.router, prefix="/api/v1/payments", tags=["支付"])
app.include_router(websocket.router, prefix="/api/v1", tags=["WebSocket"])
app.include_router(analytics.router, prefix="/api/v1", tags=["访问统计"])


@app.get("/")
def root():
    return {"message": "Orange.ai API v1.0"}


@app.get("/health")
async def health_check():
    """系统健康检查端点 - 用于宝塔面板监控"""
    from datetime import datetime
    from app.database import SessionLocal
    from app.utils.cache import redis_client

    health_status = {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "services": {},
        "version": "1.0.0"
    }

    try:
        # 检查数据库连接
        try:
            from sqlalchemy import text
            db = SessionLocal()
            db.execute(text("SELECT 1"))
            db.close()
            health_status["services"]["database"] = "ok"
        except Exception as e:
            health_status["services"]["database"] = f"error: {str(e)}"
            health_status["status"] = "unhealthy"

        # 检查Redis连接
        try:
            if redis_client:
                redis_client.ping()
                health_status["services"]["redis"] = "ok"
            else:
                health_status["services"]["redis"] = (
                    "error: Redis client not initialized"
                )
        except Exception as e:
            health_status["services"]["redis"] = f"error: {str(e)}"
            health_status["status"] = "unhealthy"

        # 检查MiniMax API连接（可选，避免频繁调用）
        # 这里只检查配置是否存在
        from app.config import settings
        if settings.MINIMAX_API_KEY:
            health_status["services"]["minimax_config"] = "ok"
        else:
            health_status["services"]["minimax_config"] = "missing_config"

        return health_status

    except Exception as e:
        return {
            "status": "unhealthy",
            "timestamp": datetime.utcnow().isoformat(),
            "error": str(e)
        }
