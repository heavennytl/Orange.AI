"""
访问统计相关的定时任务
包括数据清理、统计汇总等任务
"""
from datetime import datetime, timedelta
from celery import Celery
from app.config import settings
from app.services.analytics_service import AnalyticsService
from app.services.analytics_auth_service import AnalyticsAuthService
from app.utils.logger import get_logger

logger = get_logger(__name__)

# 创建Celery实例
celery_app = Celery(
    "analytics_tasks",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL
)

# Celery配置
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30分钟超时
    task_soft_time_limit=25 * 60,  # 25分钟软超时
)


@celery_app.task(name="analytics.cleanup_old_data")
def cleanup_old_analytics_data():
    """
    清理过期的访问统计数据
    每天凌晨2点执行
    """
    try:
        logger.info("开始清理过期的访问统计数据")
        
        # 使用异步函数的同步版本
        import asyncio
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            loop.run_until_complete(AnalyticsService.cleanup_old_data())
            logger.info("访问统计数据清理完成")
            return {"status": "success", "message": "数据清理完成"}
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"清理访问统计数据失败: {e}")
        return {"status": "error", "message": str(e)}


@celery_app.task(name="analytics.cleanup_expired_sessions")
def cleanup_expired_analytics_sessions():
    """
    清理过期的管理员会话
    每小时执行一次
    """
    try:
        logger.info("开始清理过期的管理员会话")
        
        # 使用异步函数的同步版本
        import asyncio
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            loop.run_until_complete(AnalyticsAuthService.cleanup_expired_sessions())
            logger.info("管理员会话清理完成")
            return {"status": "success", "message": "会话清理完成"}
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"清理管理员会话失败: {e}")
        return {"status": "error", "message": str(e)}


@celery_app.task(name="analytics.generate_daily_report")
def generate_daily_analytics_report():
    """
    生成每日访问统计报告
    每天凌晨1点执行
    """
    try:
        logger.info("开始生成每日访问统计报告")
        
        # 使用异步函数的同步版本
        import asyncio
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            # 获取昨天的统计数据
            yesterday = (datetime.utcnow() - timedelta(days=1)).strftime("%Y-%m-%d")
            daily_stats = loop.run_until_complete(
                AnalyticsService.get_daily_stats(yesterday)
            )
            
            # 记录报告到日志
            logger.info(f"每日统计报告 {yesterday}:")
            logger.info(f"  PV: {daily_stats['pv']}")
            logger.info(f"  UV: {daily_stats['uv']}")
            logger.info(f"  热门页面: {daily_stats['page_ranking'][:3]}")
            
            return {
                "status": "success", 
                "date": yesterday,
                "stats": daily_stats
            }
        finally:
            loop.close()
            
    except Exception as e:
        logger.error(f"生成每日统计报告失败: {e}")
        return {"status": "error", "message": str(e)}


# Celery定时任务配置
celery_app.conf.beat_schedule = {
    # 每天凌晨1点生成日报
    "generate-daily-report": {
        "task": "analytics.generate_daily_report",
        "schedule": 3600.0,  # 每小时执行一次（用于测试，生产环境改为每天）
        # "schedule": crontab(hour=1, minute=0),  # 生产环境使用
    },
    
    # 每天凌晨2点清理过期数据
    "cleanup-old-data": {
        "task": "analytics.cleanup_old_data",
        "schedule": 24 * 3600.0,  # 每24小时执行一次
        # "schedule": crontab(hour=2, minute=0),  # 生产环境使用
    },
    
    # 每小时清理过期会话
    "cleanup-expired-sessions": {
        "task": "analytics.cleanup_expired_sessions",
        "schedule": 3600.0,  # 每小时执行一次
        # "schedule": crontab(minute=0),  # 生产环境使用
    },
}

celery_app.conf.timezone = "UTC"


# 手动执行任务的辅助函数
def run_cleanup_task():
    """手动执行数据清理任务"""
    return cleanup_old_analytics_data.delay()


def run_session_cleanup_task():
    """手动执行会话清理任务"""
    return cleanup_expired_analytics_sessions.delay()


def run_daily_report_task():
    """手动执行日报生成任务"""
    return generate_daily_analytics_report.delay()


if __name__ == "__main__":
    # 用于测试任务
    print("测试访问统计任务...")
    
    # 测试数据清理
    result = cleanup_old_analytics_data()
    print(f"数据清理结果: {result}")
    
    # 测试会话清理
    result = cleanup_expired_analytics_sessions()
    print(f"会话清理结果: {result}")
    
    # 测试日报生成
    result = generate_daily_analytics_report()
    print(f"日报生成结果: {result}")
