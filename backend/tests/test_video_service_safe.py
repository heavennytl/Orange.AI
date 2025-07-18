"""
视频服务安全测试
测试视频生成服务，严格避免真实MiniMax API调用

Mock策略：
- ✅ 真实测试：数据库操作、积分计算、任务状态管理、用户权限验证
- ❌ 严格Mock：所有MiniMax API调用（避免产生费用）
"""

import pytest
from unittest.mock import Mock, patch
from datetime import datetime, timedelta, timezone

from app.services.video_service import VideoService, VideoServiceError
from app.services.minimax_service import MiniMaxService
from app.models.video_task import VideoTask, TaskStatus


class TestVideoServiceSafe:
    """视频服务安全测试类 - 严格避免真实API调用"""

    def setup_method(self):
        """测试前设置"""
        self.video_service = VideoService()

    @pytest.mark.asyncio
    async def test_create_video_task_real_db_mock_api(
        self, db_session, test_user, test_subscription
    ):
        """测试视频任务创建 - 真实数据库操作，Mock API调用"""

        # 🔥 严格Mock所有MiniMax相关调用
        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_celery_task_id")

            # Mock积分计算（避免调用MiniMax API）
            with patch.object(
                MiniMaxService, 'calculate_required_credits'
            ) as mock_credits:
                mock_credits.return_value = {
                    "credits": 30,
                    "breakdown": {"base": 20, "resolution": 10}
                }

                task_data = {
                    "task_type": "text_to_video",
                    "prompt": "安全测试视频",
                    "model": "MiniMax-Hailuo-02",
                    "duration": 6,
                    "resolution": "768P"
                }

                # 真实的数据库操作
                task = await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    **task_data
                )

                # 验证任务真实创建到数据库
                assert task is not None
                assert getattr(task, "user_id") == test_user.id
                assert getattr(task, "prompt") == "安全测试视频"
                assert getattr(task, "model") == "MiniMax-Hailuo-02"
                assert getattr(task, "status") == TaskStatus.PREPARING
                assert getattr(task, "credits_consumed") == 30

                # 验证数据库中确实存在
                db_task = (
                    db_session.query(VideoTask)
                    .filter(VideoTask.id == task.id)
                    .first()
                )
                assert db_task is not None
                assert db_task.prompt == "安全测试视频"

                # 验证Celery任务被调用但不执行真实API
                mock_delay.assert_called_once()

    @pytest.mark.asyncio
    async def test_different_credit_configurations_real_calc(
        self, db_session, test_user, test_subscription
    ):
        """测试不同积分配置 - 真实积分计算逻辑"""

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            # 使用真实的积分计算逻辑，不调用外部API
            test_cases = [
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 6,
                    "resolution": "768P",
                    "expected_credits": 30
                },
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 10,
                    "resolution": "768P",
                    "expected_credits": 60
                },
                {
                    "model": "MiniMax-Hailuo-02",
                    "duration": 6,
                    "resolution": "1080P",
                    "expected_credits": 60
                }
            ]

            for case in test_cases:
                task = await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt=f"测试{case['model']}",
                    model=case["model"],
                    duration=case["duration"],
                    resolution=case["resolution"]
                )

                # 验证积分计算正确
                assert task.credits_consumed == case["expected_credits"]

    @pytest.mark.asyncio
    async def test_user_quota_validation_real(
        self, db_session, test_user, test_subscription
    ):
        """测试用户配额验证 - 真实数据库配额检查"""

        # 设置用户配额不足
        from app.models.subscription import UserQuota
        quota = (
            db_session.query(UserQuota)
            .filter(UserQuota.user_id == test_user.id)
            .first()
        )
        if quota:
            quota.remaining_credits = 10  # 设置为不足
            db_session.commit()

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            # 尝试创建需要30积分的任务
            with pytest.raises(VideoServiceError) as exc_info:
                await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="配额不足测试",
                    model="MiniMax-Hailuo-02",
                    duration=6,
                    resolution="768P"
                )

            assert "积分不足" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_queue_limit_validation_real(
        self, db_session, test_user, test_subscription
    ):
        """测试队列限制验证 - 真实数据库队列检查"""

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            # 创建多个任务达到队列限制
            tasks = []
            max_queue = 5  # 假设最大队列为5

            for i in range(max_queue):
                task = await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt=f"队列测试 {i+1}",
                    model="MiniMax-Hailuo-02"
                )
                tasks.append(task)

            # 验证任务真实创建到数据库
            assert len(tasks) == max_queue

            # 尝试创建第6个任务，应该失败
            with pytest.raises(VideoServiceError) as exc_info:
                await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="超出队列限制",
                    model="MiniMax-Hailuo-02"
                )

            assert "排队任务过多" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_task_status_management_real(
        self, db_session, test_user, test_subscription
    ):
        """测试任务状态管理 - 真实数据库状态更新"""

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            # 创建任务
            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="状态管理测试",
                model="MiniMax-Hailuo-02"
            )

            # 测试状态更新
            await self.video_service.update_task_status(
                db=db_session,
                task_id=getattr(task, "id"),
                status=TaskStatus.PROCESSING,
                minimax_task_id="mock_minimax_123"
            )

            # 验证数据库中状态真实更新
            db_session.refresh(task)
            assert getattr(task, "status") == TaskStatus.PROCESSING
            assert getattr(task, "minimax_task_id") == "mock_minimax_123"

            # 测试完成状态
            await self.video_service.update_task_status(
                db=db_session,
                task_id=getattr(task, "id"),
                status=TaskStatus.SUCCESS,
                video_url="https://example.com/video.mp4",
                thumbnail_url="https://example.com/thumb.jpg"
            )

            db_session.refresh(task)
            assert getattr(task, "status") == TaskStatus.SUCCESS
            assert getattr(task, "video_url") == (
                "https://example.com/video.mp4"
            )
            assert getattr(task, "thumbnail_url") == (
                "https://example.com/thumb.jpg"
            )

    @pytest.mark.asyncio
    async def test_minimax_api_mock_safety(
        self, db_session, test_user, test_subscription
    ):
        """测试MiniMax API调用安全Mock - 确保不会真实调用"""

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="API安全测试",
                model="MiniMax-Hailuo-02"
            )

            # 🔥 严格Mock MiniMax API调用
            with patch.object(
                MiniMaxService, 'create_text_to_video_task'
            ) as mock_api:
                mock_api.return_value = {
                    "task_id": "mock_minimax_task_123",
                    "status": "submitted",
                    "model": "MiniMax-Hailuo-02",
                    "prompt": "API安全测试"
                }

                # 模拟提交到MiniMax
                result = await self.video_service.submit_to_minimax(
                    db_session, task
                )

                # 验证Mock被调用，但不是真实API
                assert result is True
                mock_api.assert_called_once()

                # 验证调用参数正确
                call_args = mock_api.call_args
                assert call_args[1]["prompt"] == "API安全测试"
                assert call_args[1]["model"] == "MiniMax-Hailuo-02"

    @pytest.mark.asyncio
    async def test_task_failure_handling_real(
        self, db_session, test_user, test_subscription
    ):
        """测试任务失败处理 - 真实数据库回滚和积分退还"""

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="失败处理测试",
                model="MiniMax-Hailuo-02"
            )

            original_credits = (
                test_user.quota.remaining_credits if test_user.quota else 1000
            )

            # 模拟任务失败
            await self.video_service.handle_task_failure(
                db=db_session,
                task_id=getattr(task, "id"),
                error_message="模拟API调用失败",
                should_refund=True
            )

            # 验证任务状态更新
            db_session.refresh(task)
            assert getattr(task, "status") == TaskStatus.FAIL
            assert "模拟API调用失败" in getattr(task, "error_message")

            # 验证积分退还
            if test_user.quota:
                db_session.refresh(test_user.quota)
                expected_credits = (
                    original_credits - getattr(task, "credits_consumed")
                )
                assert test_user.quota.remaining_credits > expected_credits

    @pytest.mark.asyncio
    async def test_user_statistics_real(self, db_session, test_user):
        """测试用户统计 - 真实数据库统计查询"""

        # 创建一些测试任务记录
        test_tasks = [
            VideoTask(
                user_id=test_user.id,
                task_type="text_to_video",
                prompt=f"统计测试 {i}",
                model="MiniMax-Hailuo-02",
                status=TaskStatus.SUCCESS if i % 2 == 0 else TaskStatus.FAIL,
                credits_consumed=30,
                created_at=datetime.now(timezone.utc) - timedelta(days=i)
            )
            for i in range(5)
        ]

        for task in test_tasks:
            db_session.add(task)
        db_session.commit()

        # 获取真实统计数据
        stats = self.video_service.get_user_stats(db_session, test_user.id)

        assert isinstance(stats, dict)
        assert "total_tasks" in stats
        assert stats["total_tasks"] >= 5
        assert "completed" in stats or "success" in stats
        assert "failed" in stats

    @pytest.mark.asyncio
    async def test_concurrent_task_creation_real(
        self, db_session, test_user, test_subscription
    ):
        """测试并发任务创建 - 真实并发安全"""
        import asyncio

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            async def create_task(index):
                try:
                    return await self.video_service.create_video_task(
                        db=db_session,
                        user_id=test_user.id,
                        task_type="text_to_video",
                        prompt=f"并发测试 {index}",
                        model="MiniMax-Hailuo-02"
                    )
                except Exception as e:
                    return e

            # 并发创建任务
            tasks = await asyncio.gather(
                *[create_task(i) for i in range(3)],
                return_exceptions=True
            )

            # 验证并发安全性
            successful_tasks = [t for t in tasks if isinstance(t, VideoTask)]
            assert len(successful_tasks) >= 1  # 至少有一个成功

    @pytest.mark.asyncio
    async def test_parameter_validation_real(
        self, db_session, test_user, test_subscription
    ):
        """测试参数验证 - 真实验证逻辑"""

        # 测试无效模型
        with pytest.raises(VideoServiceError) as exc_info:
            await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="无效模型测试",
                model="INVALID_MODEL"
            )
        assert "不支持的模型" in str(exc_info.value)

        # 测试无效时长
        with pytest.raises(VideoServiceError) as exc_info:
            await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="无效时长测试",
                model="I2V-01-live",
                duration=10  # 此模型只支持6秒
            )
        assert "参数验证失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_duplicate_task_prevention_real(
        self, db_session, test_user, test_subscription
    ):
        """测试重复任务防护 - 真实数据库查重"""

        with patch(
            'app.tasks.video_tasks.process_video_generation_task.delay'
        ):
            # 创建第一个任务
            await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="重复测试",
                model="MiniMax-Hailuo-02"
            )

            # 尝试创建相同任务
            with pytest.raises(VideoServiceError) as exc_info:
                await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="重复测试",
                    model="MiniMax-Hailuo-02"
                )

            assert "存在相同的进行中任务" in str(exc_info.value)

    def test_credit_calculation_accuracy_real(self):
        """测试积分计算准确性 - 真实计算逻辑"""
        from app.utils.credit_calculator import CreditCalculator

        # 测试各种配置的积分计算
        test_cases = [
            {
                "model": "MiniMax-Hailuo-02",
                "duration": 6,
                "resolution": "768P",
                "expected": 30
            },
            {
                "model": "MiniMax-Hailuo-02",
                "duration": 10,
                "resolution": "768P",
                "expected": 60
            },
            {
                "model": "T2V-01-Director",
                "duration": 6,
                "resolution": "720P",
                "expected": 30
            }
        ]

        for case in test_cases:
            result = CreditCalculator.calculate_credits(
                model=case["model"],
                duration=case["duration"],
                resolution=case["resolution"]
            )
            assert result["credits"] == case["expected"]
