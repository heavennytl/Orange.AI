from fastapi import APIRouter

router = APIRouter()

@router.post("/webhook")
async def paypal_webhook():
    """PayPal webhook处理"""  
    return {"message": "PayPal webhook endpoint - coming soon"}

@router.get("/history")
async def get_payment_history():
    """获取支付历史"""
    return {"message": "Payment history endpoint - coming soon"}
