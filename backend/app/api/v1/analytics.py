"""
访问统计API接口
提供访问统计数据的查询接口
"""
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Cookie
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
            response.set_cookie(
                key="analytics_session",
                value=session_token,
                httponly=True,
                secure=True,  # 生产环境使用HTTPS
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
