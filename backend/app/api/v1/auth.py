"""
认证相关API端点
"""

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Response,
    Request,
)
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from jose import jwt, JWTError
from pydantic import BaseModel, EmailStr
from typing import Optional

from app.database import get_db
from app.models.user import User
from app.core.auth import AuthService
from app.services.email_service import EmailService
from app.config import settings
from app.utils.logger import logger

router = APIRouter()


# 简化的Pydantic模型
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    username: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    username: Optional[str] = None
    is_active: bool = True
    created_at: Optional[datetime] = None
    full_name: Optional[str] = None
    language: Optional[str] = None

    class Config:
        from_attributes = True


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class EmailVerificationRequest(BaseModel):
    token: str


class ResendVerificationRequest(BaseModel):
    email: EmailStr


@router.post("/register")
async def register_user(
    user_data: UserRegister,
    response: Response,
    db: Session = Depends(get_db),
):
    """用户注册"""
    try:
        # 检查邮箱是否已存在
        existing_user = (
            db.query(User).filter(User.email == user_data.email).first()
        )
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="邮箱已被注册"
            )

        # 创建用户
        hashed_password = AuthService.get_password_hash(user_data.password)
        user = User(
            email=user_data.email,
            password_hash=hashed_password,
            full_name=user_data.username or user_data.email.split("@")[0],
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        # 创建免费订阅
        try:
            from app.services.subscription_service import SubscriptionService

            subscription_service = SubscriptionService(db)
            subscription_service.create_free_subscription(user.id)
        except Exception as e:
            logger.warning(f"创建免费订阅失败: {e}")

        # 生成token并设置httpOnly cookie
        access_token = AuthService.create_access_token(
            data={"sub": str(user.id)}
        )
        refresh_token = AuthService.create_refresh_token(
            data={"sub": str(user.id)}
        )

        # 🔥 发送邮箱验证邮件
        try:
            verification_token = AuthService.create_email_verification_token(
                user.email
            )
            EmailService.send_email_verification(
                user.email, verification_token
            )
            logger.info(f"邮箱验证邮件已发送: {user.email}")
        except Exception as e:
            logger.error(f"发送验证邮件失败: {e}")
            # 不阻断注册流程，但记录错误

        # 设置httpOnly cookie
        _set_auth_cookies(response, access_token, refresh_token)

        logger.info(f"用户注册成功: {user.email}")

        return {
            "message": "注册成功，请查收验证邮件",
            "user": UserResponse.model_validate(user),
            "email_sent": True
        }

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"注册失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="注册失败",
        )


@router.post("/login")
async def login_user(
    user_data: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
):
    """用户登录"""
    try:
        # 验证用户凭据
        user = db.query(User).filter(User.email == user_data.email).first()

        if not user or not AuthService.verify_password(
            user_data.password, user.password_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="邮箱或密码错误",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # 🔥 检查邮箱是否已验证
        if not user.email_verified:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="请先验证您的邮箱地址后再登录",
            )

        # 生成token并设置httpOnly cookie
        access_token = AuthService.create_access_token(
            data={"sub": str(user.id)}
        )
        refresh_token = AuthService.create_refresh_token(
            data={"sub": str(user.id)}
        )

        # 设置httpOnly cookie
        _set_auth_cookies(response, access_token, refresh_token)

        # 更新最后登录时间
        user.last_login = datetime.now(timezone.utc)
        db.commit()

        logger.info(f"用户登录成功: {user.email}")

        # 返回用户信息，不再返回token
        return {"message": "登录成功", "user": UserResponse.model_validate(user)}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"登录失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="登录失败",
        )


@router.post("/logout")
async def logout_user(response: Response):
    """用户登出"""
    try:
        # 清除httpOnly cookie
        _clear_auth_cookies(response)

        return {"message": "登出成功"}

    except Exception as e:
        logger.error(f"登出失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="登出失败",
        )


@router.post("/refresh")
async def refresh_token(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """刷新访问令牌"""
    try:
        # 从cookie中获取refresh token
        refresh_token_value = request.cookies.get("refresh_token")

        if not refresh_token_value:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="刷新令牌不存在",
            )

        try:
            # 验证refresh token
            payload = jwt.decode(
                refresh_token_value,
                settings.SECRET_KEY,
                algorithms=[settings.ALGORITHM],
            )

            # 检查token类型
            if payload.get("type") != "refresh":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="无效的刷新令牌类型",
                )

            user_id = payload.get("sub")
            if user_id is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="无效的刷新令牌",
                )

        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="无效的刷新令牌",
            )

        # 验证用户是否存在
        user = db.query(User).filter(User.id == int(user_id)).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在"
            )

        # 生成新的token并设置cookie
        new_access_token = AuthService.create_access_token(
            data={"sub": str(user.id)}
        )
        new_refresh_token = AuthService.create_refresh_token(
            data={"sub": str(user.id)}
        )

        _set_auth_cookies(response, new_access_token, new_refresh_token)

        return {"message": "令牌刷新成功"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"刷新令牌失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="刷新令牌失败",
        )


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    request: Request,
    db: Session = Depends(get_db),
):
    """获取当前用户信息"""
    try:
        # 从cookie中获取access token
        access_token = request.cookies.get("access_token")

        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="未认证"
            )

        # 验证token
        try:
            payload = jwt.decode(
                access_token,
                settings.SECRET_KEY,
                algorithms=[settings.ALGORITHM],
            )

            # 检查token类型
            if payload.get("type") != "access":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="无效的访问令牌类型",
                )

            user_id = payload.get("sub")
            if user_id is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="无效的访问令牌",
                )

        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="无效的访问令牌",
            )

        # 获取用户信息
        user = db.query(User).filter(User.id == int(user_id)).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在"
            )

        return UserResponse.model_validate(user)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取用户信息失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取用户信息失败",
        )


def _set_auth_cookies(
    response: Response, access_token: str, refresh_token: str
):
    """设置认证相关的httpOnly cookie"""
    # 设置access token cookie
    response.set_cookie(
        key="access_token",
        value=access_token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # 8小时 (480分钟)
        httponly=True,  # 防止XSS攻击
        secure=not settings.DEBUG,  # 生产环境使用HTTPS
        samesite="lax",  # CSRF保护
        path="/",
    )

    # 设置refresh token cookie
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,  # 30天
        httponly=True,  # 防止XSS攻击
        secure=not settings.DEBUG,  # 生产环境使用HTTPS
        samesite="lax",  # CSRF保护
        path="/",
    )


def _clear_auth_cookies(response: Response):
    """清除认证相关的cookie"""
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/")


@router.post("/forgot-password")
async def forgot_password(
    request_data: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    """发送密码重置邮件"""
    try:
        # 查找用户
        user = db.query(User).filter(User.email == request_data.email).first()

        if not user:
            # 为了安全，即使用户不存在也返回成功消息
            return {"message": "如果该邮箱存在，重置邮件已发送"}

        # 生成重置token
        reset_token = AuthService.create_password_reset_token(user.email)

        # 发送重置邮件
        EmailService.send_password_reset(user.email, reset_token)

        logger.info(f"密码重置邮件已发送: {user.email}")

        return {"message": "重置邮件已发送，请查收"}

    except Exception as e:
        logger.error(f"发送密码重置邮件失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="发送重置邮件失败"
        )


@router.post("/reset-password")
async def reset_password(
    request_data: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """重置密码"""
    try:
        # 验证token
        try:
            payload = jwt.decode(
                request_data.token,
                settings.SECRET_KEY,
                algorithms=[settings.ALGORITHM]
            )
            user_email = payload.get("email")
            token_type = payload.get("type")

            if not user_email or token_type != "password_reset":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="无效的重置token"
                )

        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="无效或过期的重置token"
            )

        # 查找用户
        user = db.query(User).filter(User.email == user_email).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="用户不存在"
            )

        # 更新密码
        user.password_hash = AuthService.get_password_hash(
            request_data.new_password
        )
        db.commit()

        logger.info(f"用户密码重置成功: {user.email}")

        return {"message": "密码重置成功"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"密码重置失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="密码重置失败"
        )


@router.post("/verify-email")
async def verify_email(
    request_data: EmailVerificationRequest,
    db: Session = Depends(get_db),
):
    """验证邮箱"""
    try:
        # 验证token
        try:
            payload = jwt.decode(
                request_data.token,
                settings.SECRET_KEY,
                algorithms=[settings.ALGORITHM]
            )
            user_email = payload.get("email")
            token_type = payload.get("type")

            if not user_email or token_type != "email_verify":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="无效的验证token"
                )

        except JWTError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="无效或过期的验证token"
            )

        # 查找用户
        user = db.query(User).filter(User.email == user_email).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="用户不存在"
            )

        # 更新邮箱验证状态
        user.email_verified = True
        db.commit()

        logger.info(f"用户邮箱验证成功: {user.email}")

        return {"message": "邮箱验证成功"}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"邮箱验证失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="邮箱验证失败"
        )


@router.post("/resend-verification")
async def resend_verification_email(
    request_data: ResendVerificationRequest,
    db: Session = Depends(get_db),
):
    """重新发送验证邮件"""
    try:
        # 查找用户
        user = db.query(User).filter(User.email == request_data.email).first()

        if not user:
            # 为了安全，即使用户不存在也返回成功消息
            return {"message": "如果该邮箱已注册，验证邮件已发送"}

        # 检查是否已经验证
        if user.email_verified:
            return {"message": "该邮箱已经验证过了"}

        # 发送验证邮件
        try:
            verification_token = AuthService.create_email_verification_token(
                user.email
            )
            EmailService.send_email_verification(
                user.email, verification_token
            )
            logger.info(f"重新发送验证邮件: {user.email}")
        except Exception as e:
            logger.error(f"重新发送验证邮件失败: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="发送验证邮件失败"
            )

        return {"message": "验证邮件已重新发送，请查收"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"重新发送验证邮件失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="重新发送验证邮件失败"
        )
