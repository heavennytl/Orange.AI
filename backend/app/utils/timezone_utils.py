"""
时区处理工具模块

为全球化产品提供统一的时区处理功能
- 数据库存储：统一使用UTC时间
- 用户显示：根据用户时区转换显示
- 业务逻辑：统一使用UTC时间计算
"""

from datetime import datetime, timezone
from typing import Optional
from zoneinfo import ZoneInfo


class TimezoneUtils:
    """时区处理工具类"""

    @staticmethod
    def utc_now() -> datetime:
        """获取当前UTC时间

        Returns:
            当前UTC时间（timezone-aware）
        """
        return datetime.now(timezone.utc)

    @staticmethod
    def ensure_utc(dt: datetime) -> datetime:
        """确保datetime对象是UTC时区

        Args:
            dt: 输入的datetime对象

        Returns:
            UTC时区的datetime对象
        """
        if dt.tzinfo is None:
            # 如果是naive datetime，假设它是UTC时间
            return dt.replace(tzinfo=timezone.utc)
        elif dt.tzinfo != timezone.utc:
            # 如果不是UTC时区，转换为UTC
            return dt.astimezone(timezone.utc)
        return dt

    @staticmethod
    def to_user_timezone(utc_dt: datetime, user_timezone: str) -> datetime:
        """将UTC时间转换为用户时区时间

        Args:
            utc_dt: UTC时间
            user_timezone: 用户时区字符串，如 "Asia/Shanghai"

        Returns:
            用户时区的datetime对象
        """
        if utc_dt.tzinfo is None:
            utc_dt = utc_dt.replace(tzinfo=timezone.utc)

        try:
            user_tz = ZoneInfo(user_timezone)
            return utc_dt.astimezone(user_tz)
        except Exception:
            # 如果时区无效，返回UTC时间
            return utc_dt

    @staticmethod
    def from_user_timezone(local_dt: datetime, user_timezone: str) -> datetime:
        """将用户时区时间转换为UTC时间

        Args:
            local_dt: 用户本地时间
            user_timezone: 用户时区字符串

        Returns:
            UTC时间
        """
        try:
            if local_dt.tzinfo is None:
                # 如果是naive datetime，添加用户时区信息
                user_tz = ZoneInfo(user_timezone)
                local_dt = local_dt.replace(tzinfo=user_tz)

            return local_dt.astimezone(timezone.utc)
        except Exception:
            # 如果转换失败，假设输入已经是UTC时间
            return TimezoneUtils.ensure_utc(local_dt)

    @staticmethod
    def format_iso8601(dt: datetime) -> str:
        """格式化为ISO 8601字符串（用于API响应）

        Args:
            dt: datetime对象

        Returns:
            ISO 8601格式字符串，如 "2024-01-15T10:30:00Z"
        """
        utc_dt = TimezoneUtils.ensure_utc(dt)
        return utc_dt.strftime('%Y-%m-%dT%H:%M:%SZ')

    @staticmethod
    def parse_iso8601(iso_string: str) -> datetime:
        """解析ISO 8601字符串为UTC datetime

        Args:
            iso_string: ISO 8601格式字符串

        Returns:
            UTC时间的datetime对象
        """
        try:
            # 处理带Z后缀的UTC时间
            if iso_string.endswith('Z'):
                dt = datetime.fromisoformat(iso_string[:-1])
                return dt.replace(tzinfo=timezone.utc)

            # 处理带时区信息的时间
            dt = datetime.fromisoformat(iso_string)
            return TimezoneUtils.ensure_utc(dt)
        except Exception:
            # 解析失败，返回当前UTC时间
            return TimezoneUtils.utc_now()

    @staticmethod
    def get_common_timezones() -> dict:
        """获取常用时区列表

        Returns:
            时区字典，键为显示名称，值为时区标识符
        """
        return {
            "UTC": "UTC",
            "北京时间": "Asia/Shanghai",
            "东京时间": "Asia/Tokyo",
            "纽约时间": "America/New_York",
            "洛杉矶时间": "America/Los_Angeles",
            "伦敦时间": "Europe/London",
            "巴黎时间": "Europe/Paris",
            "悉尼时间": "Australia/Sydney",
            "新加坡时间": "Asia/Singapore",
            "首尔时间": "Asia/Seoul",
            "孟买时间": "Asia/Kolkata",
            "迪拜时间": "Asia/Dubai",
            "莫斯科时间": "Europe/Moscow",
            "圣保罗时间": "America/Sao_Paulo",
            "墨西哥城时间": "America/Mexico_City",
        }

    @staticmethod
    def is_valid_timezone(timezone_str: str) -> bool:
        """验证时区字符串是否有效

        Args:
            timezone_str: 时区字符串

        Returns:
            是否为有效时区
        """
        try:
            ZoneInfo(timezone_str)
            return True
        except Exception:
            return False

    @staticmethod
    def get_timezone_offset(
        timezone_str: str, dt: Optional[datetime] = None
    ) -> str:
        """获取时区偏移量字符串

        Args:
            timezone_str: 时区字符串
            dt: 指定时间点（用于处理夏令时），默认为当前时间

        Returns:
            偏移量字符串，如 "+08:00"
        """
        try:
            if dt is None:
                dt = TimezoneUtils.utc_now()

            tz = ZoneInfo(timezone_str)
            local_dt = dt.astimezone(tz)
            offset = local_dt.strftime('%z')

            # 格式化为 +08:00 形式
            if len(offset) == 5:
                return f"{offset[:3]}:{offset[3:]}"
            return offset
        except Exception:
            return "+00:00"


# 创建全局实例，方便导入使用
timezone_utils = TimezoneUtils()

# 便捷函数
utc_now = TimezoneUtils.utc_now
ensure_utc = TimezoneUtils.ensure_utc
format_iso8601 = TimezoneUtils.format_iso8601
parse_iso8601 = TimezoneUtils.parse_iso8601
to_user_timezone = TimezoneUtils.to_user_timezone
from_user_timezone = TimezoneUtils.from_user_timezone
