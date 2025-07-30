"""
页面访问统计中间件
专门统计真实的页面访问，排除API调用和恶意扫描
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


class PageAnalyticsMiddleware(BaseHTTPMiddleware):
    """页面访问统计中间件 - 只统计真实页面访问"""

    def __init__(self, app, page_paths: Optional[List[str]] = None):
        super().__init__(app)
        # 定义需要统计的页面路径（白名单模式）
        self.page_paths = page_paths or [
            "/",           # 首页
            "/home",       # 首页
            "/pricing",    # 定价页面
            "/about",      # 关于页面
            "/contact",    # 联系页面
            "/features",   # 功能介绍
            "/dashboard",  # 用户仪表板
            "/profile",    # 用户资料
            "/settings",   # 设置页面
            "/help",       # 帮助页面
            "/terms",      # 服务条款
            "/privacy",    # 隐私政策
        ]

    async def dispatch(
        self, request: Request, call_next: Callable
    ) -> Response:
        """处理请求并记录页面访问统计"""
        start_time = time.time()

        # 获取请求信息
        path = request.url.path
        method = request.method
        user_agent = request.headers.get("user-agent", "")
        ip_address = self._get_client_ip(request)

        # 检查是否为页面访问
        if not self._is_page_visit(path, method):
            response = await call_next(request)
            return response

        # 处理请求
        response = await call_next(request)

        # 只统计成功的页面访问
        if response.status_code < 400:
            # 计算响应时间
            process_time = time.time() - start_time

            # 记录页面访问统计
            try:
                await self._record_page_analytics(
                    path=path,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    process_time=process_time
                )
            except Exception as e:
                logger.error(f"记录页面访问统计失败: {e}")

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

    def _is_page_visit(self, path: str, method: str) -> bool:
        """判断是否为真实的页面访问"""
        # 只统计GET请求
        if method != "GET":
            return False

        # 检查是否为定义的页面路径
        for page_path in self.page_paths:
            if path == page_path or path.startswith(f"{page_path}/"):
                return True

        return False

    def _extract_browser_info(self, user_agent: str) -> dict:
        """从User-Agent中提取浏览器和操作系统信息"""
        if not user_agent:
            return {"browser": "unknown", "os": "unknown"}

        try:
            # 提取浏览器类型
            if "Chrome" in user_agent and "Edg" not in user_agent:
                browser = "Chrome"
            elif "Firefox" in user_agent:
                browser = "Firefox"
            elif "Safari" in user_agent and "Chrome" not in user_agent:
                browser = "Safari"
            elif "Edg" in user_agent:
                browser = "Edge"
            else:
                browser = "Other"

            # 提取操作系统
            if "Windows" in user_agent:
                os_type = "Windows"
            elif "Macintosh" in user_agent or "Mac OS" in user_agent:
                os_type = "macOS"
            elif "Linux" in user_agent and "Android" not in user_agent:
                os_type = "Linux"
            elif "Android" in user_agent:
                os_type = "Android"
            elif "iPhone" in user_agent or "iPad" in user_agent:
                os_type = "iOS"
            else:
                os_type = "Other"

            return {"browser": browser, "os": os_type}
        except Exception:
            return {"browser": "unknown", "os": "unknown"}

    async def _record_page_analytics(
        self,
        path: str,
        ip_address: str,
        user_agent: str,
        process_time: float
    ):
        """记录页面访问统计数据到Redis"""
        if not redis_client:
            logger.warning("Redis未连接，跳过页面访问统计记录")
            return

        now = datetime.now(timezone.utc)
        today = now.strftime("%Y-%m-%d")
        hour = now.strftime("%Y-%m-%d:%H")

        # 构建Redis键名
        page_pv_key = f"page_analytics:pv:{today}"
        page_path_key = f"page_analytics:pages:{today}"
        page_hour_key = f"page_analytics:hourly:{hour}"
        page_ip_set_key = f"page_analytics:ips:{today}"

        # 使用Redis管道提高性能
        pipe = redis_client.pipeline()

        # 记录页面PV（页面访问量）
        pipe.incr(page_pv_key)
        pipe.expire(page_pv_key, 90 * 24 * 3600)  # 90天过期

        # 记录页面UV（独立访客）- 使用IP地址去重
        pipe.sadd(page_ip_set_key, ip_address)
        pipe.expire(page_ip_set_key, 90 * 24 * 3600)

        # 记录页面访问次数
        pipe.hincrby(page_path_key, path, 1)
        pipe.expire(page_path_key, 90 * 24 * 3600)

        # 记录小时访问量
        pipe.incr(page_hour_key)
        pipe.expire(page_hour_key, 90 * 24 * 3600)

        # 提取浏览器信息
        browser_info = self._extract_browser_info(user_agent)

        # 记录简化的访问信息（只保留必要数据）
        page_visit_data = {
            "timestamp": now.isoformat(),
            "path": path,
            "browser": browser_info["browser"],
            "os": browser_info["os"],
            "load_time": round(process_time * 1000, 2)  # 转换为毫秒
        }

        # 存储最近的页面访问记录（保留最近200条，1天过期）
        recent_page_key = f"page_analytics:recent:{today}"
        pipe.lpush(recent_page_key, json.dumps(page_visit_data))
        pipe.ltrim(recent_page_key, 0, 199)  # 只保留最近200条
        pipe.expire(recent_page_key, 24 * 3600)  # 1天过期

        # 执行所有Redis操作
        pipe.execute()

        logger.debug(f"记录页面访问统计: {path}")


def setup_page_analytics_middleware(app):
    """设置页面访问统计中间件"""
    app.add_middleware(PageAnalyticsMiddleware)
    logger.info("页面访问统计中间件已启用")
