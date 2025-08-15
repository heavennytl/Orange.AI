"""
用户统计分析服务
提供用户相关的统计数据查询功能
"""
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Any
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from app.database import get_db
from app.models.user import User
from app.utils.logger import get_logger

logger = get_logger(__name__)


class UserAnalyticsService:
    """用户统计分析服务"""

    @staticmethod
    async def get_users_overview() -> Dict[str, Any]:
        """获取用户统计概览数据"""
        try:
            db: Session = next(get_db())
            
            # 获取用户总数
            total_users = db.query(User).filter(User.is_active == True).count()
            
            # 获取今日注册用户数
            today = datetime.now(timezone.utc).date()
            today_start = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
            today_end = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)
            
            today_registrations = db.query(User).filter(
                User.created_at >= today_start,
                User.created_at <= today_end,
                User.is_active == True
            ).count()
            
            # 获取昨日注册用户数
            yesterday = today - timedelta(days=1)
            yesterday_start = datetime.combine(yesterday, datetime.min.time()).replace(tzinfo=timezone.utc)
            yesterday_end = datetime.combine(yesterday, datetime.max.time()).replace(tzinfo=timezone.utc)
            
            yesterday_registrations = db.query(User).filter(
                User.created_at >= yesterday_start,
                User.created_at <= yesterday_end,
                User.is_active == True
            ).count()
            
            # 计算增长率
            registration_growth = 0
            if yesterday_registrations > 0:
                registration_growth = (
                    (today_registrations - yesterday_registrations) / 
                    yesterday_registrations
                ) * 100
            
            # 获取最近7天的注册趋势
            seven_days_ago = today - timedelta(days=6)
            daily_registrations = []
            
            for i in range(7):
                day = seven_days_ago + timedelta(days=i)
                day_start = datetime.combine(day, datetime.min.time()).replace(tzinfo=timezone.utc)
                day_end = datetime.combine(day, datetime.max.time()).replace(tzinfo=timezone.utc)
                
                count = db.query(User).filter(
                    User.created_at >= day_start,
                    User.created_at <= day_end,
                    User.is_active == True
                ).count()
                
                daily_registrations.append({
                    "date": day.strftime("%Y-%m-%d"),
                    "count": count
                })
            
            # 获取邮箱验证统计
            verified_users = db.query(User).filter(
                User.is_active == True,
                User.email_verified == True
            ).count()
            
            verification_rate = (verified_users / total_users * 100) if total_users > 0 else 0
            
            db.close()
            
            return {
                "total_users": total_users,
                "today_registrations": today_registrations,
                "yesterday_registrations": yesterday_registrations,
                "registration_growth": round(registration_growth, 2),
                "verified_users": verified_users,
                "verification_rate": round(verification_rate, 2),
                "daily_registrations": daily_registrations,
                "last_updated": datetime.now(timezone.utc).isoformat()
            }
            
        except Exception as e:
            logger.error(f"获取用户概览数据失败: {e}")
            return {
                "total_users": 0,
                "today_registrations": 0,
                "yesterday_registrations": 0,
                "registration_growth": 0,
                "verified_users": 0,
                "verification_rate": 0,
                "daily_registrations": [],
                "last_updated": datetime.now(timezone.utc).isoformat()
            }

    @staticmethod
    async def get_users_list(page: int = 1, per_page: int = 20) -> Dict[str, Any]:
        """获取用户明细列表"""
        try:
            db: Session = next(get_db())
            
            # 计算偏移量
            offset = (page - 1) * per_page
            
            # 查询用户列表，按注册时间倒序
            users_query = db.query(User).filter(User.is_active == True)
            total_count = users_query.count()
            
            users = users_query.order_by(desc(User.created_at)).offset(offset).limit(per_page).all()
            
            # 格式化用户数据
            users_data = []
            for user in users:
                users_data.append({
                    "id": user.id,
                    "email": user.email,
                    "full_name": user.full_name,
                    "email_verified": user.email_verified,
                    "language": user.language,
                    "created_at": user.created_at.isoformat() if user.created_at else None,
                    "updated_at": user.updated_at.isoformat() if user.updated_at else None
                })
            
            # 计算分页信息
            total_pages = (total_count + per_page - 1) // per_page
            has_next = page < total_pages
            has_prev = page > 1
            
            db.close()
            
            return {
                "users": users_data,
                "pagination": {
                    "total": total_count,
                    "page": page,
                    "per_page": per_page,
                    "total_pages": total_pages,
                    "has_next": has_next,
                    "has_prev": has_prev
                }
            }
            
        except Exception as e:
            logger.error(f"获取用户列表失败: {e}")
            return {
                "users": [],
                "pagination": {
                    "total": 0,
                    "page": page,
                    "per_page": per_page,
                    "total_pages": 0,
                    "has_next": False,
                    "has_prev": False
                }
            }
