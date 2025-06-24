from fastapi import APIRouter

router = APIRouter()

@router.get("/plans")
async def get_subscription_plans():
    """获取订阅套餐列表"""
    return {"message": "Subscription plans endpoint - coming soon"}

@router.post("/subscribe")
async def create_subscription():
    """创建订阅"""
    return {"message": "Create subscription endpoint - coming soon"}
