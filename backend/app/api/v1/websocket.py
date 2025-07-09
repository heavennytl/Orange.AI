"""
WebSocket API路由
"""

from fastapi import APIRouter, WebSocket, Query
from app.websocket import websocket_endpoint, manager
import logging
from jose import jwt, JWTError
from app.config import settings

logger = logging.getLogger(__name__)

router = APIRouter()


async def verify_websocket_token(token: str) -> int:
    """验证WebSocket token并返回用户ID"""
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        user_id = payload.get("sub")
        if user_id is None:
            raise JWTError
        return int(user_id)
    except (JWTError, ValueError):
        raise Exception("Invalid token")


@router.websocket("/ws")
async def websocket_connect(
    websocket: WebSocket,
    token: str = Query(..., description="JWT access token"),
):
    """
    WebSocket连接端点

    - **token**: JWT访问令牌
    """
    try:
        # 验证用户身份
        user_id = await verify_websocket_token(token)

        # 建立WebSocket连接
        await websocket_endpoint(websocket, user_id)

    except Exception as e:
        logger.error(f"WebSocket连接失败: {e}")
        await websocket.close(code=4001, reason="Unauthorized")


@router.get("/ws/stats")
async def get_websocket_stats():
    """
    获取WebSocket连接统计信息
    """
    return {
        "total_connections": manager.get_total_connections(),
        "user_connections": len(manager.active_connections),
    }
