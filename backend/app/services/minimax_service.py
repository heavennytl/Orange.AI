import time
import asyncio
from typing import Optional, Dict, Any, List
import httpx

from app.config import settings
from app.utils.logger import logger
from app.utils.camera_movements import (
    format_camera_movements_for_prompt,
    validate_camera_movements,
)


class MiniMaxError(Exception):
    """MiniMax API相关异常"""

    def __init__(self, message: str, status_code: Optional[int] = None):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class MiniMaxService:
    """MiniMax API服务类"""

    def __init__(self):
        """初始化MiniMax服务"""
        self.api_key = settings.MINIMAX_API_KEY
        self.group_id = settings.MINIMAX_GROUP_ID
        self.base_url = settings.MINIMAX_BASE_URL or "https://api.minimax.chat"

        # 请求超时配置
        self.timeout = 30.0

        # API端点
        self.endpoints = {
            "text_to_video": f"{self.base_url}/v1/video_generation",
            "query_video": f"{self.base_url}/v1/query/video_generation",
        }

        # 支持的模型配置
        self.supported_models = {
            "video-01": {
                "supports_camera_movement": True,
                "max_duration": 6,
                "default_duration": 6,
            },
            "MiniMax-Hailuo-02": {
                "supports_camera_movement": True,
                "max_duration": 10,
                "default_duration": 6,
            },
            "T2V-01-Director": {
                "supports_camera_movement": True,
                "max_duration": 10,
                "default_duration": 6,
            },
            "I2V-01-Director": {
                "supports_camera_movement": True,
                "max_duration": 10,
                "default_duration": 6,
            },
        }

    def _get_headers(self) -> Dict[str, str]:
        """获取API请求头

        Returns:
            包含认证信息的请求头
        """
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    def _validate_api_config(self):
        """验证API配置"""
        if not self.api_key:
            raise MiniMaxError("MiniMax API密钥未配置")
        if not self.group_id:
            raise MiniMaxError("MiniMax Group ID未配置")

    def _build_video_payload(
        self,
        prompt: str,
        model: str = "video-01",
        duration: int = 6,
        resolution: str = "720p",
        camera_movements: Optional[List[str]] = None,
        prompt_optimizer: bool = True,
        image_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        """构建视频生成请求载荷

        Args:
            prompt: 视频描述文本
            model: 使用的模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率
            camera_movements: 运镜方式列表
            prompt_optimizer: 是否启用提示词优化
            image_url: 图像URL（图像转视频时使用）

        Returns:
            API请求载荷
        """
        # 验证模型
        if model not in self.supported_models:
            logger.warning(f"使用未知模型: {model}")

        # 处理运镜方式
        formatted_prompt = prompt
        if camera_movements:
            # 验证运镜方式
            validation = validate_camera_movements(camera_movements)
            if not validation["valid"]:
                raise MiniMaxError(f"运镜方式验证失败: {validation['errors']}")

            # 检查模型是否支持运镜
            model_config = self.supported_models.get(model, {})
            if not model_config.get("supports_camera_movement", False):
                logger.warning(f"模型 {model} 可能不支持运镜功能")

            # 格式化运镜提示词
            camera_prompt = format_camera_movements_for_prompt(
                camera_movements
            )
            if camera_prompt:
                formatted_prompt = f"{prompt} {camera_prompt}"

        payload = {
            "group_id": self.group_id,
            "model": model,
            "prompt": formatted_prompt,
            "video_setting": {
                "video_duration": duration,
                "video_aspect_ratio": "16:9",
                "video_quality": resolution,
                "fps": 25,
                "seed": -1,
            },
            "prompt_optimizer": prompt_optimizer,
        }

        # 添加图像URL（图像转视频）
        if image_url:
            payload["first_frame_image"] = image_url

        return payload

    async def create_text_to_video_task(
        self,
        prompt: str,
        model: str = "video-01",
        duration: int = 6,
        resolution: str = "720p",
        camera_movements: Optional[List[str]] = None,
        prompt_optimizer: bool = True,
    ) -> Dict[str, Any]:
        """创建文本转视频任务

        Args:
            prompt: 视频描述文本
            model: 使用的模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率
            camera_movements: 运镜方式列表
            prompt_optimizer: 是否启用提示词优化

        Returns:
            API响应数据

        Raises:
            MiniMaxError: API调用失败时抛出
        """
        self._validate_api_config()

        payload = self._build_video_payload(
            prompt=prompt,
            model=model,
            duration=duration,
            resolution=resolution,
            camera_movements=camera_movements,
            prompt_optimizer=prompt_optimizer,
        )

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(
                    f"创建文本转视频任务 - 模型: {model}, 运镜: {camera_movements}"
                )

                response = await client.post(
                    self.endpoints["text_to_video"],
                    headers=self._get_headers(),
                    json=payload,
                )

                response.raise_for_status()
                data = response.json()

                if data.get("success", False):
                    task_id = data.get("task_id")
                    logger.info(f"文本转视频任务创建成功: {task_id}")
                    return data
                else:
                    error_msg = data.get("message", "未知错误")
                    raise MiniMaxError(f"任务创建失败: {error_msg}")

        except httpx.HTTPStatusError as e:
            error_msg = f"MiniMax API错误: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg += f" - {error_detail.get('message', '未知错误')}"
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except Exception as e:
            error_msg = f"MiniMax API调用失败: {str(e)}"
            logger.error(error_msg)
            raise MiniMaxError(error_msg)

    async def create_image_to_video_task(
        self,
        image_url: str,
        prompt: str = "",
        model: str = "I2V-01-Director",
        duration: int = 6,
        resolution: str = "720p",
        camera_movements: Optional[List[str]] = None,
        prompt_optimizer: bool = True,
    ) -> Dict[str, Any]:
        """创建图像转视频任务

        Args:
            image_url: 输入图像URL
            prompt: 可选的描述文本
            model: 使用的模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率
            camera_movements: 运镜方式列表
            prompt_optimizer: 是否启用提示词优化

        Returns:
            API响应数据

        Raises:
            MiniMaxError: API调用失败时抛出
        """
        self._validate_api_config()

        if not image_url:
            raise MiniMaxError("图像URL不能为空")

        payload = self._build_video_payload(
            prompt=prompt,
            model=model,
            duration=duration,
            resolution=resolution,
            camera_movements=camera_movements,
            prompt_optimizer=prompt_optimizer,
            image_url=image_url,
        )

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(
                    f"创建图像转视频任务 - 模型: {model}, 运镜: {camera_movements}"
                )

                response = await client.post(
                    self.endpoints["text_to_video"],
                    headers=self._get_headers(),
                    json=payload,
                )

                response.raise_for_status()
                data = response.json()

                if data.get("success", False):
                    task_id = data.get("task_id")
                    logger.info(f"图像转视频任务创建成功: {task_id}")
                    return data
                else:
                    error_msg = data.get("message", "未知错误")
                    raise MiniMaxError(f"任务创建失败: {error_msg}")

        except httpx.HTTPStatusError as e:
            error_msg = f"MiniMax API错误: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg += f" - {error_detail.get('message', '未知错误')}"
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except Exception as e:
            error_msg = f"MiniMax API调用失败: {str(e)}"
            logger.error(error_msg)
            raise MiniMaxError(error_msg)

    async def query_task_status(self, task_id: str) -> Dict[str, Any]:
        """查询任务状态

        Args:
            task_id: 任务ID

        Returns:
            任务状态信息

        Raises:
            MiniMaxError: API调用失败时抛出
        """
        self._validate_api_config()

        if not task_id:
            raise MiniMaxError("任务ID不能为空")

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    f"{self.endpoints['query_video']}?task_id={task_id}",
                    headers=self._get_headers(),
                )

                response.raise_for_status()
                data = response.json()

                logger.debug(
                    f"任务状态查询成功: {task_id} - {data.get('status')}"
                )
                return data

        except httpx.HTTPStatusError as e:
            error_msg = f"查询任务状态失败: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg += f" - {error_detail.get('message', '未知错误')}"
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except Exception as e:
            error_msg = f"查询任务状态失败: {str(e)}"
            logger.error(error_msg)
            raise MiniMaxError(error_msg)

    async def download_video_file(self, file_url: str) -> bytes:
        """下载生成的视频文件

        Args:
            file_url: 视频文件URL

        Returns:
            视频文件内容

        Raises:
            MiniMaxError: 下载失败时抛出
        """
        if not file_url:
            raise MiniMaxError("文件URL不能为空")

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.get(file_url)
                response.raise_for_status()

                logger.info(f"视频文件下载成功: {file_url}")
                return response.content

        except Exception as e:
            error_msg = f"视频文件下载失败: {str(e)}"
            logger.error(error_msg)
            raise MiniMaxError(error_msg)

    async def wait_for_completion(
        self,
        task_id: str,
        max_wait_time: int = 600,
        poll_interval: int = 10,
    ) -> Dict[str, Any]:
        """等待任务完成

        Args:
            task_id: 任务ID
            max_wait_time: 最大等待时间(秒)
            poll_interval: 轮询间隔(秒)

        Returns:
            最终任务状态

        Raises:
            MiniMaxError: 任务失败或超时时抛出
        """
        start_time = time.time()

        while time.time() - start_time < max_wait_time:
            status_data = await self.query_task_status(task_id)
            status = status_data.get("status")

            if status == "Success":
                logger.info(f"任务完成: {task_id}")
                return status_data
            elif status == "Fail":
                error_msg = f"任务失败: {task_id}"
                if "error_message" in status_data:
                    error_msg += f" - {status_data['error_message']}"
                logger.error(error_msg)
                raise MiniMaxError(error_msg)
            elif status in ["Preparing", "Queueing", "Processing"]:
                logger.info(f"任务进行中: {task_id} - {status}")
                await asyncio.sleep(poll_interval)
            else:
                logger.warning(f"未知任务状态: {task_id} - {status}")
                await asyncio.sleep(poll_interval)

        # 超时
        error_msg = f"任务等待超时: {task_id}"
        logger.error(error_msg)
        raise MiniMaxError(error_msg)

    def get_supported_models(self) -> Dict[str, Dict[str, Any]]:
        """获取支持的模型列表"""
        return self.supported_models.copy()

    def is_model_supported(self, model: str) -> bool:
        """检查模型是否受支持"""
        return model in self.supported_models


# 创建全局服务实例
minimax_service = MiniMaxService()
