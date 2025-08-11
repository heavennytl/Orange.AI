"""
访问统计服务
提供访问统计数据的查询和分析功能
"""
import json
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Any
from app.utils.cache import redis_client
from app.utils.logger import get_logger

logger = get_logger(__name__)


class AnalyticsService:
    """访问统计服务"""

    @staticmethod
    async def get_daily_stats(date: Optional[str] = None) -> Dict[str, Any]:
        """获取指定日期的统计数据（页面访问统计）"""
        if not date:
            date = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        try:
            if not redis_client:
                return {
                    "date": date,
                    "pv": 0,
                    "uv": 0,
                    "page_ranking": []
                }

            # 获取页面PV数据（使用新的键名）
            pv_key = f"page:pv:{date}"
            pv_count = redis_client.get(pv_key)
            pv_count = int(pv_count) if pv_count else 0

            # 获取页面UV数据（独立用户/IP数量）
            uv_key = f"page:uv:{date}"
            uv_count = redis_client.scard(uv_key)

            # 获取页面访问排行
            page_key = f"page:paths:{date}"
            page_stats = redis_client.hgetall(page_key)

            # 转换页面统计数据
            page_ranking = []
            if page_stats:
                try:
                    for path, count in page_stats.items():  # type: ignore
                        path_str = (
                            path.decode() if isinstance(path, bytes) else path
                        )
                        count_int = int(
                            count.decode() if isinstance(count, bytes)
                            else count
                        )
                        page_ranking.append({
                            "path": path_str,
                            "count": count_int
                        })
                except (AttributeError, TypeError):
                    # 如果page_stats不是字典或无法迭代，跳过
                    pass
                # 按访问量排序
                page_ranking.sort(key=lambda x: x["count"], reverse=True)

            return {
                "date": date,
                "pv": pv_count,
                "uv": uv_count,
                "page_ranking": page_ranking[:10]  # 返回前10名
            }
        except Exception as e:
            logger.error(f"获取日统计数据失败: {e}")
            return {
                "date": date,
                "pv": 0,
                "uv": 0,
                "page_ranking": []
            }

    @staticmethod
    async def get_hourly_stats(date: Optional[str] = None) -> Dict[str, Any]:
        """获取指定日期的小时页面访问分布"""
        if not date:
            date = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        try:
            if not redis_client:
                return {
                    "date": date,
                    "hourly_distribution": [
                        {"hour": i, "count": 0} for i in range(24)
                    ]
                }

            hourly_data = []
            for hour in range(24):
                hour_key = f"page:hourly:{date}:{hour:02d}"
                count = redis_client.get(hour_key)
                count = int(count) if count else 0
                hourly_data.append({
                    "hour": hour,
                    "count": count
                })

            return {
                "date": date,
                "hourly_distribution": hourly_data
            }
        except Exception as e:
            logger.error(f"获取小时统计数据失败: {e}")
            return {
                "date": date,
                "hourly_distribution": [
                    {"hour": i, "count": 0} for i in range(24)
                ]
            }

    @staticmethod
    async def get_weekly_stats() -> Dict[str, Any]:
        """获取最近7天的统计数据"""
        try:
            weekly_data = []
            today = datetime.now(timezone.utc)

            for i in range(7):
                date = (today - timedelta(days=i)).strftime("%Y-%m-%d")
                daily_stats = await AnalyticsService.get_daily_stats(date)
                weekly_data.append(daily_stats)

            # 按日期正序排列
            weekly_data.reverse()

            # 计算总计
            total_pv = sum(day["pv"] for day in weekly_data)
            total_uv = sum(day["uv"] for day in weekly_data)

            return {
                "period": "7_days",
                "total_pv": total_pv,
                "total_uv": total_uv,
                "daily_data": weekly_data
            }
        except Exception as e:
            logger.error(f"获取周统计数据失败: {e}")
            return {
                "period": "7_days",
                "total_pv": 0,
                "total_uv": 0,
                "daily_data": []
            }

    @staticmethod
    async def get_recent_visits(limit: int = 50) -> List[Dict[str, Any]]:
        """获取最近的页面访问记录"""
        try:
            if not redis_client:
                return []

            today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            recent_key = f"page:recent:{today}"

            # 获取最近的访问记录
            recent_data = redis_client.lrange(recent_key, 0, limit - 1)

            visits = []
            if recent_data:
                try:
                    for data in recent_data:  # type: ignore
                        try:
                            if isinstance(data, bytes):
                                data = data.decode()
                            visit = json.loads(data)
                            visits.append(visit)
                        except json.JSONDecodeError:
                            continue
                except (TypeError, AttributeError):
                    # 如果recent_data不可迭代，跳过
                    pass

            return visits
        except Exception as e:
            logger.error(f"获取最近访问记录失败: {e}")
            return []

    @staticmethod
    async def get_overview_stats() -> Dict[str, Any]:
        """获取统计概览数据"""
        try:
            # 获取今日数据
            today_stats = await AnalyticsService.get_daily_stats()

            # 获取昨日数据用于对比
            yesterday_date = (
                datetime.now(timezone.utc) - timedelta(days=1)
            ).strftime("%Y-%m-%d")
            yesterday_stats = await AnalyticsService.get_daily_stats(
                yesterday_date
            )

            # 计算增长率
            pv_growth = 0
            uv_growth = 0

            if yesterday_stats["pv"] > 0:
                pv_growth = (
                    (today_stats["pv"] - yesterday_stats["pv"]) /
                    yesterday_stats["pv"]
                ) * 100

            if yesterday_stats["uv"] > 0:
                uv_growth = (
                    (today_stats["uv"] - yesterday_stats["uv"]) /
                    yesterday_stats["uv"]
                ) * 100

            # 获取最近访问记录
            recent_visits = await AnalyticsService.get_recent_visits(10)

            return {
                "today": today_stats,
                "yesterday": yesterday_stats,
                "growth": {
                    "pv_growth": round(pv_growth, 2),
                    "uv_growth": round(uv_growth, 2)
                },
                "recent_visits": recent_visits,
                "last_updated": datetime.now(timezone.utc).isoformat()
            }
        except Exception as e:
            logger.error(f"获取概览统计数据失败: {e}")
            return {
                "today": {"pv": 0, "uv": 0, "page_ranking": []},
                "yesterday": {"pv": 0, "uv": 0, "page_ranking": []},
                "growth": {"pv_growth": 0, "uv_growth": 0},
                "recent_visits": [],
                "last_updated": datetime.now(timezone.utc).isoformat()
            }

    @staticmethod
    async def cleanup_old_data():
        """清理过期的统计数据"""
        try:
            if not redis_client:
                logger.warning("Redis未连接，跳过数据清理")
                return

            from app.config import settings
            retention_days = settings.ANALYTICS_DATA_RETENTION_DAYS
            cutoff_date = (
                datetime.now(timezone.utc) - timedelta(days=retention_days)
            )

            # 获取所有需要清理的键
            patterns = [
                f"analytics:pv:{cutoff_date.strftime('%Y-%m-%d')}",
                f"analytics:ips:{cutoff_date.strftime('%Y-%m-%d')}",
                f"analytics:pages:{cutoff_date.strftime('%Y-%m-%d')}",
                f"analytics:recent:{cutoff_date.strftime('%Y-%m-%d')}",
            ]

            # 清理小时数据
            for hour in range(24):
                hour_pattern = (
                    f"analytics:hourly:"
                    f"{cutoff_date.strftime('%Y-%m-%d')}:{hour:02d}"
                )
                patterns.append(hour_pattern)

            # 删除过期数据
            for pattern in patterns:
                redis_client.delete(pattern)

            logger.info(f"清理了 {cutoff_date.strftime('%Y-%m-%d')} 的统计数据")

        except Exception as e:
            logger.error(f"清理统计数据失败: {e}")
