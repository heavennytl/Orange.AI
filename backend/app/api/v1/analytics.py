"""
访问统计API接口
提供访问统计数据的查询接口
"""
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Cookie, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.services.analytics_service import AnalyticsService
from app.services.page_analytics_service import PageAnalyticsService
from app.services.analytics_auth_service import AnalyticsAuthService
from app.utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter()


# 请求和响应模型
class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    success: bool
    message: str
    session_token: Optional[str] = None


class StatsResponse(BaseModel):
    success: bool
    data: Dict[str, Any]
    message: str = "获取成功"


class PageViewRequest(BaseModel):
    path: str
    referrer: Optional[str] = None
    user_agent: Optional[str] = None
    timestamp: Optional[str] = None
    user_id: Optional[str] = None
    session_id: Optional[str] = None


# 依赖函数：验证管理员权限
async def verify_admin_auth(analytics_session: Optional[str] = Cookie(None)):
    """验证管理员认证状态"""
    if not analytics_session:
        raise HTTPException(status_code=401, detail="未登录")

    user_info = await AnalyticsAuthService.verify_session(analytics_session)
    if not user_info:
        raise HTTPException(status_code=401, detail="会话已过期，请重新登录")

    return user_info


@router.post("/analytics/login", response_model=LoginResponse)
async def admin_login(request: LoginRequest):
    """管理员登录"""
    try:
        session_token = await AnalyticsAuthService.authenticate(
            request.username,
            request.password
        )

        if session_token:
            response = JSONResponse(
                content={
                    "success": True,
                    "message": "登录成功",
                    "session_token": session_token
                }
            )
            # 设置HttpOnly Cookie
            from app.config import settings
            response.set_cookie(
                key="analytics_session",
                value=session_token,
                httponly=True,
                secure=settings.ENVIRONMENT == "production",  # 仅在生产环境使用HTTPS
                samesite="lax",
                max_age=24 * 3600  # 24小时
            )
            return response
        else:
            raise HTTPException(status_code=401, detail="用户名或密码错误")

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"管理员登录失败: {e}")
        raise HTTPException(status_code=500, detail="登录失败")


@router.post("/analytics/logout")
async def admin_logout(
    analytics_session: Optional[str] = Cookie(None),
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """管理员注销"""
    try:
        if analytics_session:
            await AnalyticsAuthService.logout(analytics_session)

        response = JSONResponse(
            content={"success": True, "message": "注销成功"}
        )
        response.delete_cookie("analytics_session")
        return response

    except Exception as e:
        logger.error(f"管理员注销失败: {e}")
        raise HTTPException(status_code=500, detail="注销失败")


@router.get("/analytics/overview", response_model=StatsResponse)
async def get_overview(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取统计概览数据"""
    try:
        data = await AnalyticsService.get_overview_stats()
        return StatsResponse(success=True, data=data)
    except Exception as e:
        logger.error(f"获取概览数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/daily", response_model=StatsResponse)
async def get_daily_stats(
    date: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取指定日期的统计数据"""
    try:
        # 验证日期格式
        if date:
            try:
                datetime.strptime(date, "%Y-%m-%d")
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail="日期格式错误，请使用YYYY-MM-DD格式"
                )

        data = await AnalyticsService.get_daily_stats(date)
        return StatsResponse(success=True, data=data)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取日统计数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/hourly", response_model=StatsResponse)
async def get_hourly_stats(
    date: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取指定日期的小时访问分布"""
    try:
        # 验证日期格式
        if date:
            try:
                datetime.strptime(date, "%Y-%m-%d")
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail="日期格式错误，请使用YYYY-MM-DD格式"
                )

        data = await AnalyticsService.get_hourly_stats(date)
        return StatsResponse(success=True, data=data)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取小时统计数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/weekly", response_model=StatsResponse)
async def get_weekly_stats(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取最近7天的统计数据"""
    try:
        data = await AnalyticsService.get_weekly_stats()
        return StatsResponse(success=True, data=data)
    except Exception as e:
        logger.error(f"获取周统计数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/recent", response_model=StatsResponse)
async def get_recent_visits(
    limit: int = 50,
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取最近的访问记录"""
    try:
        if limit < 1 or limit > 200:
            raise HTTPException(status_code=400, detail="limit参数必须在1-200之间")

        data = await AnalyticsService.get_recent_visits(limit)
        return StatsResponse(success=True, data={"visits": data})
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取最近访问记录失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/status")
async def get_analytics_status(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取统计系统状态"""
    try:
        from app.utils.cache import redis_client

        # 检查Redis连接
        redis_status = "ok"
        try:
            if redis_client:
                redis_client.ping()
            else:
                redis_status = "disconnected"
        except Exception:
            redis_status = "error"

        # 获取活跃会话数
        active_sessions = await AnalyticsAuthService.get_active_sessions()

        status_data = {
            "system_status": "running",
            "redis_status": redis_status,
            "active_admin_sessions": active_sessions,
            "current_user": current_user["username"],
            "last_activity": current_user["last_activity"],
            "server_time": datetime.now(timezone.utc).isoformat()
        }

        return StatsResponse(success=True, data=status_data)
    except Exception as e:
        logger.error(f"获取系统状态失败: {e}")
        raise HTTPException(status_code=500, detail="获取状态失败")


@router.post("/analytics/cleanup")
async def cleanup_old_data(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """手动清理过期数据"""
    try:
        await AnalyticsService.cleanup_old_data()
        await PageAnalyticsService.cleanup_old_page_data()
        return {"success": True, "message": "数据清理完成"}
    except Exception as e:
        logger.error(f"数据清理失败: {e}")
        raise HTTPException(status_code=500, detail="数据清理失败")


# 页面访问统计API端点
@router.get("/analytics/pages/overview", response_model=StatsResponse)
async def get_page_overview(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取页面访问概览数据"""
    try:
        data = await PageAnalyticsService.get_page_overview_stats()
        return StatsResponse(success=True, data=data)
    except Exception as e:
        logger.error(f"获取页面概览数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/pages/daily", response_model=StatsResponse)
async def get_page_daily_stats(
    date: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取指定日期的页面访问统计数据"""
    try:
        # 验证日期格式
        if date:
            try:
                datetime.strptime(date, "%Y-%m-%d")
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail="日期格式错误，请使用YYYY-MM-DD格式"
                )

        data = await PageAnalyticsService.get_page_daily_stats(date)
        return StatsResponse(success=True, data=data)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取页面日统计数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/pages/weekly", response_model=StatsResponse)
async def get_page_weekly_stats(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取最近7天的页面访问统计数据"""
    try:
        data = await PageAnalyticsService.get_page_weekly_stats()
        return StatsResponse(success=True, data=data)
    except Exception as e:
        logger.error(f"获取页面周统计数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


@router.get("/analytics/pages/recent", response_model=StatsResponse)
async def get_recent_page_visits(
    limit: int = 50,
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取最近的页面访问记录"""
    try:
        if limit < 1 or limit > 200:
            raise HTTPException(status_code=400, detail="limit参数必须在1-200之间")

        data = await PageAnalyticsService.get_recent_page_visits(limit)
        return StatsResponse(success=True, data={"visits": data})
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取最近页面访问记录失败: {e}")
        raise HTTPException(status_code=500, detail="获取数据失败")


# 用户统计API端点
@router.get("/analytics/users/overview", response_model=StatsResponse)
async def get_users_overview(
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取用户统计概览数据"""
    try:
        from app.services.user_analytics_service import UserAnalyticsService
        data = await UserAnalyticsService.get_users_overview()
        return StatsResponse(success=True, data=data)
    except Exception as e:
        logger.error(f"获取用户概览数据失败: {e}")
        raise HTTPException(status_code=500, detail="获取用户数据失败")


@router.get("/analytics/users/list", response_model=StatsResponse)
async def get_users_list(
    page: int = 1,
    per_page: int = 20,
    current_user: Dict[str, Any] = Depends(verify_admin_auth)
):
    """获取用户明细列表"""
    try:
        if page < 1:
            raise HTTPException(status_code=400, detail="页码必须大于0")
        if per_page < 1 or per_page > 100:
            raise HTTPException(status_code=400, detail="每页数量必须在1-100之间")

        from app.services.user_analytics_service import UserAnalyticsService
        data = await UserAnalyticsService.get_users_list(page, per_page)
        return StatsResponse(success=True, data=data)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取用户列表失败: {e}")
        raise HTTPException(status_code=500, detail="获取用户列表失败")


# 前端页面访问统计API端点
@router.post("/analytics/page-view")
async def record_page_view(
    page_view: PageViewRequest,
    request: Request
):
    """记录前端页面访问统计"""
    try:
        # 后端路径排除检查（双重保护）
        if should_exclude_page_path(page_view.path):
            return {"success": True, "message": "路径已排除，跳过统计"}

        # 获取客户端IP地址
        ip_address = request.headers.get("x-forwarded-for")
        if ip_address:
            ip_address = ip_address.split(",")[0].strip()
        else:
            ip_address = (
                request.headers.get("x-real-ip") or
                getattr(request.client, 'host', 'unknown')
            )

        # 获取用户代理
        user_agent = (
            page_view.user_agent or
            request.headers.get("user-agent", "")
        )

        # 记录页面访问统计
        await record_page_analytics(
            path=page_view.path,
            ip_address=ip_address,
            user_agent=user_agent,
            user_id=page_view.user_id,
            session_id=page_view.session_id,
            referrer=page_view.referrer
        )

        return {"success": True, "message": "页面访问统计记录成功"}
    except Exception as e:
        logger.error(f"记录页面访问统计失败: {e}")
        # 不抛出异常，避免影响前端用户体验
        return {"success": False, "message": "统计记录失败"}


async def record_page_analytics(
    path: str,
    ip_address: str,
    user_agent: str,
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    referrer: Optional[str] = None
):
    """记录页面访问统计数据到Redis"""
    from app.utils.cache import redis_client
    import json

    if not redis_client:
        logger.warning("Redis未连接，跳过页面访问统计记录")
        return

    now = datetime.now(timezone.utc)
    today = now.strftime("%Y-%m-%d")
    hour = now.strftime("%Y-%m-%d:%H")

    # 构建Redis键名（使用page:前缀）
    pv_key = f"page:pv:{today}"
    uv_key = f"page:uv:{today}"
    paths_key = f"page:paths:{today}"
    hourly_key = f"page:hourly:{hour}"

    # 使用Redis管道提高性能
    pipe = redis_client.pipeline()

    # 记录页面PV（页面访问量）
    pipe.incr(pv_key)
    pipe.expire(pv_key, 90 * 24 * 3600)  # 90天过期

    # 记录页面UV（独立访客）- 优先使用用户ID，否则使用IP
    uv_identifier = user_id or ip_address
    pipe.sadd(uv_key, uv_identifier)
    pipe.expire(uv_key, 90 * 24 * 3600)

    # 记录各页面路径访问量
    pipe.hincrby(paths_key, path, 1)
    pipe.expire(paths_key, 90 * 24 * 3600)

    # 记录小时页面访问量
    pipe.incr(hourly_key)
    pipe.expire(hourly_key, 90 * 24 * 3600)

    # 提取浏览器信息
    browser_info = extract_browser_info(user_agent)

    # 记录页面访问详情（保留最近200条，24小时过期）
    page_visit_data = {
        "timestamp": now.isoformat(),
        "path": path,
        "user_id": user_id,
        "session_id": session_id,
        "referrer": referrer,
        "browser": browser_info["browser"],
        "os": browser_info["os"],
        "ip": ip_address
    }

    recent_key = f"page:recent:{today}"
    pipe.lpush(recent_key, json.dumps(page_visit_data))
    pipe.ltrim(recent_key, 0, 199)  # 只保留最近200条
    pipe.expire(recent_key, 24 * 3600)  # 24小时过期

    # 执行所有Redis操作
    pipe.execute()

    logger.debug(f"记录页面访问统计: {path} - {uv_identifier}")


def extract_browser_info(user_agent: str) -> dict:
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


def should_exclude_page_path(path: str) -> bool:
    """检查页面路径是否应该被排除（后端双重保护）"""
    exclude_paths = [
        "/admin/",           # 管理后台
        "/api/",            # API接口
        "/docs",            # API文档
        "/redoc",           # API文档
        "/health",          # 健康检查
        "/favicon.ico",     # 图标文件
        "/robots.txt",      # 爬虫文件
        "/sitemap.xml",     # 站点地图
        "/static/",         # 静态文件
    ]

    for exclude_path in exclude_paths:
        if exclude_path.endswith("/"):
            # 目录路径：检查是否以该路径开头
            if path.startswith(exclude_path):
                return True
        else:
            # 文件路径：精确匹配
            if path == exclude_path:
                return True

    return False
