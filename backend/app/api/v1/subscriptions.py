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


@router.get("/current")
async def get_current_subscription():
    """获取当前订阅"""
    return {"message": "Current subscription endpoint - coming soon"}


@router.post("/upgrade")
async def upgrade_subscription():
    """升级订阅"""
    return {"message": "Upgrade subscription endpoint - coming soon"}
