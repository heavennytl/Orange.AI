import logging
import logging.handlers
import os
import sys
from pathlib import Path


def setup_logging():
    """设置生产环境日志配置"""
    # 从环境变量获取日志配置
    log_level = os.getenv("LOG_LEVEL", "INFO").upper()
    log_dir = os.getenv("LOG_DIR", "/var/www/OrangeAI/logs")
    log_file = os.getenv("LOG_FILE", "/var/www/OrangeAI/logs/app.log")
    max_size = int(os.getenv("LOG_MAX_SIZE", "10485760"))  # 10MB
    backup_count = int(os.getenv("LOG_BACKUP_COUNT", "5"))

    # 确保日志目录存在
    Path(log_dir).mkdir(parents=True, exist_ok=True)

    # 创建格式化器
    formatter = logging.Formatter(
        "%(asctime)s - %(name)s - %(levelname)s - "
        "%(process)d - %(thread)d - %(message)s"
    )

    # 创建根日志记录器
    root_logger = logging.getLogger()
    root_logger.setLevel(getattr(logging, log_level))

    # 清除现有处理器
    root_logger.handlers.clear()

    # 控制台处理器（仅在开发环境或DEBUG模式下）
    if os.getenv("DEBUG", "false").lower() == "true":
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setLevel(logging.DEBUG)
        console_handler.setFormatter(formatter)
        root_logger.addHandler(console_handler)

    # 文件处理器（生产环境）
    file_handler = logging.handlers.RotatingFileHandler(
        log_file,
        maxBytes=max_size,
        backupCount=backup_count,
        encoding='utf-8'
    )
    file_handler.setLevel(getattr(logging, log_level))
    file_handler.setFormatter(formatter)
    root_logger.addHandler(file_handler)

    # 错误日志单独文件
    error_log_file = os.path.join(log_dir, "error.log")
    error_handler = logging.handlers.RotatingFileHandler(
        error_log_file,
        maxBytes=max_size,
        backupCount=backup_count,
        encoding='utf-8'
    )
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(formatter)
    root_logger.addHandler(error_handler)


# 初始化日志配置
setup_logging()

# 创建logger实例
logger = logging.getLogger("orange-ai")


def get_logger(name: str = "orange-ai") -> logging.Logger:
    """获取日志记录器"""
    return logging.getLogger(name)
