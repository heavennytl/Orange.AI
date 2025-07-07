"""
异常场景测试（清理版本）
测试网络超时、API限流、任务重试等异常情况的处理
"""

import pytest
from unittest.mock import Mock, patch, AsyncMock
import httpx

from app.services.minimax_service import MiniMaxService, MiniMaxError
from app.services.video_service import VideoService, VideoServiceError
from app.tasks.video_tasks import should_retry_error, get_retry_delay


class TestExceptionScenarios:
    """异常场景测试类"""

    def setup_method(self):
        """测试前设置"""
        # 直接Mock API密钥验证
        with patch.object(MiniMaxService, "_validate_api_config"):
            self.minimax_service = MiniMaxService()
            # 设置必要的属性
            self.minimax_service.api_key = "test_api_key"
            self.minimax_service.base_url = "https://api.minimax.chat"
        self.video_service = VideoService()

    @pytest.mark.asyncio
    async def test_network_timeout(self):
        """测试网络超时处理"""
        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                side_effect=httpx.TimeoutException("Timeout")
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="网络超时测试", model="MiniMax-Hailuo-02"
                )

            assert "调用失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_connection_error(self):
        """测试网络连接错误"""
        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                side_effect=httpx.ConnectError("Connection failed")
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="连接错误测试", model="MiniMax-Hailuo-02"
                )

            assert "调用失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_api_rate_limiting(self):
        """测试API限流处理"""
        mock_response = Mock()
        mock_response.status_code = 429
        mock_response.json.return_value = {
            "base_resp": {"status_code": 429, "status_msg": "请求频率限制"}
        }
        mock_response.text = '{"base_resp": {"status_code": 429}}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="限流测试", model="MiniMax-Hailuo-02"
                )

            assert exc_info.value.status_code == 429

    @pytest.mark.asyncio
    async def test_service_unavailable(self):
        """测试API服务不可用"""
        mock_response = Mock()
        mock_response.status_code = 502
        mock_response.json.return_value = {
            "base_resp": {"status_code": 502, "status_msg": "服务器繁忙"}
        }
        mock_response.text = '{"base_resp": {"status_code": 502}}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="服务不可用测试", model="MiniMax-Hailuo-02"
                )

            assert exc_info.value.status_code == 502

    @pytest.mark.asyncio
    async def test_insufficient_balance(self):
        """测试余额不足处理"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "base_resp": {"status_code": 1008, "status_msg": "余额不足"}
        }
        mock_response.text = '{"base_resp": {"status_code": 1008}}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="余额不足测试", model="MiniMax-Hailuo-02"
                )

            assert "余额不足" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_content_moderation_failure(self):
        """测试内容审核失败"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "base_resp": {"status_code": 1004, "status_msg": "提示词内容违规"}
        }
        mock_response.text = '{"base_resp": {"status_code": 1004}}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="违规内容测试", model="MiniMax-Hailuo-02"
                )

            assert "内容违规" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_account_suspended(self):
        """测试账户暂停处理"""
        mock_response = Mock()
        mock_response.status_code = 596
        mock_response.json.return_value = {
            "base_resp": {"status_code": 596, "status_msg": "账户被暂停使用"}
        }
        mock_response.text = '{"base_resp": {"status_code": 596}}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="账户暂停测试", model="MiniMax-Hailuo-02"
                )

            assert exc_info.value.status_code == 596

    @pytest.mark.asyncio
    async def test_invalid_response_format(self):
        """测试响应格式错误"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.side_effect = ValueError("Invalid JSON")
        mock_response.text = "Invalid JSON response"

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="无效响应测试", model="MiniMax-Hailuo-02"
                )

            assert "响应格式错误" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_missing_task_id(self):
        """测试响应中缺少task_id"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "base_resp": {"status_code": 0, "status_msg": "success"}
            # 缺少task_id字段
        }
        mock_response.text = '{"base_resp": {"status_code": 0}}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.create_text_to_video_task(
                    prompt="缺少任务ID测试", model="MiniMax-Hailuo-02"
                )

            assert "任务创建失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_file_download_failure(self):
        """测试文件下载失败"""
        mock_url_response = Mock()
        mock_url_response.status_code = 200
        mock_url_response.json.return_value = {
            "file": {"download_url": "https://example.com/video.mp4"},
            "base_resp": {"status_code": 0, "status_msg": "success"},
        }

        # 模拟文件下载失败
        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(
                side_effect=[
                    mock_url_response,  # 第一次调用获取URL成功
                    httpx.ConnectError("Download failed"),  # 第二次下载失败
                ]
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.minimax_service.download_video_file(
                    file_id="test_file_id"
                )

            assert "下载失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_user_not_found(self, db_session):
        """测试用户不存在的情况"""
        with pytest.raises(VideoServiceError) as exc_info:
            await self.video_service.create_video_task(
                db=db_session,
                user_id=99999,  # 不存在的用户ID
                task_type="text_to_video",
                prompt="用户不存在测试",
                model="MiniMax-Hailuo-02",
            )

        assert "用户不存在" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_invalid_parameters(
        self, db_session, test_user, test_subscription
    ):
        """测试无效参数的情况"""
        # 测试无效的模型和时长组合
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

    def test_retry_mechanism(self):
        """测试重试机制逻辑"""
        # 测试应该重试的错误
        retryable_errors = [
            MiniMaxError("Rate limit", 429),
            MiniMaxError("Server error", 502),
            MiniMaxError("Gateway timeout", 504),
            MiniMaxError("Service unavailable", 1027),
            MiniMaxError("Too many requests", 1026),
        ]

        for error in retryable_errors:
            assert should_retry_error(error) is True

        # 测试不应该重试的错误
        non_retryable_errors = [
            MiniMaxError("Content violation", 1004),
            MiniMaxError("Insufficient balance", 1008),
            MiniMaxError("Account suspended", 596),
            MiniMaxError("Authentication failed", 401),
        ]

        for error in non_retryable_errors:
            assert should_retry_error(error) is False

    def test_retry_delay_calculation(self):
        """测试重试延迟计算"""
        # 测试指数退避
        delay1 = get_retry_delay(MiniMaxError("Test", 429), 0)
        delay2 = get_retry_delay(MiniMaxError("Test", 429), 1)
        delay3 = get_retry_delay(MiniMaxError("Test", 429), 2)

        assert delay1 < delay2 < delay3
        assert delay1 >= 60  # 429错误最小延迟60秒
        assert delay3 <= 300  # 最大延迟300秒

    def test_service_health_detection(self):
        """测试服务健康状态检测"""
        # 健康状态
        healthy_response = {
            "base_resp": {"status_code": 0, "status_msg": "success"}
        }
        assert (
            self.minimax_service._detect_service_health(healthy_response)
            is True
        )

        # 不健康状态
        unhealthy_cases = [
            {"error_code": 1008},  # 余额不足
            {"error_code": 596},  # 账户暂停
            {"error_code": 422},  # 审核不通过
            {"error_code": 1026},  # 限流
            {"error_code": 1027},  # 服务不可用
        ]

        for case in unhealthy_cases:
            assert self.minimax_service._detect_service_health(case) is False
