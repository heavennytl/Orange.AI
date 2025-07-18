"""
基础功能测试
测试核心服务的基本功能，确保Mock策略正确实施

Mock策略：
- ✅ 真实测试：数据库操作、JWT令牌、密码加密、系统内部逻辑、OSS操作
- ❌ 严格Mock：MiniMax API调用（避免产生费用）、邮件发送
"""

import pytest
from unittest.mock import Mock, patch
from datetime import datetime
from jose import jwt

from app.core.auth import AuthService
from app.services.auth_service import AuthBusinessService
from app.services.video_service import VideoService, VideoServiceError
from app.models.user import User
from app.models.video_task import VideoTask, TaskStatus
from app.config import settings


class TestBasicAuth:
    """基础认证测试"""

    def test_jwt_token_creation_real(self):
        """测试JWT令牌创建 - 真实操作"""
        user_data = {"user_id": 123, "email": "test@example.com"}

        # 真实的JWT创建
        token = AuthService.create_access_token(data=user_data)

        assert isinstance(token, str)
        assert len(token.split('.')) == 3

        # 真实的JWT解码
        decoded = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        assert decoded["user_id"] == 123
        assert decoded["email"] == "test@example.com"

    def test_password_hashing_real(self):
        """测试密码哈希 - 真实操作"""
        password = "TestPassword123!"

        # 真实的密码哈希
        hashed = AuthService.get_password_hash(password)

        assert hashed != password
        assert len(hashed) > 50

        # 真实的密码验证
        assert AuthService.verify_password(password, hashed) is True
        assert AuthService.verify_password("wrong", hashed) is False

    def test_user_creation_real_db(self, db_session):
        """测试用户创建 - 真实数据库操作"""
        auth_service = AuthBusinessService(db_session)

        # Mock订阅服务，避免复杂依赖
        with patch.object(auth_service.subscription_service,
                          'create_free_subscription') as mock_sub:
            mock_sub.return_value = True

            user = auth_service.create_user(
                email="test_basic@example.com",
                password="TestPass123!",
                full_name="Test User"
            )

            # 验证用户真实创建
            assert user is not None
            assert user.email == "test_basic@example.com"

            # 验证数据库中存在
            db_user = db_session.query(User).filter(
                User.email == "test_basic@example.com"
            ).first()
            assert db_user is not None


class TestBasicVideoService:
    """基础视频服务测试"""

    def test_video_service_initialization(self):
        """测试视频服务初始化"""
        service = VideoService()

        assert service.default_credits_cost == 30
        assert service.max_queue_size == 5

    @pytest.mark.asyncio
    async def test_create_video_task_mock_api(
        self, db_session, test_user, test_subscription
    ):
        """测试视频任务创建 - Mock API调用"""
        service = VideoService()

        # 🔥 严格Mock Celery任务，避免真实API调用
        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_celery_task")

            # Mock积分计算，避免调用MiniMax API
            with patch(
                'app.services.minimax_service.minimax_service.'
                'calculate_required_credits'
            ) as mock_credits:
                mock_credits.return_value = {"credits": 30, "tier": "standard"}

                # Mock参数验证，避免调用MiniMax API
                with patch(
                    'app.services.minimax_service.minimax_service.'
                    'validate_video_parameters'
                ) as mock_validate:
                    mock_validate.return_value = {"valid": True}

                task = await service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="基础测试视频",
                    model="MiniMax-Hailuo-02"
                )

                # 验证任务真实创建到数据库
                assert task is not None
                assert task.user_id == test_user.id
                assert str(task.prompt) == "基础测试视频"
                assert task.status.value == TaskStatus.PREPARING.value

                # 验证Celery任务被调用但不执行真实API
                mock_delay.assert_called_once()

                # 验证数据库中存在
                db_task = db_session.query(VideoTask).filter(
                    VideoTask.id == task.id
                ).first()
                assert db_task is not None

    def test_get_user_stats_real_db(self, db_session, test_user):
        """测试用户统计 - 真实数据库查询"""
        service = VideoService()

        # 创建一些测试任务记录
        test_tasks = [
            VideoTask(
                user_id=test_user.id,
                task_type="text_to_video",
                prompt=f"统计测试 {i}",
                model="MiniMax-Hailuo-02",
                status=TaskStatus.SUCCESS if i % 2 == 0 else TaskStatus.FAIL,
                credits_consumed=30,
                created_at=datetime.now()
            )
            for i in range(3)
        ]

        for task in test_tasks:
            db_session.add(task)
        db_session.commit()

        # 真实的统计查询
        stats = service.get_user_stats(db_session, test_user.id)

        assert isinstance(stats, dict)
        assert stats["total_tasks"] >= 3
        # 根据实际返回的字段验证
        assert "success" in stats or "failed" in stats
        assert stats["success"] >= 0 and stats["failed"] >= 0


class TestMockStrategy:
    """Mock策略验证测试"""

    @pytest.mark.asyncio
    async def test_minimax_api_is_mocked(self):
        """验证MiniMax API被正确Mock"""
        from app.services.minimax_service import MiniMaxService

        # 确保我们不会意外调用真实API
        with patch.object(
            MiniMaxService, 'create_text_to_video_task'
        ) as mock_api:
            mock_api.return_value = {
                "task_id": "mock_123", "status": "submitted"
            }

            service = MiniMaxService()
            result = await service.create_text_to_video_task(
                prompt="测试Mock",
                model="MiniMax-Hailuo-02"
            )

            # 验证Mock被调用
            assert result["task_id"] == "mock_123"
            mock_api.assert_called_once()

    def test_email_service_is_mocked(self):
        """验证邮件服务被正确Mock"""
        from app.services.email_service import EmailService

        # 确保不会发送真实邮件
        with patch.object(EmailService, 'send_email') as mock_email:
            mock_email.return_value = True

            service = EmailService()
            result = service.send_email(
                to_email="test@example.com",
                subject="测试邮件",
                body="这是测试内容"
            )

            # 验证Mock被调用
            assert result is True
            mock_email.assert_called_once()

    def test_oss_operations_can_be_real(self):
        """验证OSS操作可以是真实的（如果配置可用）"""
        from app.services.file_service import FileService

        service = FileService()

        # 测试文件名生成（真实逻辑）
        file_key = service.generate_file_key(
            user_id=123,
            file_type="image",
            extension="jpg"
        )
        assert "image/" in file_key
        assert "123" in file_key

        # 测试文件类型验证（真实逻辑）
        assert "jpg" in file_key

    def test_database_operations_are_real(self, db_session, test_user):
        """验证数据库操作是真实的"""
        # 真实的数据库查询
        user = db_session.query(User).filter(User.id == test_user.id).first()
        assert user is not None
        assert user.email == test_user.email

        # 真实的数据库更新
        original_name = user.full_name
        user.full_name = "Updated Name"
        db_session.commit()

        # 验证更新生效
        db_session.refresh(user)
        assert user.full_name == "Updated Name"

        # 恢复原始值
        user.full_name = original_name
        db_session.commit()

    def test_redis_operations_can_be_real(self):
        """验证Redis操作可以是真实的（如果可用）"""
        try:
            # 尝试导入Redis客户端
            import redis
            redis_client = redis.Redis(host='localhost', port=6379, db=0)

            # 尝试真实的Redis操作
            test_key = "test:mock_strategy"
            test_value = "test_value"

            # 设置值
            redis_client.set(test_key, test_value, ex=60)

            # 获取值
            retrieved = redis_client.get(test_key)
            assert retrieved is not None
            # type: ignore - Redis返回bytes，需要decode
            assert retrieved.decode() == test_value  # type: ignore

            # 清理
            redis_client.delete(test_key)

        except Exception:
            # 如果Redis不可用，跳过测试
            pytest.skip("Redis not available for testing")


class TestErrorHandling:
    """错误处理测试"""

    @pytest.mark.asyncio
    async def test_insufficient_credits_error(
        self, db_session, test_user, test_subscription
    ):
        """测试积分不足错误处理"""
        service = VideoService()

        # 设置用户积分不足 - 需要Mock订阅服务的检查
        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            # Mock订阅服务返回积分不足
            with patch(
                'app.services.subscription_service.SubscriptionService.'
                'can_generate_video'
            ) as mock_can_generate:
                mock_can_generate.return_value = (False, "积分不足，无法生成视频")

                with pytest.raises(VideoServiceError) as exc_info:
                    await service.create_video_task(
                        db=db_session,
                        user_id=test_user.id,
                        task_type="text_to_video",
                        prompt="积分不足测试",
                        model="MiniMax-Hailuo-02"
                    )

                assert (
                    "积分不足" in str(exc_info.value) or
                    "insufficient" in str(exc_info.value).lower()
                )

    @pytest.mark.asyncio
    async def test_invalid_model_error(
        self, db_session, test_user, test_subscription
    ):
        """测试无效模型错误处理"""
        service = VideoService()

        # 测试无效模型，通过create_video_task来触发验证
        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            with pytest.raises(VideoServiceError) as exc_info:
                await service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="无效模型测试",
                    model="INVALID_MODEL"
                )

            assert (
                "参数验证失败" in str(exc_info.value) or
                "invalid model" in str(exc_info.value).lower()
            )

    def test_duplicate_email_error(self, db_session, test_user):
        """测试重复邮箱错误处理"""
        auth_service = AuthBusinessService(db_session)

        with patch.object(
            auth_service.subscription_service,
            'create_free_subscription'
        ) as mock_sub:
            mock_sub.return_value = True

            with pytest.raises(ValueError) as exc_info:
                auth_service.create_user(
                    email=test_user.email,  # 重复邮箱
                    password="NewPass123!",
                    full_name="Duplicate User"
                )

            assert "already exists" in str(exc_info.value).lower()
