"""
MiniMax API集成测试（清理版本）
测试所有4种模型的API调用和响应验证
"""

import pytest
from unittest.mock import Mock, patch, AsyncMock
import httpx

from app.services.minimax_service import MiniMaxService, MiniMaxError


class TestMiniMaxAPIIntegration:
    """MiniMax API集成测试类"""

    def setup_method(self):
        """测试前设置"""
        # Mock API密钥以便测试
        with patch("app.config.settings.MINIMAX_API_KEY", "test_api_key"):
            self.service = MiniMaxService()

    @pytest.mark.asyncio
    async def test_text_to_video_success(self):
        """测试文本转视频任务创建成功"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "task_id": "test_task_12345",
            "base_resp": {"status_code": 0, "status_msg": "success"},
        }
        mock_response.text = '{"task_id": "test_task_12345"}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            result = await self.service.create_text_to_video_task(
                prompt="测试视频生成",
                model="MiniMax-Hailuo-02",
                duration=6,
                resolution="768P",
            )

            assert result["task_id"] == "test_task_12345"
            assert result["status"] == "submitted"

    @pytest.mark.asyncio
    async def test_all_models_support(self):
        """测试所有4种模型的支持"""
        models = [
            "MiniMax-Hailuo-02",
            "T2V-01-Director",
            "I2V-01-Director",
            "I2V-01-live",
        ]

        for model in models:
            mock_response = Mock()
            mock_response.status_code = 200
            mock_response.json.return_value = {
                "task_id": f"test_{model}",
                "base_resp": {"status_code": 0, "status_msg": "success"},
            }
            mock_response.text = f'{{"task_id": "test_{model}"}}'

            with patch("httpx.AsyncClient") as mock_client:
                mock_client.return_value.__aenter__.return_value.post = (
                    AsyncMock(return_value=mock_response)
                )

                result = await self.service.create_text_to_video_task(
                    prompt=f"测试{model}模型",
                    model=model,
                    duration=6,
                    resolution="720P",
                )

                assert result["task_id"] == f"test_{model}"

    @pytest.mark.asyncio
    async def test_image_to_video_success(self):
        """测试图像转视频任务创建成功"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "task_id": "test_i2v_12345",
            "base_resp": {"status_code": 0, "status_msg": "success"},
        }
        mock_response.text = '{"task_id": "test_i2v_12345"}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                return_value=mock_response
            )

            result = await self.service.create_image_to_video_task(
                image_url="https://example.com/test.jpg",
                prompt="图像转视频测试",
                model="I2V-01-Director",
            )

            assert result["task_id"] == "test_i2v_12345"

    @pytest.mark.asyncio
    async def test_task_status_query(self):
        """测试任务状态查询"""
        mock_response = Mock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "task_id": "test_task_12345",
            "status": "Success",
            "file_id": "test_file_67890",
            "base_resp": {"status_code": 0, "status_msg": "success"},
        }
        mock_response.text = '{"status": "Success"}'

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(
                return_value=mock_response
            )

            result = await self.service.query_task_status("test_task_12345")

            assert result["status"] == "Success"
            assert result["file_id"] == "test_file_67890"

    @pytest.mark.asyncio
    async def test_error_codes_handling(self):
        """测试错误码处理"""
        error_cases = [
            (1004, "提示词内容违规"),
            (1008, "余额不足"),
            (1026, "请求频率过高"),
            (596, "账户被暂停使用"),
        ]

        for error_code, expected_msg in error_cases:
            mock_response = Mock()
            mock_response.status_code = error_code
            mock_response.json.return_value = {
                "base_resp": {
                    "status_code": error_code,
                    "status_msg": expected_msg,
                }
            }
            mock_response.text = f'{{"error": "{error_code}"}}'

            with patch("httpx.AsyncClient") as mock_client:
                mock_client.return_value.__aenter__.return_value.post = (
                    AsyncMock(return_value=mock_response)
                )

                with pytest.raises(MiniMaxError) as exc_info:
                    await self.service.create_text_to_video_task(
                        prompt="错误测试", model="MiniMax-Hailuo-02"
                    )

                assert exc_info.value.status_code == error_code

    @pytest.mark.asyncio
    async def test_network_timeout(self):
        """测试网络超时处理"""
        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.post = AsyncMock(
                side_effect=httpx.TimeoutException("Timeout")
            )

            with pytest.raises(MiniMaxError) as exc_info:
                await self.service.create_text_to_video_task(
                    prompt="超时测试", model="MiniMax-Hailuo-02"
                )

            assert "调用失败" in str(exc_info.value)

    @pytest.mark.asyncio
    async def test_file_download(self):
        """测试文件下载"""
        mock_url_response = Mock()
        mock_url_response.status_code = 200
        mock_url_response.json.return_value = {
            "file": {"download_url": "https://example.com/video.mp4"},
            "base_resp": {"status_code": 0, "status_msg": "success"},
        }

        mock_video_data = b"fake_video_data"
        mock_download_response = Mock()
        mock_download_response.status_code = 200
        mock_download_response.content = mock_video_data

        with patch("httpx.AsyncClient") as mock_client:
            mock_client.return_value.__aenter__.return_value.get = AsyncMock(
                side_effect=[mock_url_response, mock_download_response]
            )

            result = await self.service.download_video_file(
                file_id="test_file_id"
            )

            assert result == mock_video_data

    @pytest.mark.asyncio
    async def test_credit_calculation(self):
        """测试积分计算"""
        # 标准配置 - 30积分
        result = self.service.calculate_required_credits(
            model="MiniMax-Hailuo-02", duration=6, resolution="768P"
        )
        assert result["credits"] == 30

        # 高级配置 - 60积分 (6秒1080P)
        result = self.service.calculate_required_credits(
            model="MiniMax-Hailuo-02", duration=6, resolution="1080P"
        )
        assert result["credits"] == 60

        # 高级配置 - 60积分 (10秒768P)
        result = self.service.calculate_required_credits(
            model="MiniMax-Hailuo-02", duration=10, resolution="768P"
        )
        assert result["credits"] == 60

    def test_retry_mechanism(self):
        """测试重试机制"""
        # 可重试错误
        retryable_codes = [429, 502, 504, 1026, 1027]
        for code in retryable_codes:
            assert self.service._should_retry(code) is True

        # 不可重试错误
        non_retryable_codes = [1004, 1008, 596, 422]
        for code in non_retryable_codes:
            assert self.service._should_retry(code) is False

    def test_parameter_validation(self):
        """测试参数验证"""
        # 有效参数
        result = self.service.validate_video_parameters(
            model="MiniMax-Hailuo-02", duration=6, resolution="768P"
        )
        assert result["valid"] is True

        # 无效参数
        result = self.service.validate_video_parameters(
            model="I2V-01-live",
            duration=10,  # 此模型只支持6秒
            resolution="720P",
        )
        assert result["valid"] is False

    def test_service_health_detection(self):
        """测试服务健康检测"""
        # 健康状态
        healthy_response = {
            "base_resp": {"status_code": 0, "status_msg": "success"}
        }
        assert self.service._detect_service_health(healthy_response) is True

        # 不健康状态
        unhealthy_response = {"error_code": 1008}
        assert self.service._detect_service_health(unhealthy_response) is False
