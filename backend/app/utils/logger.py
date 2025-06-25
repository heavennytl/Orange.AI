import logging
import sys


# 配置日志格式
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)

# 创建logger实例
logger = logging.getLogger("orange-ai")

# 设置日志级别
logger.setLevel(logging.INFO)


def get_logger(name: str = "orange-ai") -> logging.Logger:
    """获取日志记录器"""
    return logging.getLogger(name)
