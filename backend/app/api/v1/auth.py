"""
认证相关API端点
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.core.auth import AuthService
from app.database import get_db
from app.services.auth_service import AuthBusinessService

router = APIRouter()
security = HTTPBearer()


# Pydantic模型
class UserRegister(BaseModel):
    """用户注册模型"""

    email: EmailStr
    password: str
    full_name: Optional[str] = None
    language: str = "en"


class UserLogin(BaseModel):
    """用户登录模型"""

    email: EmailStr
    password: str


class Token(BaseModel):
    """令牌响应模型"""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """用户响应模型"""

    id: int
    email: str
    full_name: Optional[str]
    language: str
    is_active: bool
    email_verified: bool

    class Config:
        from_attributes = True


class ForgotPasswordRequest(BaseModel):
    """忘记密码请求模型"""

    email: EmailStr


class VerifyEmailRequest(BaseModel):
    """邮箱验证请求模型"""

    token: str


class ResetPasswordRequest(BaseModel):
    """重置密码请求模型"""

    token: str
    new_password: str


@router.post("/register", response_model=dict)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """用户注册"""
    auth_service = AuthBusinessService(db)

    # 检查邮箱是否已存在
    existing_user = auth_service.get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # 创建用户
    user = auth_service.create_user(
        email=user_data.email,
        password=user_data.password,
        full_name=user_data.full_name,
        language=user_data.language,
    )

    # 发送邮箱验证邮件
    auth_service.send_email_verification(user_data.email)

    return {
        "message": (
            "User created successfully. "
            "Please check your email for verification."
        ),
        "user_id": user.id,
    }


@router.post("/login", response_model=Token)
def login(user_data: UserLogin, db: Session = Depends(get_db)):
    """用户登录"""
    auth_service = AuthBusinessService(db)

    # 验证用户
    user = auth_service.authenticate_user(user_data.email, user_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user"
        )

    # 检查邮箱验证状态
    if not user.email_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Email not verified. Please check your email and click the "
                "verification link."
            ),
        )

    # 创建令牌
    access_token = AuthService.create_access_token(data={"sub": str(user.id)})
    refresh_token = AuthService.create_refresh_token(
        data={"sub": str(user.id)}
    )

    return Token(access_token=access_token, refresh_token=refresh_token)


@router.get("/me", response_model=UserResponse)
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    """获取当前用户信息"""
    auth_service = AuthBusinessService(db)

    # 验证令牌
    payload = AuthService.verify_token(credentials.credentials)
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token"
        )
    user_id = int(sub)

    # 获取用户
    user = auth_service.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )

    return UserResponse.from_orm(user)


@router.post("/verify-email")
def verify_email(request: VerifyEmailRequest, db: Session = Depends(get_db)):
    """邮箱验证"""
    auth_service = AuthBusinessService(db)

    try:
        # 验证令牌
        payload = AuthService.verify_token(request.token, "email_verify")
        email = payload.get("email")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token"
            )

        # 验证邮箱
        success = auth_service.verify_user_email(email)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        return {"message": "Email verified successfully"}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired token",
        )


@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest, db: Session = Depends(get_db)
):
    """忘记密码"""
    auth_service = AuthBusinessService(db)

    # 检查用户是否存在
    user = auth_service.get_user_by_email(request.email)
    if user:
        # 发送密码重置邮件
        auth_service.send_password_reset(request.email)

    # 无论用户是否存在都返回成功，避免暴露用户信息
    return {
        "message": ("If the email exists, a password reset link has been sent")
    }


@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest, db: Session = Depends(get_db)
):
    """重置密码"""
    auth_service = AuthBusinessService(db)

    try:
        # 验证令牌
        payload = AuthService.verify_token(request.token, "password_reset")
        email = payload.get("email")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token"
            )

        # 重置密码
        success = auth_service.reset_user_password(email, request.new_password)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )

        return {"message": "Password reset successfully"}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired token",
        )
