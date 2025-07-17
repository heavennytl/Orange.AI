"""
安全中间件模块
提供各种安全功能，包括速率限制、安全头、请求验证等
"""

import time
from typing import Dict, Optional
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
import redis

from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)

# Redis连接
try:
    redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
except Exception as e:
    logger.error(f"Redis连接失败: {e}")
    redis_client = None


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """安全头中间件"""

    def __init__(self, app):
        super().__init__(app)
        self.security_headers = {
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "X-XSS-Protection": "1; mode=block",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
        }

        # 生产环境添加HSTS
        if not settings.DEBUG:
            self.security_headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains; preload"
            )

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)

        # 添加安全头
        for header, value in self.security_headers.items():
            response.headers[header] = value

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """速率限制中间件"""

    def __init__(self, app):
        super().__init__(app)
        self.rate_limits = {
            # 认证相关 - 防止暴力破解但允许正常使用
            "/api/v1/auth/login": {"requests": 20, "window": 300},
            "/api/v1/auth/register": {"requests": 10, "window": 300},

            # 核心业务 - 视频生成限制
            "/api/v1/videos/generate": {"requests": 50, "window": 3600},

            # 支付相关 - 适度限制
            "/api/v1/payments/": {"requests": 30, "window": 300},

            # 用户信息相关 - 较宽松
            "/api/v1/users/": {"requests": 200, "window": 300},

            # 默认API限制 - 大幅提升
            "default": {"requests": 1000, "window": 3600},
        }

    def get_client_ip(self, request: Request) -> str:
        """获取客户端IP地址"""
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()
        return getattr(request.client, 'host', '127.0.0.1')

    def get_rate_limit_key(self, ip: str, path: str) -> str:
        """生成速率限制键"""
        return f"rate_limit:{ip}:{path}"

    async def check_rate_limit(
        self, request: Request
    ) -> Optional[JSONResponse]:
        """检查速率限制"""
        if not redis_client:
            return None

        client_ip = self.get_client_ip(request)
        path = request.url.path

        # 获取对应的速率限制配置
        rate_config = self.rate_limits.get(
            path, self.rate_limits["default"]
        )

        key = self.get_rate_limit_key(client_ip, path)
        current_time = int(time.time())
        window_start = current_time - rate_config["window"]

        try:
            # 清理过期的请求记录
            redis_client.zremrangebyscore(key, 0, window_start)

            # 获取当前窗口内的请求数
            current_requests = redis_client.zcard(key)

            if current_requests >= rate_config["requests"]:
                logger.warning(
                    f"速率限制触发: IP {client_ip}, 路径 {path}"
                )
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": "Too Many Requests",
                        "message": "请求过于频繁，请稍后再试",
                        "retry_after": rate_config["window"]
                    }
                )

            # 记录当前请求
            redis_client.zadd(key, {str(current_time): current_time})
            redis_client.expire(key, rate_config["window"])

        except Exception as e:
            logger.error(f"速率限制检查失败: {e}")

        return None

    async def dispatch(self, request: Request, call_next):
        # 检查速率限制
        rate_limit_response = await self.check_rate_limit(request)
        if rate_limit_response:
            return rate_limit_response

        response = await call_next(request)
        return response


class RequestValidationMiddleware(BaseHTTPMiddleware):
    """请求验证中间件"""

    def __init__(self, app):
        super().__init__(app)
        self.max_request_size = 25 * 1024 * 1024  # 25MB
        self.blocked_user_agents = [
            "sqlmap",
            "nikto",
            "nmap",
            "masscan",
            "nessus",
        ]
        self.suspicious_patterns = [
            "union select",
            "drop table",
            "insert into",
            "delete from",
            "<script",
            "javascript:",
            "vbscript:",
            "onload=",
            "onerror=",
        ]

    def is_suspicious_request(self, request: Request) -> bool:
        """检查是否为可疑请求"""
        # 检查User-Agent
        user_agent = request.headers.get("user-agent", "").lower()
        for blocked_agent in self.blocked_user_agents:
            if blocked_agent in user_agent:
                return True

        # 检查URL中的可疑模式
        url_path = str(request.url).lower()
        for pattern in self.suspicious_patterns:
            if pattern in url_path:
                return True

        return False

    async def dispatch(self, request: Request, call_next):
        # 检查请求大小
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > self.max_request_size:
            logger.warning(f"请求过大: {content_length} bytes")
            return JSONResponse(
                status_code=413,
                content={"error": "Request Entity Too Large"}
            )

        # 检查可疑请求
        if self.is_suspicious_request(request):
            client_ip = getattr(request.client, 'host', '127.0.0.1')
            logger.warning(
                f"检测到可疑请求: IP {client_ip}, URL {request.url}"
            )
            return JSONResponse(
                status_code=403,
                content={"error": "Forbidden"}
            )

        response = await call_next(request)
        return response


class AuditLogMiddleware(BaseHTTPMiddleware):
    """审计日志中间件"""

    def __init__(self, app):
        super().__init__(app)
        self.sensitive_paths = [
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/payments/",
            "/api/v1/users/",
        ]

    def should_log_request(self, request: Request) -> bool:
        """判断是否需要记录请求"""
        path = request.url.path
        return any(
            sensitive_path in path for sensitive_path in self.sensitive_paths
        )

    def get_client_info(self, request: Request) -> Dict:
        """获取客户端信息"""
        return {
            "ip": getattr(request.client, 'host', '127.0.0.1'),
            "user_agent": request.headers.get("user-agent", ""),
            "referer": request.headers.get("referer", ""),
            "x_forwarded_for": request.headers.get("x-forwarded-for", ""),
        }

    async def dispatch(self, request: Request, call_next):
        start_time = time.time()

        # 记录请求开始
        if self.should_log_request(request):
            client_info = self.get_client_info(request)
            logger.info(
                f"API请求开始: {request.method} {request.url.path} - "
                f"{client_info}"
            )

        response = await call_next(request)

        # 记录请求结束
        if self.should_log_request(request):
            duration = time.time() - start_time
            logger.info(
                f"API请求完成: {request.method} {request.url.path} - "
                f"状态码: {response.status_code}, 耗时: {duration:.3f}s"
            )

        return response


def setup_security_middleware(app):
    """设置所有安全中间件"""
    app.add_middleware(AuditLogMiddleware)
    app.add_middleware(RequestValidationMiddleware)
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)

    logger.info("安全中间件已配置完成")
