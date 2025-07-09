from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import auth, payments, subscriptions, users, videos, websocket
from app.config import settings
from app.database import create_tables

app = FastAPI(
    title="Orange.ai API", description="AI视频生成平台API", version="1.0.0"
)


# 启动时创建数据库表
@app.on_event("startup")
def startup_event():
    create_tables()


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


@app.get("/")
def root():
    return {"message": "Orange.ai API v1.0"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
