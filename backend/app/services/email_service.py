"""
邮件服务
"""

import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings


class EmailService:
    """邮件服务类"""

    @staticmethod
    def send_email(to_email: str, subject: str, body: str) -> bool:
        """发送邮件"""
        from app.utils.logger import logger

        try:
            logger.info(f"开始发送邮件到: {to_email}, 主题: {subject}")

            # 创建邮件对象
            msg = MIMEMultipart()
            msg["From"] = settings.SMTP_USER
            msg["To"] = to_email
            msg["Subject"] = subject

            # 添加邮件正文
            msg.attach(MIMEText(body, "html"))

            # 连接SMTP服务器并发送邮件
            logger.info(
                f"连接SMTP服务器: {settings.SMTP_HOST}:{settings.SMTP_PORT}"
            )
            server = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT)

            logger.info(f"使用用户名登录: {settings.SMTP_USER}")
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)

            text = msg.as_string()
            server.sendmail(settings.SMTP_USER, to_email, text)
            server.quit()

            logger.info(f"邮件发送成功: {to_email}")
            return True
        except Exception as e:
            logger.error(f"邮件发送失败到 {to_email}: {e}")
            logger.error(
                f"SMTP配置: {settings.SMTP_HOST}:{settings.SMTP_PORT}, "
                f"用户: {settings.SMTP_USER}"
            )
            return False

    @staticmethod
    def send_email_verification(email: str, token: str) -> bool:
        """发送邮箱验证邮件"""
        subject = "验证您的邮箱地址"
        verification_link = (
            f"{settings.FRONTEND_URL}/verify-email?token={token}"
        )
        body = f"""
        <h2>欢迎注册我们的服务！</h2>
        <p>请点击下面的链接来验证您的邮箱地址：</p>
        <a href="{verification_link}">验证邮箱</a>
        <p>如果您没有注册账户，请忽略此邮件。</p>
        """

        return EmailService.send_email(email, subject, body)

    @staticmethod
    def send_password_reset(email: str, token: str) -> bool:
        """发送密码重置邮件"""
        subject = "重置您的密码"
        reset_link = f"{settings.FRONTEND_URL}/reset-password?token={token}"
        body = f"""
        <h2>密码重置请求</h2>
        <p>有人请求重置您的密码。如果这是您本人操作，请点击下面的链接：</p>
        <a href="{reset_link}">重置密码</a>
        <p>如果您没有请求重置密码，请忽略此邮件。</p>
        """

        return EmailService.send_email(email, subject, body)
