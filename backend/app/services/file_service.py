import os
import io
import uuid
import subprocess
import tempfile
import mimetypes
import hashlib
from typing import Optional, Tuple, Dict, Any
from datetime import datetime

import oss2
from PIL import Image
import base64
import aiofiles
from fastapi import UploadFile

from app.config import settings
from app.utils.logger import logger
import asyncio

# 尝试导入aiohttp，如果不可用则使用requests作为后备
try:
    import aiohttp  # type: ignore

    AIOHTTP_AVAILABLE = True
except ImportError:
    import requests

    AIOHTTP_AVAILABLE = False


class FileServiceError(Exception):
    """文件服务错误"""

    pass


class WatermarkError(FileServiceError):
    """水印处理错误"""

    def __init__(self, message: str, error_type: str = "UNKNOWN"):
        super().__init__(message)
        self.error_type = error_type


class SystemRequirementError(FileServiceError):
    """系统要求不满足错误"""

    pass


class OSSService:
    """阿里云OSS服务"""

    def __init__(self):
        auth = oss2.Auth(
            settings.ALIYUN_OSS_ACCESS_KEY_ID,
            settings.ALIYUN_OSS_ACCESS_KEY_SECRET,
        )
        self.bucket = oss2.Bucket(
            auth, settings.ALIYUN_OSS_ENDPOINT, settings.ALIYUN_OSS_BUCKET
        )

    def upload_file(
        self, key: str, data: bytes, content_type: Optional[str] = None
    ) -> str:
        """上传文件到OSS

        Args:
            key: OSS存储键
            data: 文件数据
            content_type: 文件类型

        Returns:
            文件访问URL
        """
        try:
            # 上传文件
            headers = {}
            if content_type:
                headers["Content-Type"] = content_type

            self.bucket.put_object(key, data, headers=headers)

            # 生成访问URL
            url = (
                f"https://{settings.ALIYUN_OSS_BUCKET}."
                f"{settings.ALIYUN_OSS_ENDPOINT}/{key}"
            )
            logger.info(f"文件上传成功: {key} -> {url}")
            return url

        except Exception as e:
            logger.error(f"OSS上传失败: {e}")
            raise FileServiceError(f"文件上传失败: {str(e)}")

    def generate_public_url(self, key: str) -> str:
        """生成普通访问URL

        Args:
            key: OSS存储键

        Returns:
            普通URL
        """
        return (
            f"https://{settings.ALIYUN_OSS_BUCKET}."
            f"{settings.ALIYUN_OSS_ENDPOINT}/{key}"
        )

    def delete_file(self, key: str) -> bool:
        """删除OSS文件

        Args:
            key: OSS存储键

        Returns:
            是否删除成功
        """
        try:
            self.bucket.delete_object(key)
            logger.info(f"文件删除成功: {key}")
            return True
        except Exception as e:
            logger.error(f"删除文件失败: {e}")
            return False


class ImageProcessor:
    """图片处理器"""

    @staticmethod
    def validate_image(image_data: bytes) -> Tuple[bool, str, Tuple[int, int]]:
        """验证图片格式和尺寸

        Args:
            image_data: 图片数据

        Returns:
            (是否有效, 格式, (宽度, 高度))
        """
        try:
            image = Image.open(io.BytesIO(image_data))
            width, height = image.size
            format_name = image.format
            if format_name is None:
                return False, "无法识别图片格式", (0, 0)

            format_name = format_name.lower()

            # 检查格式
            if format_name not in ["jpeg", "jpg", "png"]:
                return False, f"不支持的格式: {format_name}", (0, 0)

            # 检查尺寸限制
            aspect_ratio = width / height
            if aspect_ratio < 2 / 5 or aspect_ratio > 5 / 2:
                return (
                    False,
                    f"长宽比不符合要求: {aspect_ratio:.2f}",
                    (width, height),
                )

            # 检查短边像素
            min_side = min(width, height)
            if min_side <= 300:
                return False, f"短边像素过小: {min_side}px", (width, height)

            return True, format_name, (width, height)

        except Exception as e:
            logger.error(f"图片验证失败: {e}")
            return False, f"图片格式错误: {str(e)}", (0, 0)

    @staticmethod
    def decode_base64_image(base64_str: str) -> bytes:
        """解码base64图片

        Args:
            base64_str: base64编码的图片

        Returns:
            图片数据
        """
        try:
            # 移除数据URL前缀 (data:image/...;base64,)
            if "," in base64_str:
                base64_str = base64_str.split(",", 1)[1]

            image_data = base64.b64decode(base64_str)
            return image_data

        except Exception as e:
            logger.error(f"base64解码失败: {e}")
            raise FileServiceError(f"图片解码失败: {str(e)}")


class VideoProcessor:
    """视频处理器"""

    @staticmethod
    async def extract_thumbnail(
        video_data: bytes, output_size: Optional[Tuple[int, int]] = None
    ) -> bytes:
        """从视频提取首帧缩略图

        Args:
            video_data: 视频数据
            output_size: 输出尺寸 (width, height)，None表示保持原尺寸

        Returns:
            缩略图数据(JPEG格式)
        """
        temp_video = None
        temp_thumbnail = None

        try:
            # 创建临时文件
            temp_video = tempfile.NamedTemporaryFile(
                suffix=".mp4", delete=False
            )
            temp_thumbnail = tempfile.NamedTemporaryFile(
                suffix=".jpg", delete=False
            )

            # 写入视频数据
            temp_video.write(video_data)
            temp_video.flush()

            # 构建ffmpeg命令
            size_filter = ""
            if output_size:
                size_filter = f"-vf scale={output_size[0]}:{output_size[1]}"

            command = [
                "ffmpeg",
                "-i",
                temp_video.name,
                "-ss",
                "1",  # 第1秒
                "-vframes",
                "1",
                "-f",
                "image2",
                size_filter,
                temp_thumbnail.name,
            ]

            # 移除空的过滤器
            command = [arg for arg in command if arg.strip()]

            # 执行命令
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=30,
            )

            if result.returncode != 0:
                raise Exception(f"ffmpeg错误: {result.stderr}")

            # 读取缩略图数据
            with open(temp_thumbnail.name, "rb") as f:
                thumbnail_data = f.read()

            logger.info("视频缩略图提取成功")
            return thumbnail_data

        except Exception as e:
            logger.error(f"视频缩略图提取失败: {e}")
            raise FileServiceError(f"缩略图提取失败: {str(e)}")

        finally:
            # 清理临时文件
            for temp_file in [temp_video, temp_thumbnail]:
                if temp_file and os.path.exists(temp_file.name):
                    try:
                        os.unlink(temp_file.name)
                    except Exception:
                        pass

    @staticmethod
    async def add_watermark(
        video_data: bytes, watermark_text: str = "Orange.ai"
    ) -> bytes:
        """为视频添加水印

        Args:
            video_data: 视频数据
            watermark_text: 水印文本

        Returns:
            添加水印后的视频数据
        """
        temp_input = None
        temp_output = None

        try:
            # 创建临时文件
            temp_input = tempfile.NamedTemporaryFile(
                suffix=".mp4", delete=False
            )
            temp_output = tempfile.NamedTemporaryFile(
                suffix=".mp4", delete=False
            )

            # 写入视频数据
            temp_input.write(video_data)
            temp_input.flush()

            # 构建ffmpeg水印命令 - 使用橙色主题，与网站logo一致
            watermark_filter = (
                f"drawtext=text='{watermark_text}':fontsize=32:"
                f"fontcolor=#FF8C00:x=w-tw-20:y=20:"
                f"box=1:boxcolor=black@0.6:boxborderw=5"
            )

            command = [
                "ffmpeg",
                "-i",
                temp_input.name,
                "-vf",
                watermark_filter,
                "-c:a",
                "copy",
                temp_output.name,
            ]

            # 执行命令
            result = subprocess.run(
                command, capture_output=True, text=True, timeout=300
            )

            if result.returncode != 0:
                raise Exception(f"ffmpeg水印错误: {result.stderr}")

            # 读取处理后的视频数据
            with open(temp_output.name, "rb") as f:
                watermarked_data = f.read()

            logger.info(f"视频水印添加成功: {watermark_text}")
            return watermarked_data

        except Exception as e:
            logger.error(f"视频水印添加失败: {e}")
            raise FileServiceError(f"水印添加失败: {str(e)}")

        finally:
            # 清理临时文件
            for temp_file in [temp_input, temp_output]:
                if temp_file and os.path.exists(temp_file.name):
                    try:
                        os.unlink(temp_file.name)
                    except Exception:
                        pass


class FileService:
    """文件服务主类"""

    def __init__(self):
        """初始化文件服务"""
        self.oss = OSSService()
        self.image_processor = ImageProcessor()
        self.video_processor = VideoProcessor()
        # 水印处理锁，避免重复处理同一个视频
        self._watermark_locks = {}

    def check_system_requirements(self) -> Dict[str, Any]:
        """检查系统要求

        Returns:
            系统检查结果
        """
        result = {
            "ffmpeg_available": False,
            "ffprobe_available": False,
            "temp_dir_writable": False,
            "disk_space_sufficient": False,
            "errors": []
        }

        try:
            # 检查FFmpeg
            ffmpeg_result = subprocess.run(
                ["ffmpeg", "-version"],
                capture_output=True,
                text=True,
                timeout=10
            )
            result["ffmpeg_available"] = ffmpeg_result.returncode == 0
            if not result["ffmpeg_available"]:
                result["errors"].append("FFmpeg不可用或版本不兼容")
        except Exception as e:
            result["errors"].append(f"FFmpeg检查失败: {e}")

        try:
            # 检查FFprobe
            ffprobe_result = subprocess.run(
                ["ffprobe", "-version"],
                capture_output=True,
                text=True,
                timeout=10
            )
            result["ffprobe_available"] = ffprobe_result.returncode == 0
            if not result["ffprobe_available"]:
                result["errors"].append("FFprobe不可用")
        except Exception as e:
            result["errors"].append(f"FFprobe检查失败: {e}")

        try:
            # 检查临时目录可写性
            temp_dir = tempfile.gettempdir()
            test_file = os.path.join(temp_dir, f"test_{uuid.uuid4()}.tmp")
            with open(test_file, "w") as f:
                f.write("test")
            os.unlink(test_file)
            result["temp_dir_writable"] = True
        except Exception as e:
            result["errors"].append(f"临时目录不可写: {e}")

        try:
            # 检查磁盘空间（至少需要1GB）
            temp_dir = tempfile.gettempdir()
            stat = os.statvfs(temp_dir)
            free_space = stat.f_bavail * stat.f_frsize
            result["disk_space_sufficient"] = free_space > 1024 * 1024 * 1024
            if not result["disk_space_sufficient"]:
                result["errors"].append(
                    f"磁盘空间不足: {free_space / 1024 / 1024:.1f}MB"
                )
        except Exception as e:
            result["errors"].append(f"磁盘空间检查失败: {e}")

        return result

    def generate_file_key(
        self,
        user_id: int,
        file_type: str,
        extension: str,
        task_id: Optional[int] = None,
    ) -> str:
        """生成OSS文件键

        Args:
            user_id: 用户ID
            file_type: 文件类型 (video/image/thumbnail)
            extension: 文件扩展名
            task_id: 任务ID (可选)

        Returns:
            OSS键路径
        """
        # 生成唯一文件名
        unique_id = str(uuid.uuid4())
        timestamp = datetime.now().strftime("%Y/%m/%d")

        # 构建路径
        if task_id:
            key = (
                f"{file_type}/{timestamp}/user_{user_id}/"
                f"task_{task_id}/{unique_id}.{extension}"
            )
        else:
            key = (
                f"{file_type}/{timestamp}/user_{user_id}/"
                f"{unique_id}.{extension}"
            )

        return key

    async def validate_image_upload(self, file: UploadFile) -> Dict[str, Any]:
        """验证上传的图片文件

        Args:
            file: 上传的文件

        Returns:
            验证结果字典
        """
        try:
            # 检查文件大小 (限制20MB，与MiniMax API要求一致)
            if file.size and file.size > 20 * 1024 * 1024:
                raise FileServiceError("文件大小超过20MB限制")

            # 读取文件内容
            content = await file.read()
            if not content:
                raise FileServiceError("文件内容为空")

            # 检查文件类型
            content_type = file.content_type or "application/octet-stream"
            if not content_type.startswith("image/"):
                # 尝试从文件内容推断类型
                file_type, _ = mimetypes.guess_type(file.filename or "")
                if not file_type or not file_type.startswith("image/"):
                    raise FileServiceError("不支持的文件类型，请上传图片文件")

            # 验证图片格式和尺寸
            is_valid, format_or_error, (width, height) = (
                self.image_processor.validate_image(content)
            )

            if not is_valid:
                raise FileServiceError(format_or_error)

            # 生成文件哈希
            file_hash = hashlib.md5(content).hexdigest()

            return {
                "content": content,
                "format": format_or_error,
                "size": (width, height),
                "file_size": len(content),
                "content_type": content_type,
                "hash": file_hash,
            }

        except FileServiceError:
            raise
        except Exception as e:
            logger.error(f"图片验证失败: {e}")
            raise FileServiceError(f"图片验证失败: {str(e)}")

    async def upload_to_oss(
        self, content: bytes, filename: str, content_type: Optional[str] = None
    ) -> Dict[str, str]:
        """上传文件到OSS

        Args:
            content: 文件内容
            filename: 文件名
            content_type: 内容类型

        Returns:
            上传结果信息
        """
        try:
            # 生成OSS键
            file_ext = filename.split(".")[-1] if "." in filename else "bin"
            timestamp = datetime.now().strftime("%Y/%m/%d")
            oss_key = f"uploads/{timestamp}/{uuid.uuid4()}.{file_ext}"

            # 上传到OSS
            file_url = self.oss.upload_file(oss_key, content, content_type)

            return {
                "oss_key": oss_key,
                "file_url": file_url,
                "file_size": str(len(content)),
            }

        except Exception as e:
            logger.error(f"OSS上传失败: {e}")
            raise FileServiceError(f"文件上传失败: {str(e)}")

    async def download_from_url(
        self, url: str, local_path: Optional[str] = None
    ) -> str:
        """从URL下载文件到本地

        Args:
            url: 文件URL
            local_path: 本地保存路径 (可选)

        Returns:
            本地文件路径
        """
        try:
            # 生成临时文件路径
            if not local_path:
                file_extension = url.split(".")[-1] if "." in url else "bin"
                local_path = os.path.join(
                    tempfile.gettempdir(), f"{uuid.uuid4()}.{file_extension}"
                )

            # 根据可用的HTTP客户端进行下载
            if AIOHTTP_AVAILABLE:
                await self._download_with_aiohttp(url, local_path)
            else:
                await self._download_with_requests(url, local_path)

            logger.info(f"文件下载成功: {url} -> {local_path}")
            return local_path

        except Exception as e:
            logger.error(f"文件下载失败: {e}")
            raise FileServiceError(f"文件下载失败: {str(e)}")

    async def _download_with_aiohttp(self, url: str, local_path: str) -> None:
        """使用aiohttp下载文件"""
        async with aiohttp.ClientSession() as session:
            async with session.get(url) as response:
                if response.status != 200:
                    raise Exception(f"下载失败，状态码: {response.status}")

                # 检查文件大小
                content_length = response.headers.get("content-length")
                if content_length and int(content_length) > 100 * 1024 * 1024:
                    raise Exception("文件过大，超过100MB限制")

                # 写入本地文件
                async with aiofiles.open(local_path, "wb") as f:
                    async for chunk in response.content.iter_chunked(8192):
                        await f.write(chunk)

    async def _download_with_requests(self, url: str, local_path: str) -> None:
        """使用requests下载文件 (后备方案)"""
        import asyncio

        def _sync_download():
            with requests.get(url, stream=True) as response:
                response.raise_for_status()

                # 检查文件大小
                content_length = response.headers.get("content-length")
                if content_length and int(content_length) > 100 * 1024 * 1024:
                    raise Exception("文件过大，超过100MB限制")

                with open(local_path, "wb") as f:
                    for chunk in response.iter_content(chunk_size=8192):
                        f.write(chunk)

        # 在线程中运行同步下载
        await asyncio.get_event_loop().run_in_executor(None, _sync_download)

    def extract_video_thumbnail(
        self,
        video_path: str,
        thumbnail_path: Optional[str] = None,
        time_offset: float = 1.0,
    ) -> str:
        """从视频文件提取缩略图

        Args:
            video_path: 视频文件路径
            thumbnail_path: 缩略图保存路径
            time_offset: 时间偏移 (秒)

        Returns:
            缩略图文件路径
        """
        try:
            if not thumbnail_path:
                base_name = video_path.rsplit(".", 1)[0]
                thumbnail_path = base_name + "_thumb.jpg"

            command = [
                "ffmpeg",
                "-i",
                video_path,
                "-ss",
                str(time_offset),
                "-vframes",
                "1",
                "-f",
                "image2",
                "-y",  # 覆盖输出文件
                thumbnail_path,
            ]

            result = subprocess.run(
                command, capture_output=True, text=True, timeout=30
            )

            if result.returncode != 0:
                raise Exception(f"ffmpeg错误: {result.stderr}")

            if not os.path.exists(thumbnail_path):
                raise Exception("缩略图文件未生成")

            logger.info(f"缩略图提取成功: {thumbnail_path}")
            return thumbnail_path

        except Exception as e:
            logger.error(f"缩略图提取失败: {e}")
            raise FileServiceError(f"缩略图提取失败: {str(e)}")

    def get_video_info(self, video_path: str) -> Dict[str, Any]:
        """获取视频文件信息

        Args:
            video_path: 视频文件路径

        Returns:
            视频信息字典
        """
        try:
            command = [
                "ffprobe",
                "-v",
                "quiet",
                "-print_format",
                "json",
                "-show_format",
                "-show_streams",
                video_path,
            ]

            result = subprocess.run(
                command, capture_output=True, text=True, timeout=30
            )

            if result.returncode != 0:
                raise Exception(f"ffprobe错误: {result.stderr}")

            import json

            info = json.loads(result.stdout)

            # 提取关键信息
            format_info = info.get("format", {})
            video_stream = None

            for stream in info.get("streams", []):
                if stream.get("codec_type") == "video":
                    video_stream = stream
                    break

            if not video_stream:
                raise Exception("未找到视频流信息")

            return {
                "duration": float(format_info.get("duration", 0)),
                "size": int(format_info.get("size", 0)),
                "bitrate": int(format_info.get("bit_rate", 0)),
                "width": int(video_stream.get("width", 0)),
                "height": int(video_stream.get("height", 0)),
                "fps": eval(video_stream.get("r_frame_rate", "0/1")),
                "codec": video_stream.get("codec_name", "unknown"),
            }

        except Exception as e:
            logger.error(f"获取视频信息失败: {e}")
            raise FileServiceError(f"获取视频信息失败: {str(e)}")

    def add_watermark_to_video(
        self,
        input_path: str,
        output_path: str,
        watermark_text: str = "Orange.ai",
    ) -> str:
        """为视频添加水印

        Args:
            input_path: 输入视频路径
            output_path: 输出视频路径
            watermark_text: 水印文本

        Returns:
            输出文件路径
        """
        try:
            # 检查输入文件是否存在
            if not os.path.exists(input_path):
                raise FileServiceError(f"输入视频文件不存在: {input_path}")

            # 检查输入文件大小
            file_size = os.path.getsize(input_path)
            if file_size == 0:
                raise FileServiceError(f"输入视频文件为空: {input_path}")

            logger.info(
                f"开始添加水印: {input_path} -> {output_path}, "
                f"文件大小: {file_size / 1024 / 1024:.1f}MB"
            )

            # 构建ffmpeg命令 - 使用橙色主题，与网站logo一致，优化性能
            watermark_filter = (
                f"drawtext=text='{watermark_text}':fontsize=28:"
                f"fontcolor=#FF8C00:x=w-tw-20:y=h-th-20:"
                f"box=1:boxcolor=black@0.7:boxborderw=5"
            )

            command = [
                "ffmpeg",
                "-i",
                input_path,
                "-vf",
                watermark_filter,
                "-c:v", "libx264",       # 明确指定视频编码器
                "-preset", "ultrafast",  # 使用最快的编码预设
                "-crf", "23",           # 保持合理的质量
                "-c:a",
                "copy",                 # 音频直接复制，不重新编码
                "-y",                   # 覆盖输出文件
                output_path,
            ]

            logger.info(f"执行FFmpeg命令: {' '.join(command)}")

            result = subprocess.run(
                command, capture_output=True, text=True, timeout=600
            )

            if result.returncode != 0:
                error_msg = (
                    f"FFmpeg执行失败 (返回码: {result.returncode}): "
                    f"stderr={result.stderr}, stdout={result.stdout}"
                )
                logger.error(error_msg)
                raise WatermarkError(error_msg, error_type="FFMPEG_ERROR")

            if not os.path.exists(output_path):
                raise WatermarkError(
                    "水印视频文件未生成，FFmpeg执行成功但输出文件不存在",
                    error_type="FFMPEG_ERROR"
                )

            # 检查输出文件大小
            output_size = os.path.getsize(output_path)
            if output_size == 0:
                raise WatermarkError(
                    "生成的水印视频文件为空",
                    error_type="FFMPEG_ERROR"
                )

            logger.info(
                f"视频水印添加成功: {output_path}, "
                f"输出文件大小: {output_size / 1024 / 1024:.1f}MB"
            )
            return output_path

        except subprocess.TimeoutExpired:
            error_msg = f"FFmpeg执行超时 (600秒): {input_path}"
            logger.error(error_msg)
            raise WatermarkError(error_msg, error_type="TIMEOUT_ERROR")
        except (WatermarkError, FileServiceError):
            raise
        except Exception as e:
            logger.error(f"视频水印添加失败: {e}")
            raise WatermarkError(f"水印添加失败: {str(e)}")

    def cleanup_temp_files(self, *file_paths: str) -> None:
        """清理临时文件

        Args:
            *file_paths: 要清理的文件路径
        """
        for file_path in file_paths:
            try:
                if file_path and os.path.exists(file_path):
                    os.unlink(file_path)
                    logger.info(f"临时文件清理成功: {file_path}")
            except Exception as e:
                logger.warning(f"清理临时文件失败 {file_path}: {e}")

    async def process_video_file(
        self, video_url: str, task_id: int, user_id: int = 0
    ) -> Dict[str, Any]:
        """处理视频文件 (下载、提取缩略图、上传)

        Args:
            video_url: 视频文件URL
            task_id: 任务ID
            user_id: 用户ID

        Returns:
            处理结果信息
        """
        local_video_path = None
        thumbnail_path = None

        try:
            # 1. 下载视频文件
            local_video_path = await self.download_from_url(video_url)

            # 2. 获取视频信息
            video_info = self.get_video_info(local_video_path)

            # 3. 提取缩略图
            thumbnail_path = self.extract_video_thumbnail(local_video_path)

            # 4. 读取文件内容
            with open(local_video_path, "rb") as f:
                video_content = f.read()

            with open(thumbnail_path, "rb") as f:
                thumbnail_content = f.read()

            # 5. 生成OSS键
            video_key = self.generate_file_key(
                user_id=user_id,
                file_type="video",
                extension="mp4",
                task_id=task_id,
            )

            thumbnail_key = self.generate_file_key(
                user_id=user_id,
                file_type="thumbnail",
                extension="jpg",
                task_id=task_id,
            )

            # 6. 上传到OSS
            video_url_oss = self.oss.upload_file(
                video_key, video_content, "video/mp4"
            )
            thumbnail_url_oss = self.oss.upload_file(
                thumbnail_key, thumbnail_content, "image/jpeg"
            )

            return {
                "video_oss_key": video_key,
                "video_url": video_url_oss,
                "thumbnail_oss_key": thumbnail_key,
                "thumbnail_url": thumbnail_url_oss,
                "video_info": video_info,
                "file_size": len(video_content),
            }

        except Exception as e:
            logger.error(f"视频文件处理失败: {e}")
            raise FileServiceError(f"视频文件处理失败: {str(e)}")

        finally:
            # 清理临时文件
            temp_files = []
            if local_video_path:
                temp_files.append(local_video_path)
            if thumbnail_path:
                temp_files.append(thumbnail_path)
            if temp_files:
                self.cleanup_temp_files(*temp_files)

    async def create_watermarked_video_url(
        self, oss_key: str, user_subscription_tier: str = "FREE"
    ) -> str:
        """为Free用户创建带水印的视频下载链接

        Args:
            oss_key: OSS存储键
            user_subscription_tier: 用户订阅层级

        Returns:
            处理后的视频下载链接
        """
        if user_subscription_tier != "FREE":
            # 付费用户直接返回普通URL
            return (
                f"https://{settings.ALIYUN_OSS_BUCKET}."
                f"{settings.ALIYUN_OSS_ENDPOINT}/"
                f"{oss_key}"
            )

        # Free用户需要添加水印
        logger.info(f"开始为免费用户处理水印: {oss_key}")

        # 1. 系统预检查
        system_check = self.check_system_requirements()
        if not all([
            system_check["ffmpeg_available"],
            system_check["temp_dir_writable"],
            system_check["disk_space_sufficient"]
        ]):
            error_msg = f"系统要求不满足: {', '.join(system_check['errors'])}"
            logger.error(error_msg)
            raise SystemRequirementError(error_msg)

        # 2. 检查是否已存在水印版本
        watermarked_key = oss_key.replace("video/", "video/watermarked/")
        watermarked_url = (
            f"https://{settings.ALIYUN_OSS_BUCKET}."
            f"{settings.ALIYUN_OSS_ENDPOINT}/"
            f"{watermarked_key}"
        )

        # 3. 检查是否正在处理中（避免重复处理）
        if oss_key in self._watermark_locks:
            logger.info(f"水印正在处理中，等待完成: {oss_key}")
            # 等待其他请求完成处理
            await self._watermark_locks[oss_key]
            # 处理完成后，检查文件是否存在
            try:
                if AIOHTTP_AVAILABLE:
                    import aiohttp
                    async with aiohttp.ClientSession() as session:
                        async with session.head(watermarked_url) as response:
                            if response.status == 200:
                                logger.info(
                                    f"使用其他请求创建的水印视频: {watermarked_key}"
                                )
                                return watermarked_url
            except Exception:
                pass

        # 4. 检查是否已存在水印版本
        try:
            if AIOHTTP_AVAILABLE:
                import aiohttp
                async with aiohttp.ClientSession() as session:
                    async with session.head(watermarked_url) as response:
                        if response.status == 200:
                            logger.info(f"使用已存在的水印视频: {watermarked_key}")
                            return watermarked_url
        except Exception:
            # 如果检查失败，继续创建新的水印视频
            pass

        # 5. 创建新的水印视频（带重试机制和锁）
        # 创建异步锁
        lock = asyncio.Event()
        self._watermark_locks[oss_key] = lock

        try:
            result = await self._create_watermarked_video_with_retry(
                oss_key, watermarked_key, max_retries=2
            )
            return result
        finally:
            # 处理完成，释放锁
            lock.set()
            if oss_key in self._watermark_locks:
                del self._watermark_locks[oss_key]

    async def _create_watermarked_video_with_retry(
        self, oss_key: str, watermarked_key: str, max_retries: int = 2
    ) -> str:
        """带重试机制的水印视频创建

        Args:
            oss_key: 原始OSS键
            watermarked_key: 水印版本OSS键
            max_retries: 最大重试次数

        Returns:
            水印视频下载链接
        """
        last_error = None

        for attempt in range(max_retries + 1):
            original_video_path = None
            watermarked_path = None

            try:
                if attempt > 0:
                    logger.info(f"水印处理重试 {attempt}/{max_retries}: {oss_key}")
                    # 重试前等待一段时间
                    import asyncio
                    await asyncio.sleep(2 ** attempt)  # 指数退避

                # 1. 从OSS下载原始视频
                original_video_path = await self._download_from_oss(oss_key)
                logger.info(f"原始视频下载成功: {original_video_path}")

                # 2. 添加水印并上传
                watermarked_path = await self._add_watermark_and_upload(
                    original_video_path, oss_key
                )
                logger.info(f"水印视频处理成功: {watermarked_path}")

                # 3. 生成下载链接
                download_url = (
                    f"https://{settings.ALIYUN_OSS_BUCKET}."
                    f"{settings.ALIYUN_OSS_ENDPOINT}/"
                    f"{watermarked_key}"
                )

                # 4. 清理临时文件
                self.cleanup_temp_files(original_video_path, watermarked_path)

                logger.info(f"水印视频创建成功: {download_url}")
                return download_url

            except Exception as e:
                last_error = e
                error_type = self._classify_watermark_error(e)
                logger.error(
                    f"水印处理失败 (尝试 {attempt + 1}/{max_retries + 1}): "
                    f"类型={error_type}, 错误={e}"
                )

                # 清理临时文件
                temp_files = []
                if original_video_path:
                    temp_files.append(original_video_path)
                if watermarked_path:
                    temp_files.append(watermarked_path)
                if temp_files:
                    self.cleanup_temp_files(*temp_files)

                # 如果是系统性错误，不重试
                if error_type in ["SYSTEM_ERROR", "FFMPEG_ERROR"]:
                    break

                # 如果是最后一次尝试，不再重试
                if attempt == max_retries:
                    break

        # 所有重试都失败了
        if last_error:
            error_type = self._classify_watermark_error(last_error)
            raise WatermarkError(
                f"水印处理失败，已重试{max_retries}次: {last_error}",
                error_type=error_type
            )
        else:
            raise WatermarkError(
                f"水印处理失败，已重试{max_retries}次: 未知错误",
                error_type="UNKNOWN_ERROR"
            )

    def _classify_watermark_error(self, error: Exception) -> str:
        """分类水印处理错误

        Args:
            error: 异常对象

        Returns:
            错误类型字符串
        """
        error_str = str(error).lower()

        if "ffmpeg" in error_str:
            return "FFMPEG_ERROR"
        elif "oss" in error_str or "upload" in error_str:
            return "OSS_ERROR"
        elif "download" in error_str or "network" in error_str:
            return "NETWORK_ERROR"
        elif "permission" in error_str or "access" in error_str:
            return "PERMISSION_ERROR"
        elif "space" in error_str or "disk" in error_str:
            return "DISK_ERROR"
        elif "timeout" in error_str:
            return "TIMEOUT_ERROR"
        elif isinstance(error, SystemRequirementError):
            return "SYSTEM_ERROR"
        else:
            return "UNKNOWN_ERROR"

    async def _download_from_oss(self, oss_key: str) -> str:
        """从OSS下载文件到本地临时目录

        Args:
            oss_key: OSS存储键

        Returns:
            本地文件路径
        """
        try:
            # 生成临时文件路径
            file_extension = (
                oss_key.split(".")[-1] if "." in oss_key else "mp4"
            )
            local_path = os.path.join(
                tempfile.gettempdir(), f"{uuid.uuid4()}.{file_extension}"
            )

            # 从OSS下载文件，使用普通URL
            file_url = (
                f"https://{settings.ALIYUN_OSS_BUCKET}."
                f"{settings.ALIYUN_OSS_ENDPOINT}/"
                f"{oss_key}"
            )
            await self.download_from_url(file_url, local_path)

            return local_path

        except Exception as e:
            logger.error(f"从OSS下载文件失败: {e}")
            raise FileServiceError(f"下载文件失败: {str(e)}")

    async def _add_watermark_and_upload(
        self, input_video_path: str, original_oss_key: str
    ) -> str:
        """添加水印并上传到OSS

        Args:
            input_video_path: 输入视频路径
            original_oss_key: 原始OSS键

        Returns:
            带水印的本地文件路径
        """
        try:
            # 生成输出文件路径
            output_path = input_video_path.replace(".mp4", "_watermarked.mp4")

            # 添加水印 - 使用品牌logo一致的水印
            self.add_watermark_to_video(
                input_video_path, output_path, "Orange.ai"
            )

            # 上传到OSS (水印版本)
            watermarked_key = original_oss_key.replace(
                "video/", "video/watermarked/"
            )

            with open(output_path, "rb") as f:
                watermarked_content = f.read()

            self.oss.upload_file(
                watermarked_key, watermarked_content, "video/mp4"
            )

            return output_path

        except Exception as e:
            logger.error(f"添加水印并上传失败: {e}")
            raise FileServiceError(f"水印处理失败: {str(e)}")


# 创建全局实例
file_service = FileService()
