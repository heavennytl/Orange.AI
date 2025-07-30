"""
访问统计系统管理员认证服务
独立的认证系统，与主应用认证分离
"""
import hashlib
import secrets
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from app.config import settings
from app.utils.cache import redis_client
from app.utils.logger import get_logger

logger = get_logger(__name__)


class AnalyticsAuthService:
    """访问统计系统管理员认证服务"""

    SESSION_PREFIX = "analytics_session:"

    @staticmethod
    def _hash_password(password: str) -> str:
        """对密码进行哈希处理"""
        return hashlib.sha256(password.encode()).hexdigest()

    @staticmethod
    def _generate_session_token() -> str:
        """生成会话令牌"""
        return secrets.token_urlsafe(32)

    @staticmethod
    async def authenticate(username: str, password: str) -> Optional[str]:
        """
        验证管理员凭据并创建会话

        Args:
            username: 用户名
            password: 密码

        Returns:
            会话令牌，如果认证失败返回None
        """
        try:
            # 验证用户名和密码
            if (username == settings.ANALYTICS_ADMIN_USERNAME and
                    password == settings.ANALYTICS_ADMIN_PASSWORD):

                # 生成会话令牌
                session_token = (
                    AnalyticsAuthService._generate_session_token()
                )

                # 存储会话信息到Redis
                now = datetime.now(timezone.utc)
                session_data = {
                    "username": username,
                    "login_time": now.isoformat(),
                    "last_activity": now.isoformat()
                }

                session_key = (
                    f"{AnalyticsAuthService.SESSION_PREFIX}{session_token}"
                )
                expire_seconds = (
                    settings.ANALYTICS_SESSION_EXPIRE_HOURS * 3600
                )

                if redis_client:
                    redis_client.setex(
                        session_key,
                        expire_seconds,
                        str(session_data)
                    )

                logger.info(f"管理员 {username} 登录成功")
                return session_token

            logger.warning(
                f"管理员登录失败: 用户名或密码错误 - {username}"
            )
            return None

        except Exception as e:
            logger.error(f"管理员认证失败: {e}")
            return None

    @staticmethod
    async def verify_session(session_token: str) -> Optional[Dict[str, Any]]:
        """
        验证会话令牌

        Args:
            session_token: 会话令牌

        Returns:
            会话信息，如果会话无效返回None
        """
        try:
            session_key = (
                f"{AnalyticsAuthService.SESSION_PREFIX}{session_token}"
            )

            if not redis_client:
                return None

            session_data = redis_client.get(session_key)

            if not session_data:
                return None

            # 解析会话数据
            import ast
            if isinstance(session_data, bytes):
                session_data = session_data.decode()
            session_info = ast.literal_eval(session_data)

            # 更新最后活动时间
            now = datetime.now(timezone.utc)
            session_info["last_activity"] = now.isoformat()

            # 延长会话过期时间
            expire_seconds = settings.ANALYTICS_SESSION_EXPIRE_HOURS * 3600
            redis_client.setex(
                session_key,
                expire_seconds,
                str(session_info)
            )

            return session_info

        except Exception as e:
            logger.error(f"验证会话失败: {e}")
            return None

    @staticmethod
    async def logout(session_token: str) -> bool:
        """
        注销会话

        Args:
            session_token: 会话令牌

        Returns:
            是否成功注销
        """
        try:
            session_key = (
                f"{AnalyticsAuthService.SESSION_PREFIX}{session_token}"
            )

            if not redis_client:
                return False

            result = redis_client.delete(session_key)

            if result:
                logger.info("管理员注销成功")
                return True
            else:
                logger.warning("注销失败: 会话不存在")
                return False

        except Exception as e:
            logger.error(f"注销失败: {e}")
            return False

    @staticmethod
    async def get_active_sessions() -> int:
        """获取当前活跃会话数量"""
        try:
            if not redis_client:
                return 0

            pattern = f"{AnalyticsAuthService.SESSION_PREFIX}*"
            keys = redis_client.keys(pattern)
            return len(keys)
        except Exception as e:
            logger.error(f"获取活跃会话数量失败: {e}")
            return 0

    @staticmethod
    async def cleanup_expired_sessions():
        """清理过期会话（Redis会自动处理，这里主要用于日志记录）"""
        try:
            active_count = await AnalyticsAuthService.get_active_sessions()
            logger.info(f"当前活跃管理员会话数: {active_count}")
        except Exception as e:
            logger.error(f"清理过期会话失败: {e}")


# 依赖注入函数，用于FastAPI路由
async def get_current_admin_user(
    session_token: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """
    获取当前管理员用户信息（用于FastAPI依赖注入）

    Args:
        session_token: 会话令牌

    Returns:
        管理员用户信息，如果未认证返回None
    """
    if not session_token:
        return None

    return await AnalyticsAuthService.verify_session(session_token)
