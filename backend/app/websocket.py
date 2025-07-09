"""
WebSocket服务模块

用于向前端推送视频任务状态的实时更新
"""

import json
import logging
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime

logger = logging.getLogger(__name__)


class ConnectionManager:
    """WebSocket连接管理器"""

    def __init__(self):
        self.active_connections: Dict[int, Set[WebSocket]] = (
            {}
        )  # user_id -> websockets

    async def connect(self, websocket: WebSocket, user_id: int):
        """建立WebSocket连接"""
        await websocket.accept()

        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()

        self.active_connections[user_id].add(websocket)
        logger.info(f"用户 {user_id} WebSocket连接建立")

    def disconnect(self, websocket: WebSocket, user_id: int):
        """断开WebSocket连接"""
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)

            # 如果用户没有其他连接，移除用户
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

        logger.info(f"用户 {user_id} WebSocket连接断开")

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


async def websocket_endpoint(websocket: WebSocket, user_id: int):
    """WebSocket端点处理函数"""
    await manager.connect(websocket, user_id)

    try:
        while True:
            # 接收客户端消息（保持连接活跃）
            data = await websocket.receive_text()

            # 可以处理客户端发送的心跳或其他消息
            try:
                message = json.loads(data)
                if message.get("type") == "ping":
                    await websocket.send_text(
                        json.dumps(
                            {
                                "type": "pong",
                                "timestamp": datetime.now().isoformat(),
                            }
                        )
                    )
            except json.JSONDecodeError:
                logger.warning(f"收到无效JSON消息: {data}")

    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
    except Exception as e:
        logger.error(f"WebSocket连接异常: {e}")
        manager.disconnect(websocket, user_id)
