"""
pytest配置文件
包含测试数据库设置和通用fixtures
"""

import pytest
import asyncio
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.models.video_task import VideoTask, TaskStatus
from app.models.subscription import (
    Subscription,
    SubscriptionTier,
    SubscriptionStatus,
    UserQuota,
    SubscriptionPlan,
)


# 创建测试数据库
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(
    autocommit=False, autoflush=False, bind=engine
)


@pytest.fixture(scope="session")
def event_loop():
    """创建事件循环"""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="function")
def db_session():
    """创建测试数据库会话"""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    """创建测试客户端"""

    def override_get_db():
        try:
            yield db_session
        finally:
            db_session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides = {}


@pytest.fixture
def test_user(db_session):
    """创建测试用户"""
    user = User(
        email="test@example.com",
        password_hash="hashed_password",
        full_name="Test User",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def test_subscription(db_session, test_user):
    """创建测试订阅和配额"""
    # 创建订阅套餐
    plan = SubscriptionPlan(
        tier=SubscriptionTier.STANDARD,
        name="Standard Plan",
        name_zh="标准套餐",
        price_monthly=12.99,
        credits_monthly=1000,
        max_concurrent_tasks=2,
    )
    db_session.add(plan)
    db_session.flush()  # 获取plan.id

    # 创建订阅
    subscription = Subscription(
        user_id=test_user.id,
        plan_id=plan.id,
        tier=SubscriptionTier.STANDARD,
        status=SubscriptionStatus.ACTIVE,
    )
    db_session.add(subscription)
    db_session.flush()  # 获取subscription.id

    # 创建用户配额
    quota = UserQuota(
        user_id=test_user.id,
        subscription_id=subscription.id,
        total_credits=1000,
        used_credits=0,
        remaining_credits=1000,
    )
    db_session.add(quota)
    db_session.commit()

    db_session.refresh(subscription)
    db_session.refresh(quota)
    return subscription


@pytest.fixture
def test_video_task(db_session, test_user):
    """创建测试视频任务"""
    task = VideoTask(
        user_id=test_user.id,
        task_type="text_to_video",
        status=TaskStatus.PREPARING,
        model="MiniMax-Hailuo-02",
        prompt="测试视频",
        duration=6,
        resolution="768P",
        credits_consumed=30,
    )
    db_session.add(task)
    db_session.commit()
    db_session.refresh(task)
    return task


@pytest.fixture
def mock_minimax_service():
    """Mock MiniMax服务"""
    with patch("app.services.minimax_service.MiniMaxService") as mock_service:
        mock_instance = Mock()
        mock_service.return_value = mock_instance
        yield mock_instance


@pytest.fixture
def mock_file_service():
    """Mock 文件服务"""
    with patch("app.services.file_service.FileService") as mock_service:
        mock_instance = Mock()
        mock_service.return_value = mock_instance
        yield mock_instance


@pytest.fixture
def mock_redis():
    """Mock Redis"""
    with patch("app.config.settings.REDIS_URL", "redis://localhost:6379/1"):
        yield


@pytest.fixture
def minimax_success_response():
    """MiniMax成功响应模拟数据"""
    return {
        "task_id": "test_task_12345",
        "status": "submitted",
        "model": "MiniMax-Hailuo-02",
        "prompt": "测试视频",
        "raw_response": {
            "task_id": "test_task_12345",
            "base_resp": {"status_code": 0, "status_msg": "success"},
        },
    }


@pytest.fixture
def minimax_status_response():
    """MiniMax状态查询响应模拟数据"""
    return {
        "task_id": "test_task_12345",
        "status": "Success",
        "file_id": "test_file_67890",
        "base_resp": {"status_code": 0, "status_msg": "success"},
    }


@pytest.fixture
def minimax_error_response():
    """MiniMax错误响应模拟数据"""
    return {"base_resp": {"status_code": 1004, "status_msg": "内容审核不通过"}}


@pytest.fixture
def video_file_data():
    """视频文件数据"""
    return b"fake_video_data_for_testing"


@pytest.fixture
def thumbnail_data():
    """缩略图数据"""
    return b"fake_thumbnail_data_for_testing"


# ==================== 性能测试相关配置 ====================


@pytest.fixture(scope="session")
def performance_test_config():
    """性能测试配置"""
    return {
        "api_base_url": "http://localhost:8000",
        "concurrent_users": 3,
        "tasks_per_user": 2,
        "max_response_time": 5.0,
        "min_success_rate": 80.0,
        "database_query_timeout": 2.0,
        "cache_hit_rate_threshold": 95.0,
    }


@pytest.fixture
def performance_test_user(db_session):
    """性能测试用户"""
    user = User(
        email="perf_test@example.com",
        password_hash="hashed_password",
        full_name="Performance Test User",
        is_active=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


# pytest标记配置
def pytest_configure(config):
    """pytest配置"""
    config.addinivalue_line("markers", "performance: 性能测试相关的测试用例")
    config.addinivalue_line("markers", "slow: 耗时较长的测试用例 (>30秒)")
    config.addinivalue_line("markers", "integration: 集成测试用例")
    config.addinivalue_line("markers", "unit: 单元测试用例")


def pytest_collection_modifyitems(config, items):
    """修改测试收集，为性能测试添加标记"""
    for item in items:
        # 为性能测试目录中的测试添加performance标记
        if "performance" in str(item.fspath):
            item.add_marker(pytest.mark.performance)

        # 为包含特定名称的测试添加slow标记
        if any(
            keyword in item.name.lower()
            for keyword in ["sustained", "load", "stress"]
        ):
            item.add_marker(pytest.mark.slow)
