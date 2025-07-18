"""
API响应格式化工具

为全球化产品提供统一的API响应格式化功能
- 时间字段：统一格式化为ISO 8601 UTC格式
- 用户时区：支持根据用户时区转换显示
"""

from typing import Any, Dict, Optional, List
from datetime import datetime
from sqlalchemy.orm import Session

from app.utils.timezone_utils import format_iso8601, to_user_timezone
from app.models.user import User


class ResponseFormatter:
    """API响应格式化工具类"""

    @staticmethod
    def format_datetime_fields(
        data: Dict[str, Any], user_timezone: Optional[str] = None
    ) -> Dict[str, Any]:
        """格式化响应中的datetime字段

        Args:
            data: 响应数据字典
            user_timezone: 用户时区，如果提供则转换为用户本地时间

        Returns:
            格式化后的数据字典
        """
        if not isinstance(data, dict):
            return data

        formatted_data = data.copy()

        # 常见的时间字段名
        datetime_fields = [
            'created_at', 'updated_at', 'completed_at', 'cancelled_at',
            'current_period_start', 'current_period_end', 'expires_at',
            'last_reset_date', 'credits_reset_date'
        ]

        for field in datetime_fields:
            if field in formatted_data and formatted_data[field] is not None:
                dt_value = formatted_data[field]

                if isinstance(dt_value, datetime):
                    if user_timezone:
                        # 转换为用户时区时间
                        local_dt = to_user_timezone(dt_value, user_timezone)
                        formatted_data[field] = format_iso8601(local_dt)
                        # 同时提供UTC时间
                        formatted_data[f"{field}_utc"] = format_iso8601(
                            dt_value
                        )
                    else:
                        # 默认返回UTC时间
                        formatted_data[field] = format_iso8601(dt_value)

        return formatted_data

    @staticmethod
    def format_video_task_response(
        task: Any, user_timezone: Optional[str] = None
    ) -> Dict[str, Any]:
        """格式化视频任务响应

        Args:
            task: VideoTask对象
            user_timezone: 用户时区

        Returns:
            格式化后的任务数据
        """
        task_data = {
            "id": getattr(task, "id", None),
            "user_id": getattr(task, "user_id", None),
            "task_type": getattr(task, "task_type", None),
            "status": getattr(task, "status", None),
            "model": getattr(task, "model", None),
            "prompt": getattr(task, "prompt", None),
            "duration": getattr(task, "duration", None),
            "resolution": getattr(task, "resolution", None),
            "camera_movements": getattr(task, "camera_movements", None),
            "video_url": getattr(task, "video_url", None),
            "thumbnail_url": getattr(task, "thumbnail_url", None),
            "credits_consumed": getattr(task, "credits_consumed", None),
            "error_message": getattr(task, "error_message", None),
            "created_at": getattr(task, "created_at", None),
            "updated_at": getattr(task, "updated_at", None),
            "completed_at": getattr(task, "completed_at", None),
        }

        return ResponseFormatter.format_datetime_fields(
            task_data, user_timezone
        )

    @staticmethod
    def format_subscription_response(
        subscription: Any, user_timezone: Optional[str] = None
    ) -> Dict[str, Any]:
        """格式化订阅响应

        Args:
            subscription: Subscription对象
            user_timezone: 用户时区

        Returns:
            格式化后的订阅数据
        """
        subscription_data = {
            "id": getattr(subscription, "id", None),
            "user_id": getattr(subscription, "user_id", None),
            "tier": getattr(subscription, "tier", None),
            "status": getattr(subscription, "status", None),
            "billing_cycle": getattr(subscription, "billing_cycle", None),
            "current_period_start": getattr(
                subscription, "current_period_start", None
            ),
            "current_period_end": getattr(
                subscription, "current_period_end", None
            ),
            "created_at": getattr(subscription, "created_at", None),
            "updated_at": getattr(subscription, "updated_at", None),
            "cancelled_at": getattr(subscription, "cancelled_at", None),
        }

        return ResponseFormatter.format_datetime_fields(
            subscription_data, user_timezone
        )

    @staticmethod
    def format_user_quota_response(
        quota: Any, user_timezone: Optional[str] = None
    ) -> Dict[str, Any]:
        """格式化用户配额响应

        Args:
            quota: UserQuota对象
            user_timezone: 用户时区

        Returns:
            格式化后的配额数据
        """
        quota_data = {
            "id": getattr(quota, "id", None),
            "user_id": getattr(quota, "user_id", None),
            "total_credits": getattr(quota, "total_credits", None),
            "used_credits": getattr(quota, "used_credits", None),
            "remaining_credits": getattr(quota, "remaining_credits", None),
            "credits_reset_date": getattr(quota, "credits_reset_date", None),
            "last_reset_date": getattr(quota, "last_reset_date", None),
            "lifetime_video_count": getattr(
                quota, "lifetime_video_count", None
            ),
            "created_at": getattr(quota, "created_at", None),
            "updated_at": getattr(quota, "updated_at", None),
        }

        return ResponseFormatter.format_datetime_fields(
            quota_data, user_timezone
        )

    @staticmethod
    def format_task_list_response(
        tasks: List[Any],
        user_timezone: Optional[str] = None,
        total: Optional[int] = None,
        page: Optional[int] = None,
        per_page: Optional[int] = None
    ) -> Dict[str, Any]:
        """格式化任务列表响应

        Args:
            tasks: 任务列表
            user_timezone: 用户时区
            total: 总数量
            page: 当前页码
            per_page: 每页数量

        Returns:
            格式化后的列表数据
        """
        formatted_tasks = [
            ResponseFormatter.format_video_task_response(task, user_timezone)
            for task in tasks
        ]

        response = {
            "tasks": formatted_tasks,
            "pagination": {
                "total": total or len(tasks),
                "page": page or 1,
                "per_page": per_page or len(tasks),
                "has_next": False,
                "has_prev": False,
            }
        }

        # 计算分页信息
        if total and page and per_page:
            total_pages = (total + per_page - 1) // per_page
            response["pagination"].update({
                "total_pages": total_pages,
                "has_next": page < total_pages,
                "has_prev": page > 1,
            })

        return response

    @staticmethod
    def get_user_timezone(db: Session, user_id: int) -> Optional[str]:
        """获取用户时区设置

        Args:
            db: 数据库会话
            user_id: 用户ID

        Returns:
            用户时区字符串，默认为UTC
        """
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                return getattr(user, "timezone", "UTC")
            return "UTC"
        except Exception:
            return "UTC"

    @staticmethod
    def add_timezone_info(
        response: Dict[str, Any], user_timezone: str
    ) -> Dict[str, Any]:
        """为响应添加时区信息

        Args:
            response: 响应数据
            user_timezone: 用户时区

        Returns:
            包含时区信息的响应数据
        """
        response["timezone_info"] = {
            "user_timezone": user_timezone,
            "server_timezone": "UTC",
            "note": "All timestamps are in ISO 8601 format"
        }
        return response


# 创建全局实例
response_formatter = ResponseFormatter()

# 便捷函数
format_datetime_fields = ResponseFormatter.format_datetime_fields
format_video_task_response = ResponseFormatter.format_video_task_response
format_subscription_response = ResponseFormatter.format_subscription_response
