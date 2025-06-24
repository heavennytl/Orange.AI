from fastapi import APIRouter

router = APIRouter()


@router.get("/profile")
async def get_user_profile():
    """获取用户资料"""
    return {"message": "User profile endpoint - coming soon"}


@router.put("/profile")
async def update_user_profile():
    """更新用户资料"""
    return {"message": "Update profile endpoint - coming soon"}
