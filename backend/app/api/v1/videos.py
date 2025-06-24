from fastapi import APIRouter

router = APIRouter()


@router.post("/generate")
async def generate_video():
    """生成视频"""
    return {"message": "Generate video endpoint - coming soon"}


@router.get("/tasks")
async def get_video_tasks():
    """获取视频任务列表"""
    return {"message": "Video tasks endpoint - coming soon"}
