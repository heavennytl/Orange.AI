"""
时区处理测试

测试全球化产品的时区处理功能
- 数据库存储：验证UTC时间存储
- 时区转换：验证用户时区转换
- API响应：验证时间格式化
"""

import pytest
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo

from app.utils.timezone_utils import (
    TimezoneUtils,
    utc_now,
    ensure_utc,
    format_iso8601,
    parse_iso8601
)
from app.utils.response_formatter import ResponseFormatter
from app.services.video_service import VideoService
from app.models.video_task import VideoTask, TaskStatus


class TestTimezoneHandling:
    """时区处理测试类"""

    def test_utc_now_returns_timezone_aware(self):
        """测试utc_now返回timezone-aware的datetime"""
        now = utc_now()
        
        assert isinstance(now, datetime)
        assert now.tzinfo is not None
        assert now.tzinfo == timezone.utc

    def test_ensure_utc_with_naive_datetime(self):
        """测试ensure_utc处理naive datetime"""
        naive_dt = datetime(2024, 1, 15, 10, 30, 0)
        utc_dt = ensure_utc(naive_dt)
        
        assert utc_dt.tzinfo == timezone.utc
        assert utc_dt.year == 2024
        assert utc_dt.month == 1
        assert utc_dt.day == 15

    def test_ensure_utc_with_aware_datetime(self):
        """测试ensure_utc处理timezone-aware datetime"""
        # 北京时间 (UTC+8)
        beijing_tz = ZoneInfo("Asia/Shanghai")
        beijing_dt = datetime(2024, 1, 15, 18, 30, 0, tzinfo=beijing_tz)
        
        utc_dt = ensure_utc(beijing_dt)
        
        assert utc_dt.tzinfo == timezone.utc
        # 北京时间18:30 = UTC时间10:30
        assert utc_dt.hour == 10
        assert utc_dt.minute == 30

    def test_timezone_conversion_accuracy(self):
        """测试时区转换的准确性"""
        # UTC时间
        utc_dt = datetime(2024, 1, 15, 10, 30, 0, tzinfo=timezone.utc)
        
        # 转换为不同时区
        test_cases = [
            ("Asia/Shanghai", 18, 30),    # UTC+8
            ("America/New_York", 5, 30),  # UTC-5 (标准时间)
            ("Europe/London", 10, 30),    # UTC+0 (标准时间)
            ("Asia/Tokyo", 19, 30),       # UTC+9
        ]
        
        for timezone_str, expected_hour, expected_minute in test_cases:
            local_dt = TimezoneUtils.to_user_timezone(utc_dt, timezone_str)
            assert local_dt.hour == expected_hour
            assert local_dt.minute == expected_minute

    def test_iso8601_formatting(self):
        """测试ISO 8601格式化"""
        utc_dt = datetime(2024, 1, 15, 10, 30, 45, tzinfo=timezone.utc)
        iso_string = format_iso8601(utc_dt)
        
        assert iso_string == "2024-01-15T10:30:45Z"

    def test_iso8601_parsing(self):
        """测试ISO 8601解析"""
        iso_string = "2024-01-15T10:30:45Z"
        parsed_dt = parse_iso8601(iso_string)
        
        assert parsed_dt.year == 2024
        assert parsed_dt.month == 1
        assert parsed_dt.day == 15
        assert parsed_dt.hour == 10
        assert parsed_dt.minute == 30
        assert parsed_dt.second == 45
        assert parsed_dt.tzinfo == timezone.utc

    def test_common_timezones_validity(self):
        """测试常用时区的有效性"""
        common_timezones = TimezoneUtils.get_common_timezones()
        
        for display_name, timezone_str in common_timezones.items():
            assert TimezoneUtils.is_valid_timezone(timezone_str), f"Invalid timezone: {timezone_str}"

    def test_timezone_offset_calculation(self):
        """测试时区偏移量计算"""
        test_dt = datetime(2024, 7, 15, 12, 0, 0, tzinfo=timezone.utc)  # 夏季时间
        
        test_cases = [
            ("UTC", "+00:00"),
            ("Asia/Shanghai", "+08:00"),
            ("Asia/Tokyo", "+09:00"),
            ("Europe/London", "+01:00"),  # 夏令时
        ]
        
        for timezone_str, expected_offset in test_cases:
            offset = TimezoneUtils.get_timezone_offset(timezone_str, test_dt)
            assert offset == expected_offset, f"Timezone {timezone_str} offset mismatch"

    @pytest.mark.asyncio
    async def test_video_task_timezone_consistency(self, db_session, test_user, test_subscription):
        """测试视频任务的时区一致性"""
        from unittest.mock import patch
        from datetime import timedelta

        video_service = VideoService()

        with patch('app.tasks.video_tasks.process_video_generation_task.delay'):
            # 记录创建前的时间（给一点缓冲时间）
            before_creation = utc_now() - timedelta(seconds=1)

            # 创建任务
            task = await video_service.create_video_task(
                db=db_session,
                user_id=test_user.id,
                task_type="text_to_video",
                prompt="时区测试",
                model="MiniMax-Hailuo-02"
            )

            # 记录创建后的时间（给一点缓冲时间）
            after_creation = utc_now() + timedelta(seconds=1)

            # 验证创建时间在合理范围内
            task_created_at = ensure_utc(getattr(task, "created_at"))
            assert before_creation <= task_created_at <= after_creation, (
                f"Task creation time {task_created_at} not between "
                f"{before_creation} and {after_creation}"
            )

            # 验证时间是timezone-aware的
            assert task_created_at.tzinfo == timezone.utc

            # 验证创建时间与当前时间的差异在合理范围内（不超过5秒）
            time_diff = abs((utc_now() - task_created_at).total_seconds())
            assert time_diff < 5, f"Task creation time differs by {time_diff} seconds"

    def test_response_formatter_datetime_fields(self):
        """测试响应格式化器的时间字段处理"""
        # 模拟任务数据
        utc_time = datetime(2024, 1, 15, 10, 30, 0, tzinfo=timezone.utc)
        
        task_data = {
            "id": 1,
            "prompt": "测试任务",
            "created_at": utc_time,
            "updated_at": utc_time,
            "completed_at": None,
        }
        
        # 不指定用户时区（默认UTC）
        formatted_data = ResponseFormatter.format_datetime_fields(task_data)
        assert formatted_data["created_at"] == "2024-01-15T10:30:00Z"
        assert formatted_data["updated_at"] == "2024-01-15T10:30:00Z"
        assert formatted_data["completed_at"] is None

    def test_response_formatter_with_user_timezone(self):
        """测试响应格式化器的用户时区转换"""
        utc_time = datetime(2024, 1, 15, 10, 30, 0, tzinfo=timezone.utc)
        
        task_data = {
            "id": 1,
            "created_at": utc_time,
        }
        
        # 指定北京时区
        formatted_data = ResponseFormatter.format_datetime_fields(task_data, "Asia/Shanghai")
        
        # 应该包含本地时间和UTC时间
        assert "created_at" in formatted_data
        assert "created_at_utc" in formatted_data
        assert formatted_data["created_at_utc"] == "2024-01-15T10:30:00Z"

    def test_daylight_saving_time_handling(self):
        """测试夏令时处理"""
        # 测试美国东部时间的夏令时转换
        # 2024年3月10日是夏令时开始
        winter_utc = datetime(2024, 1, 15, 15, 0, 0, tzinfo=timezone.utc)  # 冬季
        summer_utc = datetime(2024, 7, 15, 15, 0, 0, tzinfo=timezone.utc)  # 夏季
        
        # 冬季：UTC-5 (EST)
        winter_local = TimezoneUtils.to_user_timezone(winter_utc, "America/New_York")
        assert winter_local.hour == 10  # 15:00 UTC = 10:00 EST
        
        # 夏季：UTC-4 (EDT)
        summer_local = TimezoneUtils.to_user_timezone(summer_utc, "America/New_York")
        assert summer_local.hour == 11  # 15:00 UTC = 11:00 EDT

    def test_edge_cases_and_error_handling(self):
        """测试边界情况和错误处理"""
        # 无效时区字符串
        assert not TimezoneUtils.is_valid_timezone("Invalid/Timezone")
        
        # 无效ISO字符串解析
        invalid_iso = "not-a-date"
        parsed = parse_iso8601(invalid_iso)
        assert isinstance(parsed, datetime)  # 应该返回当前时间而不是抛出异常
        
        # 空值处理
        formatted = ResponseFormatter.format_datetime_fields({"created_at": None})
        assert formatted["created_at"] is None

    def test_database_timezone_consistency(self, db_session):
        """测试数据库时区一致性"""
        # 创建一个测试任务记录
        test_time = utc_now()
        
        task = VideoTask(
            user_id=1,
            task_type="text_to_video",
            prompt="数据库时区测试",
            model="MiniMax-Hailuo-02",
            status=TaskStatus.PREPARING,
            credits_consumed=30,
        )
        
        db_session.add(task)
        db_session.commit()
        db_session.refresh(task)
        
        # 验证从数据库读取的时间是timezone-aware的
        stored_time = getattr(task, "created_at")
        assert stored_time is not None
        
        # 确保时间在合理范围内（考虑数据库操作耗时）
        time_diff = abs((ensure_utc(stored_time) - test_time).total_seconds())
        assert time_diff < 5  # 应该在5秒内
