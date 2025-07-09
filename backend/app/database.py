"""
数据库配置和连接管理
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool

from app.config import settings

# 创建数据库引擎 - 优化多worker配置
engine = create_engine(
    settings.DATABASE_URL,
    poolclass=QueuePool,
    pool_size=5,  # 连接池大小
    max_overflow=10,  # 最大溢出连接数
    pool_pre_ping=True,  # 连接前ping检查
    pool_recycle=3600,  # 连接回收时间(1小时)
    echo=settings.DEBUG,
    connect_args={
        "application_name": "orangeai_backend",
        "options": "-c timezone=UTC",
    },
)

# 创建会话工厂
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 创建Base类
Base = declarative_base()


def get_db():
    """获取数据库会话依赖"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    """创建所有表"""
    # 导入所有模型以确保它们被注册到Base.metadata
    import app.models.user  # noqa: F401
    import app.models.subscription  # noqa: F401
    import app.models.payment  # noqa: F401
    import app.models.video_task  # noqa: F401

    Base.metadata.create_all(bind=engine)
