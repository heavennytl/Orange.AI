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
        subject = "Verify Your Email Address - Orange.ai"
        verification_link = (
            f"{settings.FRONTEND_URL}/verify-email?token={token}"
        )
        body = EmailService._get_email_verification_template(verification_link)

        return EmailService.send_email(email, subject, body)

    @staticmethod
    def send_password_reset(email: str, token: str) -> bool:
        """发送密码重置邮件"""
        subject = "Reset Your Password - Orange.ai"
        reset_link = f"{settings.FRONTEND_URL}/reset-password?token={token}"
        body = EmailService._get_password_reset_template(reset_link)

        return EmailService.send_email(email, subject, body)

    @staticmethod
    def _get_email_verification_template(verification_link: str) -> str:
        """获取邮箱验证邮件模板"""
        return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email - Orange.ai</title>
    <style>
        body {{
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                         Roboto, 'Helvetica Neue', Arial, sans-serif;
            background-color: #000000;
            color: #ffffff;
            line-height: 1.6;
        }}
        .container {{
            max-width: 600px;
            margin: 0 auto;
            background-color: #1a1a1a;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 8px 32px rgba(255, 140, 0, 0.1);
        }}
        .header {{
            background: linear-gradient(135deg, #FF8C00 0%, #FF6B00 100%);
            padding: 40px 30px;
            text-align: center;
        }}
        .logo {{
            font-size: 32px;
            font-weight: bold;
            color: #ffffff;
            margin: 0;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }}
        .content {{
            padding: 40px 30px;
        }}
        .title {{
            font-size: 24px;
            font-weight: 600;
            color: #ffffff;
            margin: 0 0 20px 0;
            text-align: center;
        }}
        .text {{
            font-size: 16px;
            color: #cccccc;
            margin: 0 0 30px 0;
            text-align: center;
        }}
        .button-container {{
            text-align: center;
            margin: 40px 0;
        }}
        .verify-button {{
            display: inline-block;
            background: linear-gradient(135deg, #FF8C00 0%, #FF6B00 100%);
            color: #ffffff;
            text-decoration: none;
            padding: 16px 32px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            box-shadow: 0 4px 16px rgba(255, 140, 0, 0.3);
            transition: all 0.3s ease;
        }}
        .verify-button:hover {{
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(255, 140, 0, 0.4);
        }}
        .footer {{
            background-color: #0f0f0f;
            padding: 30px;
            text-align: center;
            border-top: 1px solid #333;
        }}
        .footer-text {{
            font-size: 14px;
            color: #888;
            margin: 0;
        }}
        .divider {{
            height: 1px;
            background: linear-gradient(90deg, transparent 0%,
                                      #333 50%, transparent 100%);
            margin: 30px 0;
        }}
        @media (max-width: 600px) {{
            .container {{
                margin: 0 10px;
            }}
            .header, .content, .footer {{
                padding: 30px 20px;
            }}
            .title {{
                font-size: 20px;
            }}
            .verify-button {{
                padding: 14px 28px;
                font-size: 15px;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 class="logo">Orange.ai</h1>
        </div>

        <div class="content">
            <h2 class="title">Welcome to Orange.ai!</h2>
            <p class="text">
                Thank you for signing up. To complete your registration and
                start creating amazing AI-generated videos, please verify your
                email address by clicking the button below.
            </p>

            <div class="button-container">
                <a href="{verification_link}" class="verify-button">
                    Verify Email Address
                </a>
            </div>

            <div class="divider"></div>

            <p class="text" style="font-size: 14px; color: #888;">
                If you didn't create an account with Orange.ai, you can
                safely ignore this email.
            </p>
        </div>

        <div class="footer">
            <p class="footer-text">
                © 2025 Orange.ai. All rights reserved.<br>
                Create stunning AI videos with ease.
            </p>
        </div>
    </div>
</body>
</html>"""

    @staticmethod
    def _get_password_reset_template(reset_link: str) -> str:
        """获取密码重置邮件模板"""
        return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password - Orange.ai</title>
    <style>
        body {{
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                         Roboto, 'Helvetica Neue', Arial, sans-serif;
            background-color: #000000;
            color: #ffffff;
            line-height: 1.6;
        }}
        .container {{
            max-width: 600px;
            margin: 0 auto;
            background-color: #1a1a1a;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 8px 32px rgba(255, 140, 0, 0.1);
        }}
        .header {{
            background: linear-gradient(135deg, #FF8C00 0%, #FF6B00 100%);
            padding: 40px 30px;
            text-align: center;
        }}
        .logo {{
            font-size: 32px;
            font-weight: bold;
            color: #ffffff;
            margin: 0;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }}
        .content {{
            padding: 40px 30px;
        }}
        .title {{
            font-size: 24px;
            font-weight: 600;
            color: #ffffff;
            margin: 0 0 20px 0;
            text-align: center;
        }}
        .text {{
            font-size: 16px;
            color: #cccccc;
            margin: 0 0 30px 0;
            text-align: center;
        }}
        .button-container {{
            text-align: center;
            margin: 40px 0;
        }}
        .reset-button {{
            display: inline-block;
            background: linear-gradient(135deg, #FF8C00 0%, #FF6B00 100%);
            color: #ffffff;
            text-decoration: none;
            padding: 16px 32px;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            box-shadow: 0 4px 16px rgba(255, 140, 0, 0.3);
            transition: all 0.3s ease;
        }}
        .reset-button:hover {{
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(255, 140, 0, 0.4);
        }}
        .security-notice {{
            background-color: #2a2a2a;
            border-left: 4px solid #FF8C00;
            padding: 20px;
            margin: 30px 0;
            border-radius: 0 8px 8px 0;
        }}
        .security-notice h3 {{
            color: #FF8C00;
            margin: 0 0 10px 0;
            font-size: 16px;
            font-weight: 600;
        }}
        .security-notice p {{
            color: #cccccc;
            margin: 0;
            font-size: 14px;
        }}
        .footer {{
            background-color: #0f0f0f;
            padding: 30px;
            text-align: center;
            border-top: 1px solid #333;
        }}
        .footer-text {{
            font-size: 14px;
            color: #888;
            margin: 0;
        }}
        .divider {{
            height: 1px;
            background: linear-gradient(90deg, transparent 0%,
                                      #333 50%, transparent 100%);
            margin: 30px 0;
        }}
        @media (max-width: 600px) {{
            .container {{
                margin: 0 10px;
            }}
            .header, .content, .footer {{
                padding: 30px 20px;
            }}
            .title {{
                font-size: 20px;
            }}
            .reset-button {{
                padding: 14px 28px;
                font-size: 15px;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 class="logo">Orange.ai</h1>
        </div>

        <div class="content">
            <h2 class="title">Password Reset Request</h2>
            <p class="text">
                We received a request to reset your password for your
                Orange.ai account. If this was you, click the button below
                to create a new password.
            </p>

            <div class="button-container">
                <a href="{reset_link}" class="reset-button">
                    Reset Password
                </a>
            </div>

            <div class="security-notice">
                <h3>🔒 Security Notice</h3>
                <p>
                    This password reset link will expire in 24 hours for
                    your security. If you didn't request this reset, you
                    can safely ignore this email.
                </p>
            </div>

            <div class="divider"></div>

            <p class="text" style="font-size: 14px; color: #888;">
                If you're having trouble clicking the button, copy and
                paste this link into your browser:<br>
                <span style="color: #FF8C00; word-break: break-all;">
                    {reset_link}
                </span>
            </p>
        </div>

        <div class="footer">
            <p class="footer-text">
                © 2025 Orange.ai. All rights reserved.<br>
                Create stunning AI videos with ease.
            </p>
        </div>
    </div>
</body>
</html>"""
