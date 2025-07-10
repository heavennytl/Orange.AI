"""
端到端视频生成测试
测试完整的视频生成流程
"""

import pytest
from unittest.mock import patch, Mock

from app.services.video_service import VideoService, VideoServiceError
from app.services.minimax_service import MiniMaxError


class TestVideoGenerationE2E:
    """端到端视频生成测试类"""

    def setup_method(self):
        """测试前设置"""
        self.video_service = VideoService()

    @pytest.mark.asyncio
    async def test_create_video_task_success(
        self, db_session, test_user, test_subscription
    ):
        """测试视频任务创建成功"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="测试视频生成",
                model="MiniMax-Hailuo-02",
                duration=6,
                resolution="768P",
            )

            # 验证任务创建成功
            assert task is not None
            assert getattr(task, "credits_consumed") == 30
            assert getattr(task, "prompt") == "测试视频生成"
            assert getattr(task, "model") == "MiniMax-Hailuo-02"

            # 验证异步任务被调用但没有真实执行
            mock_delay.assert_called_once()

    @pytest.mark.asyncio
    async def test_different_credit_configurations(
        self, db_session, test_user, test_subscription
    ):
        """测试不同积分配置"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            # 标准配置 - 30积分
            task1 = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="标准配置测试",
                model="MiniMax-Hailuo-02",
                duration=6,
                resolution="768P",
            )
            assert getattr(task1, "credits_consumed") == 30

            # 高级配置 - 60积分 (10秒只支持768P)
            task2 = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="高级配置测试",
                model="MiniMax-Hailuo-02",
                duration=10,
                resolution="768P",
            )
            assert getattr(task2, "credits_consumed") == 60

            # 验证异步任务被调用但没有真实执行
            assert mock_delay.call_count == 2

    @pytest.mark.asyncio
    async def test_image_to_video_task(
        self, db_session, test_user, test_subscription
    ):
        """测试图像转视频任务"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="image_to_video",
                prompt="图像转视频测试",
                model="I2V-01-Director",
                duration=6,
                resolution="720P",
                first_frame_image_url="https://example.com/test.jpg",
            )

            assert task is not None
            assert getattr(task, "task_type") == "image_to_video"
            assert (
                getattr(task, "first_frame_image_url")
                == "https://example.com/test.jpg"
            )

            # 验证异步任务被调用但没有真实执行
            mock_delay.assert_called_once()

    @pytest.mark.asyncio
    async def test_queue_limit(self, db_session, test_user, test_subscription):
        """测试队列限制"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            # 创建多个任务达到队列限制（5个）
            tasks = []
            for i in range(5):
                task = await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt=f"队列测试 {i+1}",
                    model="MiniMax-Hailuo-02",
                )
                tasks.append(task)

            assert len(tasks) == 5

            # 验证异步任务被调用但没有真实执行
            assert mock_delay.call_count == 5

            # 尝试创建第6个任务，应该失败
            with pytest.raises(VideoServiceError) as exc_info:
                await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="超出队列限制",
                    model="MiniMax-Hailuo-02",
                )

            assert "排队任务过多" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_minimax_api_call_success(
        self, db_session, test_user, test_subscription
    ):
        """测试MiniMax API调用成功"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="API调用测试",
                model="MiniMax-Hailuo-02",
            )

            # Mock MiniMax API调用
            with patch(
                "app.services.minimax_service.MiniMaxService."
                "create_text_to_video_task"
            ) as mock_api:
                mock_api.return_value = {
                    "task_id": "test_minimax_id",
                    "status": "submitted",
                }

                success = await self.video_service.submit_to_minimax(
                    db_session, task
                )

                assert bool(success) is True
                mock_api.assert_called_once()

    @pytest.mark.asyncio
    async def test_minimax_api_call_failure(
        self, db_session, test_user, test_subscription
    ):
        """测试MiniMax API调用失败"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            task = await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="API失败测试",
                model="MiniMax-Hailuo-02",
            )

            # Mock MiniMax API调用失败
            with patch(
                "app.services.minimax_service.MiniMaxService."
                "create_text_to_video_task"
            ) as mock_api:
                mock_api.side_effect = MiniMaxError("API调用失败", 500)

                success = await self.video_service.submit_to_minimax(
                    db_session, task
                )

                assert bool(success) is False

    @pytest.mark.asyncio
    async def test_user_not_found(self, db_session):
        """测试用户不存在"""
        with pytest.raises(VideoServiceError) as exc_info:
            await self.video_service.create_video_task(
                db=db_session,
                user_id=99999,
                task_type="text_to_video",
                prompt="用户不存在测试",
                model="MiniMax-Hailuo-02",
            )

        assert "用户不存在" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_invalid_parameters(
        self, db_session, test_user, test_subscription
    ):
        """测试无效参数"""
        with pytest.raises(VideoServiceError) as exc_info:
            await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="无效参数测试",
                model="I2V-01-live",
                duration=10,  # 此模型只支持6秒
                resolution="720P",
            )

        assert "参数验证失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_duplicate_task_prevention(
        self, db_session, test_user, test_subscription
    ):
        """测试重复任务防护"""
        # 🔥 关键修复：Mock异步任务，防止真实API调用
        with patch(
            "app.services.video_service.process_video_generation_task.delay"
        ) as mock_delay:
            mock_delay.return_value = Mock(id="mock_task_id")

            # 创建第一个任务
            await self.video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="重复测试",
                model="MiniMax-Hailuo-02",
            )

            # 尝试创建相同任务
            with pytest.raises(VideoServiceError) as exc_info:
                await self.video_service.create_video_task(
                    db=db_session,
                    user_id=test_user.id,
                    task_type="text_to_video",
                    prompt="重复测试",
                    model="MiniMax-Hailuo-02",
                )

            assert "存在相同的进行中任务" in str(exc_info.value)

    def test_user_statistics(self, db_session, test_user):
        """测试用户统计"""
        stats = self.video_service.get_user_stats(db_session, test_user.id)

        assert isinstance(stats, dict)
        assert "total_tasks" in stats
        assert "completed" in stats or "success" in stats
        assert "failed" in stats
