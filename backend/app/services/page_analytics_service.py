"""
页面访问统计服务
提供页面访问数据的查询和分析功能
"""
import json
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, List, Optional
from app.utils.cache import redis_client
from app.utils.logger import get_logger

logger = get_logger(__name__)


class PageAnalyticsService:
    """页面访问统计服务"""

    @staticmethod
    async def get_page_daily_stats(
        date: Optional[str] = None
    ) -> Dict[str, Any]:
        """获取指定日期的页面访问统计"""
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

            # 获取页面PV数据
            pv_key = f"page_analytics:pv:{date}"
            pv_count = redis_client.get(pv_key)
            pv_count = int(pv_count) if pv_count else 0

            # 获取页面UV数据（独立IP数量）
            uv_key = f"page_analytics:ips:{date}"
            uv_count = redis_client.scard(uv_key)

            # 获取页面访问排行
            page_key = f"page_analytics:pages:{date}"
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
                "page_ranking": page_ranking
            }
        except Exception as e:
            logger.error(f"获取页面日统计数据失败: {e}")
            return {
                "date": date,
                "pv": 0,
                "uv": 0,
                "page_ranking": []
            }

    @staticmethod
    async def get_page_hourly_stats(
        date: Optional[str] = None
    ) -> Dict[str, Any]:
        """获取指定日期的页面访问小时分布"""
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
                hour_key = f"page_analytics:hourly:{date}:{hour:02d}"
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
            logger.error(f"获取页面小时统计数据失败: {e}")
            return {
                "date": date,
                "hourly_distribution": [
                    {"hour": i, "count": 0} for i in range(24)
                ]
            }

    @staticmethod
    async def get_page_weekly_stats() -> Dict[str, Any]:
        """获取最近7天的页面访问统计"""
        try:
            if not redis_client:
                return {
                    "total_pv": 0,
                    "total_uv": 0,
                    "daily_data": []
                }

            daily_data = []
            total_pv = 0
            total_uv_ips = set()

            # 获取最近7天的数据
            for i in range(7):
                date = (
                    datetime.now(timezone.utc) - timedelta(days=i)
                ).strftime("%Y-%m-%d")

                # 获取当天的PV和UV
                pv_key = f"page_analytics:pv:{date}"
                uv_key = f"page_analytics:ips:{date}"

                pv_count = redis_client.get(pv_key)
                pv_count = int(pv_count) if pv_count else 0

                uv_ips = redis_client.smembers(uv_key)
                uv_count = len(uv_ips) if uv_ips else 0

                daily_data.append({
                    "date": date,
                    "pv": pv_count,
                    "uv": uv_count
                })

                total_pv += pv_count
                if uv_ips:
                    try:
                        total_uv_ips.update(
                            ip.decode() if isinstance(ip, bytes) else ip
                            for ip in uv_ips  # type: ignore
                        )
                    except (TypeError, AttributeError):
                        # 如果uv_ips不可迭代，跳过
                        pass

            # 按日期正序排列
            daily_data.reverse()

            return {
                "total_pv": total_pv,
                "total_uv": len(total_uv_ips),
                "daily_data": daily_data
            }
        except Exception as e:
            logger.error(f"获取页面周统计数据失败: {e}")
            return {
                "total_pv": 0,
                "total_uv": 0,
                "daily_data": []
            }

    @staticmethod
    async def get_recent_page_visits(limit: int = 50) -> List[Dict[str, Any]]:
        """获取最近的页面访问记录"""
        try:
            if not redis_client:
                return []

            today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            recent_key = f"page_analytics:recent:{today}"

            # 获取最近的页面访问记录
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
            logger.error(f"获取最近页面访问记录失败: {e}")
            return []

    @staticmethod
    async def get_page_overview_stats() -> Dict[str, Any]:
        """获取页面访问概览统计"""
        try:
            # 获取今天和昨天的统计数据
            today_stats = await PageAnalyticsService.get_page_daily_stats()
            yesterday = (
                datetime.now(timezone.utc) - timedelta(days=1)
            ).strftime("%Y-%m-%d")
            yesterday_stats = await PageAnalyticsService.get_page_daily_stats(
                yesterday
            )

            # 计算增长率
            pv_growth = 0
            uv_growth = 0
            if yesterday_stats["pv"] > 0:
                pv_growth = (
                    (today_stats["pv"] - yesterday_stats["pv"]) /
                    yesterday_stats["pv"] * 100
                )
            if yesterday_stats["uv"] > 0:
                uv_growth = (
                    (today_stats["uv"] - yesterday_stats["uv"]) /
                    yesterday_stats["uv"] * 100
                )

            # 获取最近页面访问记录
            recent_visits = await PageAnalyticsService.get_recent_page_visits(
                10
            )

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
            logger.error(f"获取页面概览统计数据失败: {e}")
            return {
                "today": {"pv": 0, "uv": 0, "page_ranking": []},
                "yesterday": {"pv": 0, "uv": 0, "page_ranking": []},
                "growth": {"pv_growth": 0, "uv_growth": 0},
                "recent_visits": [],
                "last_updated": datetime.now(timezone.utc).isoformat()
            }

    @staticmethod
    async def cleanup_old_page_data():
        """清理过期的页面统计数据"""
        try:
            if not redis_client:
                logger.warning("Redis未连接，跳过页面数据清理")
                return

            from app.config import settings
            retention_days = getattr(
                settings, 'PAGE_ANALYTICS_RETENTION_DAYS', 30
            )
            cutoff_date = (
                datetime.now(timezone.utc) - timedelta(days=retention_days)
            )

            # 获取所有需要清理的键
            patterns = [
                f"page_analytics:pv:{cutoff_date.strftime('%Y-%m-%d')}",
                f"page_analytics:ips:{cutoff_date.strftime('%Y-%m-%d')}",
                f"page_analytics:pages:{cutoff_date.strftime('%Y-%m-%d')}",
                f"page_analytics:recent:{cutoff_date.strftime('%Y-%m-%d')}",
            ]

            # 清理小时数据
            for hour in range(24):
                hour_pattern = (
                    f"page_analytics:hourly:"
                    f"{cutoff_date.strftime('%Y-%m-%d')}:{hour:02d}"
                )
                patterns.append(hour_pattern)

            # 删除过期数据
            for pattern in patterns:
                redis_client.delete(pattern)

            logger.info(f"清理了 {cutoff_date.strftime('%Y-%m-%d')} 的页面统计数据")
        except Exception as e:
            logger.error(f"清理页面统计数据失败: {e}")
