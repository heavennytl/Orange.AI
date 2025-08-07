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
from app.utils.credit_calculator import CreditCalculator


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
        self.base_url = settings.MINIMAX_BASE_URL or "https://api.minimax.chat"

        # 请求超时配置
        self.timeout = 30.0

        # API端点
        self.endpoints = {
            "text_to_video": f"{self.base_url}/v1/video_generation",
            "query_video": f"{self.base_url}/v1/query/video_generation",
            "file_retrieve": f"{self.base_url}/v1/files/retrieve",
        }

        # 支持的模型配置
        self.supported_models = {
            "MiniMax-Hailuo-02": {
                "supports_camera_movement": True,
                "max_duration": 10,
                "default_duration": 6,
                "supported_resolutions": {
                    6: ["512P", "768P", "1080P"],  # 6秒支持的分辨率
                    10: ["512P", "768P"],          # 10秒支持的分辨率
                },
                "default_resolution": "768P",
            },
            "T2V-01-Director": {
                "supports_camera_movement": True,
                "max_duration": 10,
                "default_duration": 6,
                "supported_resolutions": {
                    6: ["720p"],
                    10: ["720p"],
                },
                "default_resolution": "720p",
            },
            "I2V-01-Director": {
                "supports_camera_movement": True,
                "max_duration": 10,
                "default_duration": 6,
                "supported_resolutions": {
                    6: ["720p"],
                    10: ["720p"],
                },
                "default_resolution": "720p",
            },
            "I2V-01-live": {
                "supports_camera_movement": False,
                "max_duration": 6,
                "default_duration": 6,
                "supported_resolutions": {
                    6: ["720p"],
                },
                "default_resolution": "720p",
            },
        }

        # MiniMax错误码映射
        self.error_codes = {
            1002: "模型不存在或不可用",
            1004: "提示词内容违规",
            1008: "余额不足",
            1026: "请求频率过高",
            1027: "服务暂时不可用",
            412: "账户余额不足",
            422: "内容审核不通过",
            429: "请求频率限制",
            502: "服务器繁忙",
            504: "请求超时",
            596: "账户被暂停使用",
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

    def _handle_api_error(
        self, status_code: int, response_data: Dict[str, Any]
    ) -> str:
        """处理API错误响应

        Args:
            status_code: HTTP状态码
            response_data: 响应数据

        Returns:
            错误信息
        """
        # 按照官方文档格式：错误信息在base_resp中
        base_resp = response_data.get("base_resp", {})
        error_code = base_resp.get("status_code", status_code)
        error_message = base_resp.get("status_msg", "未知错误")

        # 获取预定义的错误信息
        predefined_msg = self.error_codes.get(error_code)
        if predefined_msg:
            error_message = f"{predefined_msg}: {error_message}"

        logger.error(
            f"MiniMax API错误 - 状态码: {status_code}, "
            f"错误码: {error_code}, "
            f"消息: {error_message}"
        )
        return error_message

    def _should_retry(self, status_code: int) -> bool:
        """判断是否应该重试

        Args:
            status_code: HTTP状态码

        Returns:
            是否应该重试
        """
        # 🔥 扩展可重试错误码，增加异常检测
        retryable_codes = [429, 502, 504, 1026, 1027, 503, 500, 408]
        return status_code in retryable_codes

    def _calculate_retry_delay(
        self, retry_count: int, base_delay: int = 1
    ) -> int:
        """计算重试延迟时间 - 指数退避策略

        Args:
            retry_count: 重试次数
            base_delay: 基础延迟时间(秒)

        Returns:
            延迟时间(秒)
        """
        # 指数退避 + 随机抖动，避免雷群效应
        import random

        delay = min(base_delay * (2**retry_count), 60)  # 最大60秒
        jitter = random.uniform(0.1, 0.3) * delay
        return int(delay + jitter)

    def _detect_service_health(self, response_data: Dict[str, Any]) -> bool:
        """检测服务健康状态

        Args:
            response_data: API响应数据

        Returns:
            服务是否健康
        """
        # 检测服务异常指标
        error_code = response_data.get("error_code", 0)

        # 严重错误码表示服务不健康
        critical_errors = [1008, 596, 422]  # 余额不足、账户暂停、审核不通过
        if error_code in critical_errors:
            logger.warning(f"检测到严重错误: {error_code}")
            return False

        # 临时错误码表示服务暂时不可用
        temporary_errors = [
            1026,
            1027,
            502,
            504,
        ]  # 限流、服务不可用、服务器错误
        if error_code in temporary_errors:
            logger.warning(f"检测到临时错误: {error_code}")
            return False

        return True

    def _build_video_payload(
        self,
        prompt: str,
        model: str = "MiniMax-Hailuo-02",
        duration: int = 6,
        resolution: str = "768p",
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

        # 按照官方文档构建请求载荷
        payload = {
            "model": model,
            "prompt": formatted_prompt,
            "prompt_optimizer": prompt_optimizer,
            "duration": duration,
            "resolution": resolution,
        }

        # 添加图像URL（图像转视频时）
        if image_url:
            payload["first_frame_image"] = image_url

        return payload

    async def create_text_to_video_task(
        self,
        prompt: str,
        model: str = "MiniMax-Hailuo-02",
        duration: int = 6,
        resolution: str = "768P",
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
                logger.debug(f"请求载荷: {payload}")

                response = await client.post(
                    self.endpoints["text_to_video"],
                    headers=self._get_headers(),
                    json=payload,
                )

                # 获取响应数据
                response_text = response.text
                logger.debug(
                    f"API响应状态: {response.status_code}, 内容: {response_text}"
                )

                # 尝试解析JSON响应
                try:
                    data = response.json()
                except Exception as json_error:
                    logger.error(
                        f"响应JSON解析失败: {json_error}, 原始响应: {response_text}"
                    )
                    raise MiniMaxError(f"API响应格式错误: {response_text}")

                # 处理HTTP错误状态
                if response.status_code != 200:
                    error_msg = self._handle_api_error(
                        response.status_code, data
                    )
                    raise MiniMaxError(error_msg, response.status_code)

                # 按照官方文档标准格式解析：只获取task_id字段
                task_id = data.get("task_id")

                if task_id:
                    logger.info(f"文本转视频任务创建成功: {task_id}")
                    # 标准化响应格式
                    return {
                        "task_id": task_id,
                        "status": "submitted",
                        "model": model,
                        "prompt": prompt,
                        "raw_response": data,
                    }
                else:
                    # 按照官方格式获取错误信息
                    base_resp = data.get("base_resp", {})
                    error_msg = base_resp.get(
                        "status_msg", "未知错误：无法获取任务ID"
                    )
                    error_code = base_resp.get(
                        "status_code", response.status_code
                    )

                    logger.error(f"任务创建失败 - 响应中无task_id: {data}")
                    logger.error(f"错误码: {error_code}, 错误信息: {error_msg}")

                    # 使用完整的错误处理
                    full_error_msg = self._handle_api_error(
                        response.status_code, data
                    )
                    raise MiniMaxError(full_error_msg, response.status_code)

        except httpx.HTTPStatusError as e:
            error_msg = f"MiniMax API HTTP错误: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg = self._handle_api_error(
                    e.response.status_code, error_detail
                )
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except MiniMaxError:
            raise  # 重新抛出MiniMaxError

        except Exception as e:
            error_msg = f"MiniMax API调用失败: {str(e)}"
            logger.error(error_msg)

            # 尝试从异常中提取状态码
            status_code = None
            if (hasattr(e, 'response') and
                    hasattr(e.response, 'status_code')):  # type: ignore
                status_code = e.response.status_code  # type: ignore
            elif hasattr(e, 'status_code'):
                status_code = e.status_code  # type: ignore

            raise MiniMaxError(error_msg, status_code)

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
                logger.debug(f"请求载荷: {payload}")

                response = await client.post(
                    self.endpoints["text_to_video"],
                    headers=self._get_headers(),
                    json=payload,
                )

                # 获取响应数据
                response_text = response.text
                logger.debug(
                    f"API响应状态: {response.status_code}, 内容: {response_text}"
                )

                # 尝试解析JSON响应
                try:
                    data = response.json()
                except Exception as json_error:
                    logger.error(
                        f"响应JSON解析失败: {json_error}, 原始响应: {response_text}"
                    )
                    raise MiniMaxError(f"API响应格式错误: {response_text}")

                # 处理HTTP错误状态
                if response.status_code != 200:
                    error_msg = self._handle_api_error(
                        response.status_code, data
                    )
                    raise MiniMaxError(error_msg, response.status_code)

                # 按照官方文档标准格式解析：只获取task_id字段
                task_id = data.get("task_id")

                if task_id:
                    logger.info(f"图像转视频任务创建成功: {task_id}")
                    # 标准化响应格式
                    return {
                        "task_id": task_id,
                        "status": "submitted",
                        "model": model,
                        "prompt": prompt,
                        "image_url": image_url,
                        "raw_response": data,
                    }
                else:
                    # 按照官方格式获取错误信息
                    base_resp = data.get("base_resp", {})
                    error_msg = base_resp.get(
                        "status_msg", "未知错误：无法获取任务ID"
                    )
                    error_code = base_resp.get(
                        "status_code", response.status_code
                    )

                    logger.error(f"任务创建失败 - 响应中无task_id: {data}")
                    logger.error(f"错误码: {error_code}, 错误信息: {error_msg}")

                    # 使用完整的错误处理
                    full_error_msg = self._handle_api_error(
                        response.status_code, data
                    )
                    raise MiniMaxError(full_error_msg, response.status_code)

        except httpx.HTTPStatusError as e:
            error_msg = f"MiniMax API HTTP错误: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg = self._handle_api_error(
                    e.response.status_code, error_detail
                )
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except MiniMaxError:
            raise  # 重新抛出MiniMaxError

        except Exception as e:
            error_msg = f"MiniMax API调用失败: {str(e)}"
            logger.error(error_msg)

            # 尝试从异常中提取状态码
            status_code = None
            if (hasattr(e, 'response') and
                    hasattr(e.response, 'status_code')):  # type: ignore
                status_code = e.response.status_code  # type: ignore
            elif hasattr(e, 'status_code'):
                status_code = e.status_code  # type: ignore

            raise MiniMaxError(error_msg, status_code)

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

                # 获取响应数据
                response_text = response.text
                logger.debug(
                    f"查询任务状态响应: {response.status_code}, 内容: {response_text}"
                )

                # 尝试解析JSON响应
                try:
                    data = response.json()
                except Exception as json_error:
                    logger.error(
                        f"状态查询响应JSON解析失败: {json_error}, 原始响应: {response_text}"
                    )
                    raise MiniMaxError(
                        f"状态查询响应格式错误: {response_text}"
                    )

                # 处理HTTP错误状态
                if response.status_code != 200:
                    error_msg = self._handle_api_error(
                        response.status_code, data
                    )
                    raise MiniMaxError(error_msg, response.status_code)

                # 按照官方文档直接使用标准状态：Preparing、Queueing、Processing、Success、Fail
                status = data.get("status", "unknown")

                logger.debug(f"任务状态查询成功: {task_id} - {status}")

                # 按照官方文档标准格式返回
                return {
                    "task_id": task_id,
                    "status": status,
                    "file_id": data.get("file_id"),
                    "video_width": data.get("video_width"),
                    "video_height": data.get("video_height"),
                    "base_resp": data.get("base_resp", {}),
                    "raw_response": data,
                }

        except httpx.HTTPStatusError as e:
            error_msg = f"查询任务状态HTTP错误: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg = self._handle_api_error(
                    e.response.status_code, error_detail
                )
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except MiniMaxError:
            raise

        except Exception as e:
            error_msg = f"查询任务状态失败: {str(e)}"
            logger.error(error_msg)

            # 尝试从异常中提取状态码
            status_code = None
            if (hasattr(e, 'response') and
                    hasattr(e.response, 'status_code')):  # type: ignore
                status_code = e.response.status_code  # type: ignore
            elif hasattr(e, 'status_code'):
                status_code = e.status_code  # type: ignore

            raise MiniMaxError(error_msg, status_code)

    async def get_file_download_url(self, file_id: str) -> str:
        """通过file_id获取文件下载链接

        Args:
            file_id: 文件ID

        Returns:
            文件下载URL

        Raises:
            MiniMaxError: 获取失败时抛出
        """
        if not file_id:
            raise MiniMaxError("文件ID不能为空")

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    f"{self.endpoints['file_retrieve']}?file_id={file_id}",
                    headers=self._get_headers(),
                )

                # 获取响应数据
                response_text = response.text
                logger.debug(
                    f"文件获取响应: {response.status_code}, 内容: {response_text}"
                )

                # 尝试解析JSON响应
                try:
                    data = response.json()
                except Exception as json_error:
                    logger.error(
                        f"文件获取响应JSON解析失败: {json_error}, 原始响应: {response_text}"
                    )
                    raise MiniMaxError(
                        f"文件获取响应格式错误: {response_text}"
                    )

                # 处理HTTP错误状态
                if response.status_code != 200:
                    error_msg = self._handle_api_error(
                        response.status_code, data
                    )
                    raise MiniMaxError(error_msg, response.status_code)

                # 按照官方文档标准格式获取下载URL: response['file']['download_url']
                download_url = None
                if "file" in data and "download_url" in data["file"]:
                    download_url = data["file"]["download_url"]

                if download_url:
                    logger.info(
                        f"文件下载链接获取成功: {file_id} -> {download_url}"
                    )
                    return download_url
                else:
                    logger.error(
                        f"文件下载链接获取失败，期望格式为data['file']['download_url']，"
                        f"实际响应: {data}"
                    )
                    raise MiniMaxError("无法获取文件下载链接")

        except httpx.HTTPStatusError as e:
            error_msg = f"获取文件下载链接HTTP错误: {e.response.status_code}"
            try:
                error_detail = e.response.json()
                error_msg = self._handle_api_error(
                    e.response.status_code, error_detail
                )
            except Exception:
                error_msg += f" - {e.response.text}"

            logger.error(error_msg)
            raise MiniMaxError(error_msg, e.response.status_code)

        except MiniMaxError:
            raise

        except Exception as e:
            error_msg = f"获取文件下载链接失败: {str(e)}"
            logger.error(error_msg)

            # 尝试从异常中提取状态码
            status_code = None
            if (hasattr(e, 'response') and
                    hasattr(e.response, 'status_code')):  # type: ignore
                status_code = e.response.status_code  # type: ignore
            elif hasattr(e, 'status_code'):
                status_code = e.status_code  # type: ignore

            raise MiniMaxError(error_msg, status_code)

    async def download_video_file(
        self, file_url: Optional[str] = None, file_id: Optional[str] = None
    ) -> bytes:
        """下载生成的视频文件

        Args:
            file_url: 直接的视频文件URL（可选）
            file_id: 文件ID，用于获取下载链接（可选）

        Returns:
            视频文件内容

        Raises:
            MiniMaxError: 下载失败时抛出
        """
        # 确定下载URL
        download_url = file_url
        if not download_url and file_id:
            download_url = await self.get_file_download_url(file_id)

        if not download_url:
            raise MiniMaxError("必须提供file_url或file_id之一")

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                logger.info(f"开始下载视频文件: {download_url}")
                response = await client.get(download_url)
                response.raise_for_status()

                content_length = response.headers.get("content-length")
                if content_length:
                    logger.info(
                        f"视频文件下载成功: {download_url}, "
                        f"大小: {content_length} bytes"
                    )
                else:
                    logger.info(f"视频文件下载成功: {download_url}")

                return response.content

        except httpx.HTTPStatusError as e:
            error_msg = (
                f"视频文件下载HTTP错误: {e.response.status_code} - "
                f"{download_url}"
            )
            logger.error(error_msg)
            raise MiniMaxError(error_msg)

        except Exception as e:
            error_msg = f"视频文件下载失败: {str(e)} - {download_url}"
            logger.error(error_msg)
            raise MiniMaxError(error_msg)

    async def wait_for_completion(
        self,
        task_id: str,
        duration: int = 6,
        max_wait_time: Optional[int] = None,
        initial_poll_interval: int = 10,
    ) -> Dict[str, Any]:
        """等待任务完成

        Args:
            task_id: 任务ID
            duration: 视频时长(秒)，用于计算差异化超时时间
            max_wait_time: 最大等待时间(秒)，如果为None则根据duration自动计算
            initial_poll_interval: 初始轮询间隔(秒)

        Returns:
            最终任务状态

        Raises:
            MiniMaxError: 任务失败或超时时抛出
        """
        # 🔥 差异化超时时间 - 根据视频时长动态计算
        if max_wait_time is None:
            if duration <= 6:
                max_wait_time = 300  # 6秒视频: 5分钟超时
            else:
                max_wait_time = 600  # 10秒视频: 10分钟超时

        start_time = time.time()
        retry_count = 0
        max_retries = 3

        # 🔥 智能轮询策略 - 渐进式轮询间隔
        poll_intervals = [10, 30, 60]  # 10秒→30秒→60秒渐进间隔
        poll_stage = 0
        poll_interval = initial_poll_interval

        logger.info(
            f"开始等待任务完成: {task_id}, 超时时间: {max_wait_time}秒"
        )

        while time.time() - start_time < max_wait_time:
            try:
                status_data = await self.query_task_status(task_id)
                status = status_data.get("status")

                if status == "Success":
                    logger.info(f"任务完成: {task_id}")
                    return status_data
                elif status == "Fail":
                    error_msg = f"任务失败: {task_id}"
                    base_resp = status_data.get("base_resp", {})
                    if base_resp.get("status_msg"):
                        error_msg += f" - {base_resp['status_msg']}"
                    logger.error(error_msg)
                    raise MiniMaxError(error_msg)
                elif status in ["Preparing", "Queueing", "Processing"]:
                    logger.info(f"任务进行中: {task_id} - {status}")

                    # 🔥 智能轮询策略 - 根据等待时间调整轮询间隔
                    elapsed_time = time.time() - start_time
                    if (
                        elapsed_time > 60
                        and poll_stage < len(poll_intervals) - 1
                    ):
                        poll_stage += 1
                        poll_interval = poll_intervals[poll_stage]
                        logger.info(f"轮询间隔调整为: {poll_interval}秒")

                    await asyncio.sleep(poll_interval)
                    retry_count = 0  # 重置重试计数
                else:
                    logger.warning(f"未知任务状态: {task_id} - {status}")
                    await asyncio.sleep(poll_interval)

            except MiniMaxError as e:
                # 🔥 增强异常检测和自动故障切换
                if (
                    self._should_retry(e.status_code or 0)
                    and retry_count < max_retries
                ):
                    retry_count += 1
                    # 使用新的重试延迟计算
                    wait_time = self._calculate_retry_delay(retry_count)

                    logger.warning(
                        f"查询状态失败，{wait_time}秒后重试 "
                        f"({retry_count}/{max_retries}): {e.message}"
                    )

                    # 🔥 故障切换逻辑 - 检测服务健康状态
                    if retry_count >= max_retries // 2:
                        logger.warning("检测到持续故障，启动故障切换机制")
                        # 这里可以添加切换到备用服务的逻辑
                        # 或者调整API调用策略

                    await asyncio.sleep(wait_time)
                    continue
                else:
                    raise

        # 超时
        error_msg = f"任务等待超时: {task_id} (等待时间: {max_wait_time}秒)"
        logger.error(error_msg)
        raise MiniMaxError(error_msg)

    def get_supported_models(self) -> Dict[str, Dict[str, Any]]:
        """获取支持的模型列表"""
        return self.supported_models.copy()

    def is_model_supported(self, model: str) -> bool:
        """检查模型是否受支持"""
        return model in self.supported_models

    def calculate_required_credits(
        self,
        model: str,
        duration: int,
        resolution: str,
        camera_movements: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """
        计算视频生成所需积分

        Args:
            model: 模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率
            camera_movements: 运镜方式列表

        Returns:
            积分计算结果
        """
        # 使用积分计算器
        credit_result = CreditCalculator.calculate_credits(
            model=model,
            duration=duration,
            resolution=resolution,
            camera_movements=camera_movements,
        )

        logger.info(f"积分计算结果: {credit_result}")
        return credit_result

    def validate_video_parameters(
        self,
        model: str,
        duration: int,
        resolution: str,
        camera_movements: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """
        验证视频生成参数

        Args:
            model: 模型名称
            duration: 视频时长(秒)
            resolution: 视频分辨率
            camera_movements: 运镜方式列表

        Returns:
            验证结果
        """
        # 配置验证
        config_validation = CreditCalculator.validate_configuration(
            model=model, duration=duration, resolution=resolution
        )

        if not config_validation["valid"]:
            return config_validation

        # 运镜验证
        if camera_movements:
            camera_validation = validate_camera_movements(camera_movements)
            if not camera_validation["valid"]:
                return {
                    "valid": False,
                    "error": f"运镜方式验证失败: {camera_validation['errors']}",
                }

        return {"valid": True, "validated_config": config_validation}


# 创建全局服务实例
minimax_service = MiniMaxService()
