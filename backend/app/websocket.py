"""
WebSocket服务模块

用于向前端推送视频任务状态的实时更新
"""

import json
import logging
import asyncio
from typing import Dict, Set, Optional
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime
from urllib.parse import parse_qs

from app.config import settings

logger = logging.getLogger(__name__)


def verify_websocket_token(token: str) -> Optional[int]:
    """验证WebSocket JWT token并返回用户ID

    Args:
        token: JWT token字符串

    Returns:
        用户ID，验证失败时返回None
    """
    try:
        if not token:
            logger.warning("WebSocket连接缺少token")
            return None

        # 🔥 使用jose库进行JWT验证
        try:
            from jose import jwt, JWTError

            # 解码JWT token
            payload = jwt.decode(
                token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
            )

            # 检查token类型
            if payload.get("type") != "access":
                logger.warning("WebSocket token类型无效")
                return None

            user_id = payload.get("sub")
            if not user_id:
                logger.warning("Token中缺少用户ID")
                return None

            return int(user_id)

        except ImportError:
            logger.error("jose库未安装，无法验证WebSocket token")
            return None
        except JWTError as jwt_error:
            logger.warning(f"WebSocket token JWT验证失败: {jwt_error}")
            return None
        except Exception as jwt_error:
            # 处理所有JWT相关错误
            logger.warning(f"WebSocket token验证失败: {jwt_error}")
            return None

    except (ValueError, TypeError) as e:
        logger.warning(f"解析用户ID失败: {e}")
        return None
    except Exception as e:
        logger.error(f"WebSocket token验证异常: {e}")
        return None


class ConnectionManager:
    """增强版WebSocket连接管理器"""

    def __init__(self):
        self.active_connections: Dict[int, Set[WebSocket]] = {}
        self.connection_timestamps: Dict[WebSocket, datetime] = {}
        self.heartbeat_interval = 30  # 30秒心跳间隔
        self.connection_timeout = 120  # 120秒连接超时（比前端90秒更长）

    async def connect(self, websocket: WebSocket, user_id: int):
        """建立WebSocket连接"""
        await websocket.accept()

        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()

        self.active_connections[user_id].add(websocket)
        self.connection_timestamps[websocket] = datetime.now()

        logger.info(
            f"用户 {user_id} WebSocket连接建立，"
            f"当前连接数: {len(self.active_connections[user_id])}"
        )

    def disconnect(self, websocket: WebSocket, user_id: int):
        """断开WebSocket连接"""
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)

            # 如果用户没有其他连接，移除用户
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

        # 清理连接时间戳
        self.connection_timestamps.pop(websocket, None)

        logger.info(f"用户 {user_id} WebSocket连接断开")

    def update_heartbeat(self, websocket: WebSocket):
        """更新连接心跳时间"""
        self.connection_timestamps[websocket] = datetime.now()

    async def cleanup_stale_connections(self):
        """清理过期连接"""
        current_time = datetime.now()
        stale_connections = []

        for websocket, last_heartbeat in self.connection_timestamps.items():
            time_diff = (current_time - last_heartbeat).seconds
            if time_diff > self.connection_timeout:
                stale_connections.append(websocket)

        for websocket in stale_connections:
            # 找到对应的用户ID并断开连接
            for user_id, connections in self.active_connections.items():
                if websocket in connections:
                    logger.warning(
                        f"清理过期WebSocket连接: 用户{user_id}"
                    )
                    self.disconnect(websocket, user_id)
                    try:
                        await websocket.close(
                            code=4002, reason="Connection timeout"
                        )
                    except Exception:
                        pass
                    break

    async def send_personal_message(self, message: dict, user_id: int):
        """发送个人消息"""
        if user_id not in self.active_connections:
            return

        # 准备消息
        message_str = json.dumps(
            {**message, "timestamp": datetime.now().isoformat()}
        )

        # 发送给用户的所有连接
        disconnected = set()
        for websocket in self.active_connections[user_id]:
            try:
                await websocket.send_text(message_str)
            except Exception as e:
                logger.error(f"发送WebSocket消息失败: {e}")
                disconnected.add(websocket)

        # 清理断开的连接
        for websocket in disconnected:
            self.disconnect(websocket, user_id)

    async def send_task_update(self, task_data: dict, user_id: int):
        """发送任务状态更新"""
        message = {"type": "task_update", "data": task_data}
        await self.send_personal_message(message, user_id)

    async def send_credits_update(self, credits_data: dict, user_id: int):
        """发送积分更新"""
        message = {"type": "credits_update", "data": credits_data}
        await self.send_personal_message(message, user_id)

    def get_user_connection_count(self, user_id: int) -> int:
        """获取用户连接数"""
        return len(self.active_connections.get(user_id, set()))

    def get_total_connections(self) -> int:
        """获取总连接数"""
        return sum(
            len(connections)
            for connections in self.active_connections.values()
        )


# 全局连接管理器实例
manager = ConnectionManager()


async def start_cleanup_task():
    """启动连接清理后台任务"""
    while True:
        try:
            await asyncio.sleep(150)  # 每150秒清理一次（比连接超时时间更长）
            await manager.cleanup_stale_connections()
        except Exception as e:
            logger.error(f"连接清理任务异常: {e}")


# 启动清理任务
asyncio.create_task(start_cleanup_task())


async def websocket_endpoint(websocket: WebSocket):
    """🔥 修复：WebSocket端点处理函数，添加JWT认证"""
    user_id = None

    try:
        # 🔥 从查询参数中获取token并验证
        query_params = parse_qs(str(websocket.url.query))
        token = query_params.get("token", [None])[0]

        if not token:
            logger.warning("WebSocket连接缺少token参数")
            await websocket.close(code=4001, reason="Missing token")
            return

        # 验证token并获取用户ID
        user_id = verify_websocket_token(token)
        if not user_id:
            logger.warning("WebSocket token验证失败")
            await websocket.close(code=4001, reason="Invalid token")
            return

        # 建立连接
        await manager.connect(websocket, user_id)
        logger.info(f"用户{user_id}的WebSocket连接已验证并建立")

        # 主循环：处理客户端消息
        while True:
            # 接收客户端消息（保持连接活跃）
            data = await websocket.receive_text()

            # 处理客户端发送的心跳或其他消息
            try:
                message = json.loads(data)
                if message.get("type") == "ping":
                    # 更新心跳时间
                    manager.update_heartbeat(websocket)

                    conn_count = manager.get_user_connection_count(user_id)
                    await websocket.send_text(
                        json.dumps(
                            {
                                "type": "pong",
                                "timestamp": datetime.now().isoformat(),
                                "user_id": user_id,  # 确认认证身份
                                "connection_count": conn_count,
                            }
                        )
                    )
                else:
                    # 任何消息都更新心跳时间
                    manager.update_heartbeat(websocket)
                    logger.debug(
                        f"收到用户{user_id}的WebSocket消息: {message}"
                    )

            except json.JSONDecodeError:
                logger.warning(f"用户{user_id}发送了无效JSON消息: {data}")

    except WebSocketDisconnect:
        if user_id:
            manager.disconnect(websocket, user_id)
            logger.info(f"用户{user_id}主动断开WebSocket连接")
    except Exception as e:
        logger.error(f"WebSocket连接异常: {e}")
        if user_id:
            manager.disconnect(websocket, user_id)
        try:
            await websocket.close(code=4000, reason="Internal error")
        except Exception:
            pass
