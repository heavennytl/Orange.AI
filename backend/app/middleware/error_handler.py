"""
全局错误处理中间件
处理应用中的各种异常并返回统一格式的错误响应
"""

import logging
import traceback
from typing import Dict, Any

from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger(__name__)


class ErrorHandlerMiddleware(BaseHTTPMiddleware):
    """全局错误处理中间件"""

    async def dispatch(self, request: Request, call_next):
        try:
            response = await call_next(request)
            return response
        except HTTPException as exc:
            # 处理HTTP异常
            return await self._handle_http_exception(request, exc)
        except Exception as exc:
            # 处理其他所有异常
            return await self._handle_generic_exception(request, exc)

    async def _handle_http_exception(
        self, request: Request, exc: HTTPException
    ) -> JSONResponse:
        """处理HTTP异常"""

        # 记录错误日志
        user_id = await self._get_user_id(request)
        logger.warning(
            f"HTTP异常 {exc.status_code}: {exc.detail} | "
            f"用户: {user_id} | 路径: {request.url.path}"
        )

        # 返回统一错误格式
        error_response = {
            "success": False,
            "error": {
                "code": exc.status_code,
                "message": exc.detail,
                "type": "http_error",
            },
            "data": None,
        }

        return JSONResponse(
            status_code=exc.status_code, content=error_response
        )

    async def _handle_generic_exception(
        self, request: Request, exc: Exception
    ) -> JSONResponse:
        """处理通用异常"""

        # 记录详细错误日志
        user_id = await self._get_user_id(request)
        error_traceback = traceback.format_exc()

        logger.error(
            f"未处理异常: {str(exc)} | "
            f"用户: {user_id} | 路径: {request.url.path} | "
            f"堆栈: {error_traceback}"
        )

        # 根据异常类型返回不同错误信息
        error_code, error_message = self._classify_exception(exc)

        error_response = {
            "success": False,
            "error": {
                "code": error_code,
                "message": error_message,
                "type": "server_error",
            },
            "data": None,
        }

        return JSONResponse(status_code=error_code, content=error_response)

    def _classify_exception(self, exc: Exception) -> tuple[int, str]:
        """根据异常类型分类返回错误码和消息"""

        exc_message = str(exc)

        # 数据库相关错误
        if (
            "database" in exc_message.lower()
            or "connection" in exc_message.lower()
        ):
            return 503, "数据库服务暂时不可用，请稍后重试"

        # Redis连接错误
        if "redis" in exc_message.lower():
            return 503, "缓存服务暂时不可用，请稍后重试"

        # 外部API错误 (MiniMax, PayPal等)
        if any(
            keyword in exc_message.lower()
            for keyword in ["minimax", "paypal", "api"]
        ):
            return 502, "外部服务暂时不可用，请稍后重试"

        # 文件处理错误
        if any(
            keyword in exc_message.lower()
            for keyword in ["file", "upload", "oss"]
        ):
            return 400, "文件处理失败，请检查文件格式和大小"

        # 权限错误
        if (
            "permission" in exc_message.lower()
            or "unauthorized" in exc_message.lower()
        ):
            return 403, "权限不足，请检查登录状态"

        # 验证错误
        if "validation" in exc_message.lower():
            return 400, "请求参数验证失败，请检查输入数据"

        # 默认服务器错误
        return 500, "服务器内部错误，请联系技术支持"

    async def _get_user_id(self, request: Request) -> str:
        """获取当前用户ID用于日志记录"""
        try:
            # 尝试从请求中获取用户信息
            authorization = request.headers.get("Authorization")
            if authorization and authorization.startswith("Bearer "):
                # 简化处理，避免导入依赖问题
                return "authenticated_user"
        except Exception:
            pass

        return "anonymous"


class BusinessException(Exception):
    """业务异常基类"""

    def __init__(
        self, message: str, code: int = 400, error_type: str = "business_error"
    ):
        self.message = message
        self.code = code
        self.error_type = error_type
        super().__init__(message)


class QuotaExceededException(BusinessException):
    """额度超限异常"""

    def __init__(self, message: str = "您的生成额度已用完，请升级套餐"):
        super().__init__(message, 402, "quota_exceeded")


class InvalidFileException(BusinessException):
    """无效文件异常"""

    def __init__(self, message: str = "文件格式不正确或文件损坏"):
        super().__init__(message, 400, "invalid_file")


class PaymentFailedException(BusinessException):
    """支付失败异常"""

    def __init__(self, message: str = "支付处理失败，请重试"):
        super().__init__(message, 402, "payment_failed")


class APIRateLimitException(BusinessException):
    """API限流异常"""

    def __init__(self, message: str = "请求过于频繁，请稍后重试"):
        super().__init__(message, 429, "rate_limit_exceeded")


# 错误处理工具函数
def format_error_response(
    success: bool = False,
    code: int = 500,
    message: str = "发生未知错误",
    error_type: str = "unknown_error",
    data: Any = None,
) -> Dict[str, Any]:
    """格式化错误响应"""

    return {
        "success": success,
        "error": {"code": code, "message": message, "type": error_type},
        "data": data,
    }


def format_success_response(
    data: Any = None, message: str = "操作成功"
) -> Dict[str, Any]:
    """格式化成功响应"""

    return {"success": True, "message": message, "data": data, "error": None}
 