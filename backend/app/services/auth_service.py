from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import select
import secrets

from app.models.user import User, EmailToken
from app.core.auth import AuthService
from app.services.email_service import EmailService

class AuthBusinessService:
    """认证业务服务类"""
    
    def __init__(self, db: Session):
        self.db = db
        self.email_service = EmailService()
    
    def get_user_by_email(self, email: str) -> Optional[User]:
        """根据邮箱获取用户"""
        return self.db.query(User).filter(User.email == email).first()
    
    def get_user_by_id(self, user_id: int) -> Optional[User]:
        """根据ID获取用户"""
        return self.db.query(User).filter(User.id == user_id).first()
    
    def create_user(self, user_data) -> User:
        """创建新用户"""
        # 创建用户对象
        user = User(
            email=user_data.email,
            password_hash=AuthService.get_password_hash(user_data.password),
            full_name=user_data.full_name,
            language=user_data.language
        )
        
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        
        # 创建免费订阅
        self._create_free_subscription(user.id)
        
        return user
    
    def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """验证用户登录"""
        user = self.get_user_by_email(email)
        if not user:
            return None
        
        if not AuthService.verify_password(password, user.password_hash):
            return None
        
        return user
    
    def send_email_verification(self, email: str) -> bool:
        """发送邮箱验证邮件"""
        try:
            # 生成验证令牌
            token = AuthService.create_email_verification_token(email)
            
            # 发送邮件（同步调用）
            return self.email_service.send_verification_email(email, token)
        except Exception:
            return False
    
    def verify_user_email(self, email: str) -> bool:
        """验证用户邮箱"""
        user = self.get_user_by_email(email)
        if not user:
            return False
        
        user.email_verified = True
        self.db.commit()
        return True
    
    def send_password_reset(self, email: str) -> bool:
        """发送密码重置邮件"""
        try:
            # 生成重置令牌
            token = AuthService.create_password_reset_token(email)
            
            # 发送邮件（同步调用）
            return self.email_service.send_password_reset_email(email, token)
        except Exception:
            return False
    
    def reset_user_password(self, email: str, new_password: str) -> bool:
        """重置用户密码"""
        user = self.get_user_by_email(email)
        if not user:
            return False
        
        user.password_hash = AuthService.get_password_hash(new_password)
        self.db.commit()
        return True
    
    def _create_free_subscription(self, user_id: int):
        """为新用户创建免费订阅"""
        # 暂时简化，后续在Day2实现完整订阅系统
        print(f"[DEBUG] Creating free subscription for user {user_id}")
        pass
