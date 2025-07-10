"""
WebSocket API路由
"""

from fastapi import APIRouter, WebSocket
from app.websocket import manager
import logging
from jose import jwt, JWTError
from app.config import settings
from urllib.parse import parse_qs

logger = logging.getLogger(__name__)

router = APIRouter()


async def verify_websocket_auth(websocket: WebSocket) -> int:
    """🔥 验证WebSocket认证 - 支持cookie和token两种方式"""
    try:
        # 🔥 优先从cookie中获取access token进行验证
        cookies = websocket.cookies
        access_token = cookies.get("access_token")

        if access_token:
            # 使用cookie中的token验证
            try:
                payload = jwt.decode(
                    access_token,
                    settings.SECRET_KEY,
                    algorithms=[settings.ALGORITHM],
                )
                if payload.get("type") == "access":
                    user_id = payload.get("sub")
                    if user_id:
                        logger.info(
                            f"WebSocket通过cookie认证成功，用户ID: {user_id}"
                        )
                        return int(user_id)
            except JWTError as e:
                logger.warning(f"WebSocket cookie token验证失败: {e}")

        # 🔥 如果cookie验证失败，检查查询参数中的临时标识符
        query_params = parse_qs(str(websocket.url.query))
        token = query_params.get("token", [None])[0]

        if token and token.startswith("user_"):
            # 这是前端发送的临时标识符，再次检查cookie
            if access_token:
                # 有cookie但验证失败，可能是过期了
                logger.warning("WebSocket临时标识符存在但cookie token无效")
                raise Exception("Token expired")
            else:
                logger.warning("WebSocket临时标识符存在但缺少cookie")
                raise Exception("Missing authentication cookie")

        # 🔥 兼容旧的JWT token方式（如果还在使用）
        if token and not token.startswith("user_"):
            try:
                payload = jwt.decode(
                    token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
                )
                if payload.get("type") == "access":
                    user_id = payload.get("sub")
                    if user_id:
                        logger.info(
                            f"WebSocket通过查询参数token认证成功，用户ID: {user_id}"
                        )
                        return int(user_id)
            except JWTError as e:
                logger.warning(f"WebSocket查询参数token验证失败: {e}")

        raise Exception("Authentication failed")

    except Exception as e:
        logger.warning(f"WebSocket认证失败: {e}")
        raise Exception("Invalid authentication")


@router.websocket("/ws")
async def websocket_connect(websocket: WebSocket):
    """
    🔥 WebSocket连接端点 - 支持cookie和token认证

    认证方式：
    1. 优先使用httpOnly cookie中的access_token
    2. 兼容查询参数中的JWT token（向后兼容）
    3. 支持前端临时标识符（配合cookie认证）
    """
    user_id = None

    try:
        # 🔥 验证用户身份
        user_id = await verify_websocket_auth(websocket)

        # 建立WebSocket连接
        await websocket.accept()
        await manager.connect(websocket, user_id)
        logger.info(f"用户{user_id}的WebSocket连接已建立")

        # 主循环：处理客户端消息
        while True:
            # 接收客户端消息（保持连接活跃）
            data = await websocket.receive_text()

            # 处理客户端发送的心跳或其他消息
            try:
                import json
                from datetime import datetime

                message = json.loads(data)
                if message.get("type") == "ping":
                    await websocket.send_text(
                        json.dumps(
                            {
                                "type": "pong",
                                "timestamp": datetime.now().isoformat(),
                                "user_id": user_id,  # 确认认证身份
                            }
                        )
                    )
                else:
                    logger.debug(
                        f"收到用户{user_id}的WebSocket消息: {message}"
                    )

            except json.JSONDecodeError:
                logger.warning(f"用户{user_id}发送了无效JSON消息: {data}")

    except Exception as e:
        logger.error(f"WebSocket连接失败: {e}")

        # 🔥 根据错误类型设置不同的关闭代码
        if "authentication" in str(e).lower() or "token" in str(e).lower():
            close_code = 4001  # 认证失败
            close_reason = "Authentication failed"
        else:
            close_code = 4000  # 其他错误
            close_reason = "Connection error"

        try:
            await websocket.close(code=close_code, reason=close_reason)
        except Exception:
            pass

    finally:
        # 清理连接
        if user_id:
            manager.disconnect(websocket, user_id)
            logger.info(f"用户{user_id}的WebSocket连接已断开")


@router.get("/ws/stats")
async def get_websocket_stats():
    """
    获取WebSocket连接统计信息
    """
    return {
        "total_connections": manager.get_total_connections(),
        "user_connections": len(manager.active_connections),
    }
