#!/usr/bin/env python3
"""
重新同步失败的视频任务脚本

用于重新下载并存储失败的视频任务，更新数据库记录
"""

import os
import sys
import asyncio
import argparse
from datetime import datetime, timezone
from typing import List, Optional

# 添加backend目录到Python路径
backend_path = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "backend"
)
sys.path.insert(0, backend_path)

# 加载.env文件中的环境变量
env_path = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"
)
if os.path.exists(env_path):
    with open(env_path, "r") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                os.environ[key] = value

# 导入项目模块
from sqlalchemy.orm import Session  # noqa: E402
from sqlalchemy import text  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models.video_task import (  # noqa: E402
    VideoTask,
    VideoFile,
    TaskStatus,
)
from app.services.minimax_service import MiniMaxService  # noqa: E402
from app.services.file_service import FileService  # noqa: E402
from app.utils.logger import logger  # noqa: E402


class VideoSyncService:
    """视频同步服务"""

    def __init__(self):
        self.minimax_service = MiniMaxService()
        self.file_service = FileService()

    def get_failed_tasks(
        self, db: Session, task_ids: Optional[List[int]] = None
    ) -> List[VideoTask]:
        """获取失败的视频任务

        Args:
            db: 数据库会话
            task_ids: 指定的任务ID列表，为None时获取所有失败任务

        Returns:
            失败的视频任务列表
        """
        query = db.query(VideoTask).filter(VideoTask.status == TaskStatus.FAIL)

        if task_ids:
            query = query.filter(VideoTask.id.in_(task_ids))

        tasks = query.all()

        # 过滤出有file_id的任务（说明MiniMax生成成功，只是下载失败）
        valid_tasks = []
        for task in tasks:
            if getattr(task, "file_id", None):
                valid_tasks.append(task)
            else:
                logger.warning(f"任务 {task.id} 没有file_id，跳过")

        return valid_tasks

    async def sync_single_task(self, db: Session, task: VideoTask) -> bool:
        """同步单个视频任务

        Args:
            db: 数据库会话
            task: 视频任务对象

        Returns:
            是否同步成功
        """
        try:
            # 获取任务属性
            task_id = int(task.id)  # type: ignore
            user_id = int(task.user_id)  # type: ignore
            file_id = getattr(task, "file_id", None)

            logger.info(f"开始同步任务 {task_id}，file_id: {file_id}")

            if not file_id:
                logger.error(f"任务 {task_id} 没有file_id，无法同步")
                return False

            # 1. 获取文件下载链接
            try:
                service = self.minimax_service
                download_url = await service.get_file_download_url(file_id)
                logger.info(f"任务 {task_id} 获取下载链接成功")
            except Exception as e:
                logger.error(f"任务 {task_id} 获取下载链接失败: {e}")
                return False

            # 2. 使用文件服务处理视频（下载、生成缩略图、上传到OSS）
            try:
                file_result = await self.file_service.process_video_file(
                    download_url, task_id, user_id
                )
                logger.info(f"任务 {task_id} 视频处理成功")
            except Exception as e:
                logger.error(f"任务 {task_id} 视频处理失败: {e}")
                return False

            # 3. 检查是否已存在VideoFile记录
            existing_video_file = (
                db.query(VideoFile).filter(VideoFile.task_id == task_id).first()
            )

            if existing_video_file:
                # 更新现有记录
                video_oss_key = file_result["video_oss_key"]
                thumbnail_oss_key = file_result["thumbnail_oss_key"]
                thumbnail_url = file_result["thumbnail_url"]

                setattr(existing_video_file, "oss_key", video_oss_key)
                setattr(existing_video_file, "oss_url", file_result["video_url"])
                setattr(existing_video_file, "file_size", file_result["file_size"])
                setattr(existing_video_file, "thumbnail_oss_key", thumbnail_oss_key)
                setattr(existing_video_file, "thumbnail_oss_url", thumbnail_url)

                width = file_result["video_info"]["width"]
                height = file_result["video_info"]["height"]
                setattr(existing_video_file, "resolution", f"{width}x{height}")

                setattr(existing_video_file, "is_processed", True)
                setattr(
                    existing_video_file,
                    "updated_at",
                    datetime.now(timezone.utc),
                )

                video_file_id = existing_video_file.id
                logger.info(f"更新现有VideoFile记录: {video_file_id}")
            else:
                # 创建新的VideoFile记录
                width = file_result["video_info"]["width"]
                height = file_result["video_info"]["height"]
                video_file = VideoFile(
                    task_id=task_id,
                    user_id=user_id,
                    filename=f"video_{task_id}.mp4",
                    original_filename=f"video_{task_id}.mp4",
                    file_size=file_result["file_size"],
                    duration=file_result["video_info"]["duration"],
                    resolution=f"{width}x{height}",
                    format="mp4",
                    original_video_url=download_url,
                    oss_key=file_result["video_oss_key"],
                    oss_url=file_result["video_url"],
                    thumbnail_oss_key=file_result["thumbnail_oss_key"],
                    thumbnail_oss_url=file_result["thumbnail_url"],
                    is_processed=True,
                )

                db.add(video_file)
                logger.info("创建新的VideoFile记录")

            # 4. 更新VideoTask记录
            setattr(task, "status", TaskStatus.SUCCESS)
            setattr(task, "video_url", file_result["video_url"])
            setattr(task, "thumbnail_url", file_result["thumbnail_url"])
            setattr(task, "error_message", None)
            setattr(task, "updated_at", datetime.now(timezone.utc))
            setattr(task, "completed_at", datetime.now(timezone.utc))

            # 5. 提交数据库更改
            db.commit()

            logger.info(f"任务 {task_id} 同步成功")
            return True

        except Exception as e:
            logger.error(f"任务 {task.id} 同步失败: {e}")
            db.rollback()
            return False

    async def sync_tasks(self, task_ids: Optional[List[int]] = None) -> dict:
        """同步视频任务

        Args:
            task_ids: 指定的任务ID列表，为None时同步所有失败任务

        Returns:
            同步结果统计
        """
        db = SessionLocal()
        try:
            # 获取需要同步的任务
            tasks = self.get_failed_tasks(db, task_ids)

            if not tasks:
                logger.info("没有找到需要同步的任务")
                return {"total": 0, "success": 0, "failed": 0}

            logger.info(f"找到 {len(tasks)} 个需要同步的任务")

            # 显示任务信息
            for task in tasks:
                prompt = getattr(task, "prompt", "N/A")[:50]
                logger.info(f"任务 {task.id}: {prompt}...")

            # 同步任务
            success_count = 0
            failed_count = 0

            for task in tasks:
                success = await self.sync_single_task(db, task)
                if success:
                    success_count += 1
                else:
                    failed_count += 1

            logger.info(
                f"同步完成: 总计 {len(tasks)}, 成功 {success_count}, "
                f"失败 {failed_count}"
            )

            return {
                "total": len(tasks),
                "success": success_count,
                "failed": failed_count,
            }

        finally:
            db.close()


async def main():
    """主函数"""
    parser = argparse.ArgumentParser(description="重新同步失败的视频任务")
    parser.add_argument(
        "--task-ids",
        nargs="*",
        type=int,
        help="指定要同步的任务ID列表，不指定则同步所有失败任务",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="仅显示将要同步的任务，不执行实际同步",
    )

    args = parser.parse_args()

    # 检查数据库连接
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        logger.info("数据库连接正常")
    except Exception as e:
        logger.error(f"数据库连接失败: {e}")
        return 1

    # 创建同步服务
    sync_service = VideoSyncService()

    if args.dry_run:
        # 仅显示任务信息
        db = SessionLocal()
        try:
            tasks = sync_service.get_failed_tasks(db, args.task_ids)

            if not tasks:
                logger.info("没有找到需要同步的任务")
                return 0

            logger.info(f"找到 {len(tasks)} 个需要同步的任务:")
            for task in tasks:
                prompt = getattr(task, "prompt", "N/A")[:50]
                logger.info(f"- 任务 {task.id}: {prompt}...")

            return 0
        finally:
            db.close()
    else:
        # 执行同步
        result = await sync_service.sync_tasks(args.task_ids)

        if result["failed"] > 0:
            return 1
        else:
            return 0


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
