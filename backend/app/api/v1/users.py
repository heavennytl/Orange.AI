from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.auth import get_current_user
from app.models.user import User
from app.utils.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


class LanguageUpdateRequest(BaseModel):
    """更新语言请求模型"""

    language: str


@router.get("/profile")
async def get_user_profile():
    """获取用户资料（占位符）"""
    return {"message": "User profile endpoint - coming soon"}


@router.put("/profile")
async def update_user_profile():
    """更新用户资料（占位符）"""
    return {"message": "Update profile endpoint - coming soon"}


@router.put("/language")
async def update_user_language(
    payload: LanguageUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """更新当前用户的界面语言

    - 仅支持: en, zh
    - 持久化到用户表，便于下次登录/刷新恢复
    """
    try:
        lang = (payload.language or "").strip().lower()
        allowed = {"en", "zh"}
        if lang not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="不支持的语言代码，仅支持: en, zh",
            )

        if current_user.language != lang:
            current_user.language = lang
            db.commit()

        logger.info(f"用户 {current_user.id} 语言更新为 {lang}")
        return {"message": "语言更新成功", "language": current_user.language}

    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"更新用户语言失败: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="更新语言失败",
        )
