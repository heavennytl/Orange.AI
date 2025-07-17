"""
缓存工具模块
提供Redis缓存功能，包括装饰器和缓存管理
"""

import pickle
import hashlib
from typing import Any, Optional, Callable
from functools import wraps
import redis
from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)

# Redis连接池
try:
    redis_client = redis.from_url(
        settings.REDIS_URL,
        decode_responses=False,  # 使用二进制模式支持pickle
        max_connections=20,
        socket_connect_timeout=5,
        socket_timeout=5,
        retry_on_timeout=True
    )
    # 测试连接
    if redis_client:
        redis_client.ping()
    logger.info("Redis连接成功")
except Exception as e:
    logger.error(f"Redis连接失败: {e}")
    redis_client = None


class CacheManager:
    """缓存管理器"""

    def __init__(self):
        self.client = redis_client
        self.default_ttl = 3600  # 默认1小时过期

    def _generate_key(self, prefix: str, *args, **kwargs) -> str:
        """生成缓存键"""
        key_data = f"{prefix}:{args}:{sorted(kwargs.items())}"
        return f"cache:{hashlib.md5(key_data.encode()).hexdigest()}"

    def get(self, key: str) -> Optional[Any]:
        """获取缓存值"""
        if not self.client:
            return None

        try:
            data = self.client.get(key)
            if data is None:
                return None
            return pickle.loads(data)
        except Exception as e:
            logger.error(f"缓存获取失败: {e}")
            return None

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> bool:
        """设置缓存值"""
        if not self.client:
            return False

        try:
            ttl = ttl or self.default_ttl
            data = pickle.dumps(value)
            return self.client.setex(key, ttl, data)
        except Exception as e:
            logger.error(f"缓存设置失败: {e}")
            return False

    def delete(self, key: str) -> bool:
        """删除缓存"""
        if not self.client:
            return False

        try:
            return bool(self.client.delete(key))
        except Exception as e:
            logger.error(f"缓存删除失败: {e}")
            return False

    def clear_pattern(self, pattern: str) -> int:
        """清除匹配模式的缓存"""
        if not self.client:
            return 0

        try:
            # 显式类型转换避免类型检查问题
            keys = list(self.client.keys(pattern))
            deleted_count = 0
            for key in keys:
                if self.client.delete(key):
                    deleted_count += 1
            return deleted_count
        except Exception as e:
            logger.error(f"批量缓存删除失败: {e}")
            return 0

    def exists(self, key: str) -> bool:
        """检查缓存是否存在"""
        if not self.client:
            return False

        try:
            return bool(self.client.exists(key))
        except Exception as e:
            logger.error(f"缓存检查失败: {e}")
            return False

    def ttl(self, key: str) -> int:
        """获取缓存剩余时间"""
        if not self.client:
            return -1

        try:
            return self.client.ttl(key)
        except Exception as e:
            logger.error(f"TTL获取失败: {e}")
            return -1


# 全局缓存管理器实例
cache_manager = CacheManager()


def cache_result(
    ttl: int = 3600,
    key_prefix: Optional[str] = None,
    skip_cache: bool = False
):
    """
    缓存装饰器

    Args:
        ttl: 缓存过期时间（秒）
        key_prefix: 缓存键前缀
        skip_cache: 是否跳过缓存
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def async_wrapper(*args, **kwargs):
            if skip_cache or not cache_manager.client:
                return await func(*args, **kwargs)

            # 生成缓存键
            prefix = key_prefix or f"{func.__module__}.{func.__name__}"
            cache_key = cache_manager._generate_key(prefix, *args, **kwargs)

            # 尝试从缓存获取
            cached_result = cache_manager.get(cache_key)
            if cached_result is not None:
                logger.debug(f"缓存命中: {cache_key}")
                return cached_result

            # 执行函数并缓存结果
            result = await func(*args, **kwargs)
            cache_manager.set(cache_key, result, ttl)
            logger.debug(f"缓存设置: {cache_key}")

            return result

        @wraps(func)
        def sync_wrapper(*args, **kwargs):
            if skip_cache or not cache_manager.client:
                return func(*args, **kwargs)

            # 生成缓存键
            prefix = key_prefix or f"{func.__module__}.{func.__name__}"
            cache_key = cache_manager._generate_key(prefix, *args, **kwargs)

            # 尝试从缓存获取
            cached_result = cache_manager.get(cache_key)
            if cached_result is not None:
                logger.debug(f"缓存命中: {cache_key}")
                return cached_result

            # 执行函数并缓存结果
            result = func(*args, **kwargs)
            cache_manager.set(cache_key, result, ttl)
            logger.debug(f"缓存设置: {cache_key}")

            return result

        # 根据函数类型返回对应的包装器
        import asyncio
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        else:
            return sync_wrapper

    return decorator


def invalidate_cache(pattern: str) -> int:
    """
    清除缓存

    Args:
        pattern: 缓存键模式

    Returns:
        删除的缓存数量
    """
    return cache_manager.clear_pattern(pattern)


def get_cache_stats() -> dict:
    """获取缓存统计信息"""
    if not cache_manager.client:
        return {"status": "disconnected"}

    try:
        info = cache_manager.client.info()
        return {
            "status": "connected",
            "used_memory": info.get("used_memory_human"),
            "connected_clients": info.get("connected_clients"),
            "total_commands_processed": info.get(
                "total_commands_processed"
            ),
            "keyspace_hits": info.get("keyspace_hits"),
            "keyspace_misses": info.get("keyspace_misses"),
            "hit_rate": (
                info.get("keyspace_hits", 0) /
                max(
                    info.get("keyspace_hits", 0) +
                    info.get("keyspace_misses", 0), 1
                )
            ) * 100
        }
    except Exception as e:
        logger.error(f"获取缓存统计失败: {e}")
        return {"status": "error", "error": str(e)}


# 常用缓存键模式
class CacheKeys:
    """缓存键常量"""
    USER_INFO = "user_info"
    USER_SUBSCRIPTION = "user_subscription"
    VIDEO_TASK = "video_task"
    SYSTEM_CONFIG = "system_config"
    API_RESPONSE = "api_response"


# 缓存预热函数
async def warm_up_cache():
    """缓存预热"""
    if not cache_manager.client:
        logger.warning("Redis未连接，跳过缓存预热")
        return

    logger.info("开始缓存预热...")

    try:
        # 这里可以添加需要预热的数据
        # 例如：系统配置、常用数据等

        # 示例：预热系统配置
        system_config = {
            "app_name": settings.APP_NAME,
            "version": settings.VERSION,
            "maintenance_mode": False
        }
        cache_manager.set("system:config", system_config, 86400)  # 24小时

        logger.info("缓存预热完成")
    except Exception as e:
        logger.error(f"缓存预热失败: {e}")


# 导出主要功能
__all__ = [
    "cache_manager",
    "cache_result",
    "invalidate_cache",
    "get_cache_stats",
    "warm_up_cache",
    "CacheKeys"
]
