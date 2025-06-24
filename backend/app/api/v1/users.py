from fastapi import APIRouter

router = APIRouter()

@router.get("/profile")
async def get_profile():
    """获取用户个人资料"""
    return {"message": "User profile endpoint - coming soon"}

@router.put("/profile")
async def update_profile():
    """更新用户个人资料"""
    return {"message": "Update profile endpoint - coming soon"}
