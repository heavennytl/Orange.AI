import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional

from app.config import settings

class EmailService:
    """邮件服务类"""
    
    def __init__(self):
        self.smtp_host = settings.SMTP_HOST
        self.smtp_port = settings.SMTP_PORT
        self.smtp_user = settings.SMTP_USER
        self.smtp_password = settings.SMTP_PASSWORD
        self.from_email = settings.FROM_EMAIL
    
    def send_verification_email(self, to_email: str, token: str) -> bool:
        """发送邮箱验证邮件"""
        subject = "Orange.ai - Email Verification"
        
        # 邮件内容
        html_content = f"""
        <html>
        <body>
            <h2>Welcome to Orange.ai!</h2>
            <p>Please click the link below to verify your email address:</p>
            <a href="https://orange.ai/verify-email?token={token}">Verify Email</a>
            <p>If you didn't create an account, please ignore this email.</p>
        </body>
        </html>
        """
        
        return self._send_email(to_email, subject, html_content)
    
    def send_password_reset_email(self, to_email: str, token: str) -> bool:
        """发送密码重置邮件"""
        subject = "Orange.ai - Password Reset"
        
        # 邮件内容
        html_content = f"""
        <html>
        <body>
            <h2>Password Reset Request</h2>
            <p>Please click the link below to reset your password:</p>
            <a href="https://orange.ai/reset-password?token={token}">Reset Password</a>
            <p>This link will expire in 15 minutes.</p>
            <p>If you didn't request this, please ignore this email.</p>
        </body>
        </html>
        """
        
        return self._send_email(to_email, subject, html_content)
    
    def _send_email(self, to_email: str, subject: str, html_content: str) -> bool:
        """发送邮件的通用方法"""
        try:
            # 创建邮件
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = self.from_email
            msg['To'] = to_email
            
            # 添加HTML内容
            html_part = MIMEText(html_content, 'html')
            msg.attach(html_part)
            
            # 发送邮件（在开发环境中只打印日志）
            if settings.DEBUG:
                print(f"[EMAIL DEBUG] To: {to_email}")
                print(f"[EMAIL DEBUG] Subject: {subject}")
                print(f"[EMAIL DEBUG] Content: {html_content}")
                return True
            
            # 生产环境发送真实邮件
            if not self.smtp_user or not self.smtp_password:
                print("[EMAIL WARNING] SMTP credentials not configured")
                return False
            
            with smtplib.SMTP_SSL(self.smtp_host, self.smtp_port) as server:
                server.login(self.smtp_user, self.smtp_password)
                server.send_message(msg)
            
            return True
        except Exception as e:
            print(f"[EMAIL ERROR] Failed to send email: {e}")
            return False 