"""
访问统计中间件
自动记录用户访问数据，包括PV、UV、页面路径、IP地址等
"""
import json
import time
from datetime import datetime, timezone
from typing import Callable, Optional, List
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from app.utils.cache import redis_client
from app.utils.logger import get_logger

logger = get_logger(__name__)


class AnalyticsMiddleware(BaseHTTPMiddleware):
    """API访问统计中间件 - 专注于API调用统计"""

    def __init__(self, app, exclude_paths: Optional[List[str]] = None):
        super().__init__(app)
        # 排除不需要统计的路径
        self.exclude_paths = exclude_paths or [
            # 系统相关路径
            "/health",
            "/docs",
            "/redoc",
            "/openapi.json",
            "/favicon.ico",
            "/static/",
            # 排除所有非API路径（页面访问由前端统计）
            "/",
            "/home",
            "/workspace",
            "/profile",
            "/admin/",
            "/auth/",
            "/pricing",
            "/privacy",
            "/terms",
            # 常见的恶意扫描路径
            "/vendor/",
            "/wp-",
            "/.env",
            "/config/",
            "/.git/",
            "/admin.php",
            "/phpmyadmin/",
        ]

    async def dispatch(
        self, request: Request, call_next: Callable
    ) -> Response:
        """处理请求并记录访问统计"""
        start_time = time.time()

        # 获取请求信息
        path = request.url.path
        method = request.method
        user_agent = request.headers.get("user-agent", "")
        ip_address = self._get_client_ip(request)

        # 检查是否需要排除此路径
        if self._should_exclude_path(path):
            response = await call_next(request)
            return response

        # 处理请求
        response = await call_next(request)

        # 计算响应时间
        process_time = time.time() - start_time

        # 记录访问统计（异步执行，不影响响应速度）
        try:
            await self._record_analytics(
                path=path,
                method=method,
                ip_address=ip_address,
                user_agent=user_agent,
                status_code=response.status_code,
                process_time=process_time
            )
        except Exception as e:
            logger.error(f"记录访问统计失败: {e}")

        return response

    def _get_client_ip(self, request: Request) -> str:
        """获取客户端真实IP地址"""
        # 优先从代理头获取真实IP
        forwarded_for = request.headers.get("x-forwarded-for")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()

        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip

        # 回退到直接连接IP
        return request.client.host if request.client else "unknown"

    def _should_exclude_path(self, path: str) -> bool:
        """检查路径是否应该被排除"""
        # 基本排除路径检查
        for exclude_path in self.exclude_paths:
            if path.startswith(exclude_path):
                return True

        # 恶意扫描模式检测
        suspicious_patterns = [
            ".php",  # PHP文件扫描
            ".asp",  # ASP文件扫描
            ".jsp",  # JSP文件扫描
            "eval-stdin",  # 代码执行漏洞扫描
            "shell",  # Shell相关扫描
            "cmd",   # 命令执行扫描
            "sql",   # SQL注入扫描
            "xss",   # XSS扫描
            "..%2f",  # 目录遍历扫描
            "../",    # 目录遍历扫描
            "%00",    # 空字节注入
            "union+select",  # SQL注入
            "<script",  # XSS攻击
        ]

        path_lower = path.lower()
        for pattern in suspicious_patterns:
            if pattern in path_lower:
                logger.warning(f"检测到可疑访问路径: {path}")
                return True

        return False

    async def _record_analytics(
        self,
        path: str,
        method: str,
        ip_address: str,
        user_agent: str,
        status_code: int,
        process_time: float
    ):
        """记录API访问统计数据到Redis"""
        if not redis_client:
            logger.warning("Redis未连接，跳过API访问统计记录")
            return

        now = datetime.now(timezone.utc)
        today = now.strftime("%Y-%m-%d")
        hour = now.strftime("%Y-%m-%d:%H")

        # 构建Redis键名（使用api:前缀）
        calls_key = f"api:calls:{today}"
        errors_key = f"api:errors:{today}"
        paths_key = f"api:paths:{today}"
        hourly_key = f"api:hourly:{hour}"

        # 使用Redis管道提高性能
        pipe = redis_client.pipeline()

        # 记录API调用总数
        pipe.incr(calls_key)
        pipe.expire(calls_key, 90 * 24 * 3600)  # 90天过期

        # 记录API错误数（4xx, 5xx）
        if status_code >= 400:
            pipe.incr(errors_key)
            pipe.expire(errors_key, 90 * 24 * 3600)

        # 记录各API路径调用量
        pipe.hincrby(paths_key, path, 1)
        pipe.expire(paths_key, 90 * 24 * 3600)

        # 记录小时API调用量
        pipe.incr(hourly_key)
        pipe.expire(hourly_key, 90 * 24 * 3600)

        # 记录API性能数据（只保留最近的记录）
        performance_data = {
            "timestamp": now.isoformat(),
            "path": path,
            "method": method,
            "status_code": status_code,
            "response_time": round(process_time * 1000, 2),  # 转换为毫秒
            "ip": ip_address
        }

        # 存储最近的API调用记录（保留最近500条，7天过期）
        recent_key = f"api:recent:{today}"
        pipe.lpush(recent_key, json.dumps(performance_data))
        pipe.ltrim(recent_key, 0, 499)  # 只保留最近500条
        pipe.expire(recent_key, 7 * 24 * 3600)  # 7天过期

        # 执行所有Redis操作
        pipe.execute()

        logger.debug(
            f"记录API统计: {method} {path} - {status_code} - {process_time:.3f}s"
        )


def setup_analytics_middleware(app):
    """设置访问统计中间件"""
    app.add_middleware(AnalyticsMiddleware)
    logger.info("访问统计中间件已启用")
