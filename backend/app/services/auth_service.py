"""
认证业务服务
"""

from typing import Optional

from sqlalchemy.orm import Session

from app.core.security import get_password_hash, verify_password
from app.models.user import User
from app.services.subscription_service import SubscriptionService
from app.services.email_service import EmailService


class AuthBusinessService:
    """认证业务服务类"""

    def __init__(self, db: Session):
        self.db = db
        self.subscription_service = SubscriptionService(db)

    def create_user(
        self,
        email: str,
        password: str,
        full_name: Optional[str] = None,
        language: str = "en",
    ) -> User:
        """创建新用户"""
        # 检查用户是否已存在
        existing_user = self.db.query(User).filter(User.email == email).first()
        if existing_user:
            raise ValueError("User already exists")

        # 创建新用户
        hashed_password = get_password_hash(password)
        user = User(
            email=email,
            password_hash=hashed_password,
            full_name=full_name,
            language=language,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)

        # 为新用户创建免费订阅
        self.subscription_service.create_free_subscription(user.id)

        return user

    def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """验证用户凭据"""
        user = self.db.query(User).filter(User.email == email).first()
        if not user:
            return None

        if not verify_password(password, user.password_hash):
            return None

        return user

    def get_user_by_email(self, email: str) -> Optional[User]:
        """根据邮箱获取用户"""
        return self.db.query(User).filter(User.email == email).first()

    def get_user_by_id(self, user_id: int) -> Optional[User]:
        """根据ID获取用户"""
        return self.db.query(User).filter(User.id == user_id).first()

    def verify_user_email(self, email: str) -> bool:
        """验证用户邮箱"""
        user = self.get_user_by_email(email)
        if not user:
            return False

        user.email_verified = True
        self.db.commit()
        return True

    def reset_user_password(self, email: str, new_password: str) -> bool:
        """重置用户密码"""
        user = self.get_user_by_email(email)
        if not user:
            return False

        hashed_password = get_password_hash(new_password)
        user.password_hash = hashed_password
        self.db.commit()
        return True

    def send_email_verification(self, email: str) -> bool:
        """发送邮箱验证邮件"""
        from app.core.auth import AuthService

        # 生成邮箱验证令牌
        token = AuthService.create_email_verification_token(email)
        return EmailService.send_email_verification(email, token)

    def send_password_reset(self, email: str) -> bool:
        """发送密码重置邮件"""
        from app.core.auth import AuthService

        # 生成密码重置令牌
        token = AuthService.create_password_reset_token(email)
        return EmailService.send_password_reset(email, token)
