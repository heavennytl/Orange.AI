# Orange.ai Agent 智能升级技术方案

## 📋 项目概述

### 当前状态
Orange.ai 目前是一个传统的表单式视频生成平台，用户需要手动填写提示词、选择参数来生成视频。

### 升级目标
将平台升级为智能Agent系统，用户只需输入简单关键词，Agent自动完成：
1. **创意丰富与润色** - 基于关键词生成详细的视频创意
2. **分镜图片生成** - 根据创意生成分镜脚本和对应图片
3. **视频片段生成** - 基于分镜图片生成视频片段
4. **智能剪辑整合** - 自动剪辑和整合多个视频片段
5. **AI音频制作** - 添加配音、配乐、音效
6. **完整视频输出** - 输出最终的完整视频作品

## 🏗️ 技术方案选择

### 方案对比分析

经过深入调研，我们对比了以下几种Agent系统实现方案：

| 方案 | 开发周期 | 维护成本 | 功能完整度 | 集成难度 | 推荐指数 |
|------|----------|----------|------------|----------|----------|
| **Dify集成** | 1-2周 | 低 | 高 | 简单 | ⭐⭐⭐⭐⭐ |
| 自研Agent系统 | 4-6周 | 高 | 可控 | 复杂 | ⭐⭐⭐ |
| LangChain框架 | 3-4周 | 中 | 高 | 中等 | ⭐⭐⭐⭐ |
| n8n工作流 | 2-3周 | 中 | 中 | 简单 | ⭐⭐⭐⭐ |

### 推荐方案：Dify集成

**选择理由**：
- **快速上线**：1-2周即可实现完整Agent功能
- **生产就绪**：Dify是成熟的企业级平台，稳定可靠
- **可视化编排**：拖拽式工作流设计，便于调试和优化
- **强大集成能力**：原生支持各种AI服务API
- **中文友好**：完善的中文文档和社区支持

## 🏗️ 基于Dify的架构设计

### 整体架构图
```mermaid
graph TB
    subgraph "Orange.ai 前端"
        A[用户输入关键词]
        B[Agent对话界面]
        C[进度监控面板]
        D[视频预览下载]
    end

    subgraph "Orange.ai 后端"
        E[FastAPI Gateway]
        F[用户认证服务]
        G[订阅管理服务]
        H[Dify集成服务]
        I[文件管理服务]
    end

    subgraph "Dify工作流引擎"
        J[工作流编排器]
        K[创意生成节点]
        L[分镜设计节点]
        M[视频生成节点]
        N[剪辑整合节点]
        O[音频制作节点]
    end

    subgraph "AI服务层"
        P[OpenAI/Claude LLM]
        Q[Stability AI 图像生成]
        R[MiniMax视频API]
        S[ElevenLabs语音合成]
        T[视频处理引擎]
    end

    subgraph "数据存储"
        U[PostgreSQL]
        V[Redis缓存]
        W[OSS文件存储]
    end

    A --> B
    B --> E
    E --> F
    E --> G
    E --> H
    H --> J

    J --> K
    J --> L
    J --> M
    J --> N
    J --> O

    K --> P
    L --> P
    L --> Q
    M --> R
    N --> T
    O --> S

    H --> U
    H --> V
    I --> W

    J --> C
    O --> D
```

### Dify工作流设计

**核心工作流：视频创作管道**
```mermaid
graph LR
    A[用户输入] --> B[创意扩展LLM节点]
    B --> C[脚本生成LLM节点]
    C --> D[分镜分解代码节点]
    D --> E[图像生成HTTP节点]
    E --> F[视频生成HTTP节点]
    F --> G[视频剪辑代码节点]
    G --> H[音频生成HTTP节点]
    H --> I[最终合成代码节点]
    I --> J[结果输出]
```

## 🤖 Dify集成系统设计

### 1. Dify集成服务 (Dify Integration Service)

**核心职责**：
- 与Dify工作流引擎通信
- 管理工作流状态和进度
- 处理异常和错误恢复
- 与Orange.ai现有系统集成

**技术实现**：
```python
# services/dify_integration_service.py
import httpx
from typing import Dict, Any, Optional
import asyncio
import json

class DifyIntegrationService:
    def __init__(self):
        self.dify_api_url = settings.DIFY_API_URL
        self.api_key = settings.DIFY_API_KEY
        self.client = httpx.AsyncClient()

    async def create_video_workflow(self, user_input: str, user_id: int) -> Dict[str, Any]:
        """启动Dify视频生成工作流"""

        # 1. 检查用户权限和积分
        user_quota = await self.check_user_quota(user_id)
        if not user_quota["sufficient"]:
            raise InsufficientQuotaError("积分不足")

        # 2. 创建本地工作流记录
        workflow_record = await self.create_local_workflow_record(user_input, user_id)

        # 3. 调用Dify工作流
        dify_response = await self.client.post(
            f"{self.dify_api_url}/v1/workflows/runs",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            },
            json={
                "inputs": {
                    "user_request": user_input,
                    "user_id": user_id,
                    "workflow_id": workflow_record["id"]
                },
                "response_mode": "streaming",
                "user": f"orange_ai_user_{user_id}"
            }
        )

        if dify_response.status_code != 200:
            raise DifyAPIError(f"Dify API调用失败: {dify_response.text}")

        dify_result = dify_response.json()

        # 4. 更新本地记录
        await self.update_workflow_record(
            workflow_record["id"],
            {
                "dify_workflow_run_id": dify_result["workflow_run_id"],
                "status": "processing"
            }
        )

        # 5. 启动状态监控
        asyncio.create_task(
            self.monitor_dify_workflow(
                dify_result["workflow_run_id"],
                workflow_record["id"]
            )
        )

        return {
            "workflow_id": workflow_record["id"],
            "dify_run_id": dify_result["workflow_run_id"],
            "status": "processing",
            "estimated_duration": "3-5分钟"
        }

    async def monitor_dify_workflow(self, dify_run_id: str, local_workflow_id: int):
        """监控Dify工作流执行状态"""
        max_attempts = 60  # 最多监控10分钟
        attempt = 0

        while attempt < max_attempts:
            try:
                # 查询Dify工作流状态
                status_response = await self.client.get(
                    f"{self.dify_api_url}/v1/workflows/runs/{dify_run_id}",
                    headers={"Authorization": f"Bearer {self.api_key}"}
                )

                if status_response.status_code == 200:
                    status_data = status_response.json()

                    # 更新本地状态
                    await self.update_workflow_status(local_workflow_id, status_data)

                    # 检查是否完成
                    if status_data["status"] in ["succeeded", "failed", "stopped"]:
                        await self.handle_workflow_completion(local_workflow_id, status_data)
                        break

                await asyncio.sleep(10)  # 每10秒检查一次
                attempt += 1

            except Exception as e:
                logger.error(f"监控Dify工作流失败: {e}")
                await asyncio.sleep(10)
                attempt += 1

        # 超时处理
        if attempt >= max_attempts:
            await self.handle_workflow_timeout(local_workflow_id)
```

### 2. Dify工作流节点设计

#### 2.1 创意生成LLM节点

**节点配置**：
- **节点类型**：LLM节点
- **模型选择**：GPT-4 或 Claude-3.5-Sonnet
- **输入变量**：`user_request` (用户输入的关键词)
- **输出变量**：`creative_concept`, `video_script`

**提示词模板**：
```
你是一个专业的视频创意总监。基于用户输入的关键词：{{user_request}}

请生成一个详细的视频创意方案，严格按照以下JSON格式输出：

{
  "theme": "主题概述（50字以内）",
  "story": "故事情节（200字以内）",
  "visual_style": "视觉风格（现代/复古/科幻/自然/卡通等）",
  "mood": "情感基调（欢快/严肃/神秘/温馨/激动等）",
  "target_audience": "目标受众",
  "duration": 30,
  "shots": [
    {
      "index": 1,
      "description": "镜头详细描述",
      "duration": 5,
      "camera_movement": "推进/拉远/左移/右移等",
      "transition": "淡入淡出/切换等"
    }
  ],
  "audio_requirements": {
    "needs_voiceover": true,
    "music_style": "背景音乐风格",
    "sound_effects": ["音效1", "音效2"]
  }
}

确保输出的JSON格式正确，镜头数量控制在3-6个，总时长不超过60秒。
```

#### 2.2 分镜图像生成HTTP节点

**节点配置**：
- **节点类型**：HTTP请求节点
- **请求方法**：POST
- **API端点**：Stability AI 或 DALL-E API
- **输入变量**：从创意生成节点获取的镜头描述

**代码节点处理逻辑**：
```python
def generate_storyboard_images(creative_concept):
    """为每个镜头生成分镜图片"""
    shots = creative_concept["shots"]
    storyboard_images = []

    for shot in shots:
        # 构建图像生成提示词
        image_prompt = f"""
        {shot['description']}, {creative_concept['visual_style']} style,
        {creative_concept['mood']} mood, cinematic composition,
        high quality, 16:9 aspect ratio
        """

        # 调用图像生成API
        image_url = call_image_generation_api(image_prompt)

        storyboard_images.append({
            "shot_index": shot["index"],
            "image_url": image_url,
            "description": shot["description"],
            "duration": shot["duration"]
        })

    return {
        "storyboard_images": storyboard_images,
        "total_shots": len(storyboard_images)
    }
```

#### 2.3 视频生成HTTP节点

**节点配置**：
- **节点类型**：HTTP请求节点
- **请求方法**：POST
- **API端点**：MiniMax视频生成API
- **并发处理**：支持多个镜头并行生成

**代码节点处理逻辑**：
```python
async def generate_video_segments(storyboard_images):
    """并发生成视频片段"""
    video_segments = []

    # 并发生成所有视频片段
    tasks = []
    for image_data in storyboard_images:
        task = generate_single_video_segment(image_data)
        tasks.append(task)

    # 等待所有片段生成完成
    segments = await asyncio.gather(*tasks)

    return {
        "video_segments": segments,
        "total_duration": sum(seg["duration"] for seg in segments)
    }

async def generate_single_video_segment(image_data):
    """生成单个视频片段"""
    minimax_response = await call_minimax_api({
        "model": "I2V-01-Director",
        "first_frame_image": image_data["image_url"],
        "prompt": image_data["description"],
        "duration": min(image_data["duration"], 6)
    })

    # 监控生成进度
    video_url = await monitor_minimax_task(minimax_response["task_id"])

    return {
        "shot_index": image_data["shot_index"],
        "video_url": video_url,
        "duration": image_data["duration"]
    }
```

#### 2.4 视频剪辑整合代码节点

**节点配置**：
- **节点类型**：代码节点
- **编程语言**：Python
- **依赖库**：moviepy, ffmpeg
- **输入变量**：video_segments (视频片段列表)

**代码实现**：
```python
def integrate_video_segments(video_segments, creative_concept):
    """整合视频片段"""
    import tempfile
    import os
    from moviepy.editor import VideoFileClip, concatenate_videoclips

    # 1. 下载所有视频片段
    clips = []
    temp_files = []

    for segment in sorted(video_segments, key=lambda x: x["shot_index"]):
        # 下载视频文件到临时目录
        temp_file = download_video_to_temp(segment["video_url"])
        temp_files.append(temp_file)

        # 加载视频片段
        clip = VideoFileClip(temp_file)

        # 调整时长
        target_duration = segment["duration"]
        if clip.duration > target_duration:
            clip = clip.subclip(0, target_duration)

        # 添加转场效果
        if len(clips) > 0:
            clip = clip.fadein(0.3).fadeout(0.3)

        clips.append(clip)

    # 2. 拼接视频
    final_video = concatenate_videoclips(clips, method="compose")

    # 3. 导出最终视频
    output_path = f"/tmp/integrated_video_{workflow_id}.mp4"
    final_video.write_videofile(
        output_path,
        codec='libx264',
        audio_codec='aac',
        temp_audiofile='/tmp/temp-audio.m4a',
        remove_temp=True
    )

    # 4. 上传到OSS
    final_video_url = upload_to_oss(output_path)

    # 5. 清理临时文件
    for temp_file in temp_files:
        os.remove(temp_file)
    os.remove(output_path)

    return {
        "integrated_video_url": final_video_url,
        "duration": final_video.duration,
        "segments_count": len(video_segments)
    }
```

#### 2.5 音频制作HTTP节点

**节点配置**：
- **节点类型**：HTTP请求节点 + 代码节点组合
- **音频服务**：ElevenLabs (语音合成) + Suno AI (音乐生成)
- **输入变量**：integrated_video, creative_concept

**代码实现**：
```python
async def add_audio_to_video(integrated_video, creative_concept):
    """为视频添加音频"""
    audio_requirements = creative_concept.get("audio_requirements", {})
    video_duration = integrated_video["duration"]

    audio_tracks = []

    # 1. 生成配音（如果需要）
    if audio_requirements.get("needs_voiceover"):
        voiceover_script = generate_voiceover_script(creative_concept)
        voiceover_audio = await call_elevenlabs_api({
            "text": voiceover_script,
            "voice": "professional_narrator",
            "model": "eleven_multilingual_v2"
        })
        audio_tracks.append(("voiceover", voiceover_audio))

    # 2. 生成背景音乐
    music_style = audio_requirements.get("music_style", "cinematic")
    background_music = await call_suno_api({
        "prompt": f"{music_style} instrumental background music",
        "duration": video_duration,
        "format": "mp3"
    })
    audio_tracks.append(("background_music", background_music))

    # 3. 合成最终音频
    final_audio = compose_audio_tracks(audio_tracks, video_duration)

    # 4. 与视频合成
    final_video_with_audio = merge_video_audio(
        integrated_video["integrated_video_url"],
        final_audio
    )

    return {
        "final_video_url": final_video_with_audio,
        "duration": video_duration,
        "has_audio": True,
        "audio_components": [track[0] for track in audio_tracks]
    }
```

### 4. 视频生成Agent (Video Agent)

**核心功能**：
- 基于分镜图片生成视频片段
- 调用MiniMax API进行图片转视频
- 管理多个视频片段的并发生成
- 监控生成进度和质量

**技术实现**：
```python
# services/video_agent.py
class VideoAgent:
    def __init__(self, minimax_service):
        self.minimax_service = minimax_service

    async def generate_video_segments(self, storyboard_result: Dict, workflow_id: str) -> List[Dict]:
        """生成视频片段"""
        shots = storyboard_result["shots"]
        video_segments = []

        # 并发生成视频片段
        tasks = []
        for shot in shots:
            task = self.generate_single_segment(shot, workflow_id)
            tasks.append(task)

        # 等待所有片段生成完成
        segments = await asyncio.gather(*tasks, return_exceptions=True)

        for i, segment in enumerate(segments):
            if isinstance(segment, Exception):
                # 处理生成失败的片段
                await self.handle_segment_error(shots[i], segment, workflow_id)
            else:
                video_segments.append(segment)

        return video_segments

    async def generate_single_segment(self, shot: Dict, workflow_id: str) -> Dict:
        """生成单个视频片段"""
        # 调用MiniMax API
        task_result = await self.minimax_service.create_image_to_video(
            image_url=shot["image_url"],
            prompt=shot["description"],
            options={
                "model": "I2V-01-Director",
                "duration": min(shot["duration"], 6),  # 限制在6秒内
                "camera_movements": [shot.get("camera_movement")] if shot.get("camera_movement") else []
            }
        )

        # 监控生成进度
        video_url = await self.monitor_generation_progress(task_result["task_id"])

        return {
            "shot_index": shot["shot_index"],
            "video_url": video_url,
            "duration": shot["duration"],
            "description": shot["description"]
        }

### 5. 剪辑整合Agent (Editing Agent)

**核心功能**：
- 整合多个视频片段
- 添加转场效果
- 调整片段时长和顺序
- 优化整体视觉效果

**技术实现**：
```python
# services/editing_agent.py
from moviepy.editor import VideoFileClip, concatenate_videoclips, CompositeVideoClip

class EditingAgent:
    def __init__(self, file_service):
        self.file_service = file_service

    async def integrate_segments(self, video_segments: List[Dict], workflow_id: str) -> Dict:
        """整合视频片段"""
        # 1. 下载所有视频片段
        clips = []
        for segment in sorted(video_segments, key=lambda x: x["shot_index"]):
            video_path = await self.file_service.download_video(segment["video_url"])
            clip = VideoFileClip(video_path)

            # 调整片段时长
            target_duration = segment["duration"]
            if clip.duration != target_duration:
                clip = clip.subclip(0, min(clip.duration, target_duration))

            clips.append(clip)

        # 2. 添加转场效果
        final_clips = []
        for i, clip in enumerate(clips):
            if i > 0:
                # 添加淡入淡出转场
                clip = clip.fadein(0.5).fadeout(0.5)
            final_clips.append(clip)

        # 3. 拼接视频
        final_video = concatenate_videoclips(final_clips, method="compose")

        # 4. 导出最终视频
        output_path = f"/tmp/integrated_video_{workflow_id}.mp4"
        final_video.write_videofile(output_path, codec='libx264', audio_codec='aac')

        # 5. 上传到OSS
        video_url = await self.file_service.upload_video(output_path, workflow_id)

        return {
            "workflow_id": workflow_id,
            "video_url": video_url,
            "duration": final_video.duration,
            "segments_count": len(video_segments)
        }

### 6. 音频制作Agent (Audio Agent)

**核心功能**：
- 生成配音内容
- 添加背景音乐
- 制作音效
- 音频与视频同步

**技术实现**：
```python
# services/audio_agent.py
from elevenlabs import generate, set_api_key
from pydub import AudioSegment

class AudioAgent:
    def __init__(self, audio_service):
        self.audio_service = audio_service
        set_api_key(settings.ELEVENLABS_API_KEY)

    async def add_audio(self, video_result: Dict, creative_result: Dict, workflow_id: str) -> Dict:
        """添加音频到视频"""
        video_duration = video_result["duration"]

        # 1. 生成配音（如果需要）
        voiceover_audio = None
        if creative_result.get("needs_voiceover"):
            voiceover_text = await self.generate_voiceover_script(creative_result)
            voiceover_audio = await self.generate_voiceover(voiceover_text)

        # 2. 生成背景音乐
        music_style = creative_result.get("music_style", "cinematic")
        background_music = await self.generate_background_music(music_style, video_duration)

        # 3. 合成音频
        final_audio = await self.compose_audio(voiceover_audio, background_music, video_duration)

        # 4. 与视频合成
        final_video_url = await self.merge_audio_video(
            video_result["video_url"],
            final_audio,
            workflow_id
        )

        return {
            "workflow_id": workflow_id,
            "video_url": final_video_url,
            "duration": video_duration,
            "has_audio": True,
            "audio_components": {
                "voiceover": voiceover_audio is not None,
                "background_music": True,
                "sound_effects": False  # 后续版本支持
            }
        }

## 🔧 技术栈升级

### Dify部署和配置

**1. Dify环境部署**：
```bash
# 克隆Dify仓库
git clone https://github.com/langgenius/dify.git
cd dify

# 使用Docker Compose部署
cp .env.example .env
# 配置环境变量（数据库、Redis、API密钥等）
docker-compose up -d

# 访问Dify管理界面
# http://localhost/install
```

**2. 环境变量配置**：
```bash
# .env 文件配置
# 数据库配置
DB_USERNAME=dify
DB_PASSWORD=your_password
DB_HOST=db
DB_PORT=5432
DB_DATABASE=dify

# Redis配置
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# AI服务API密钥
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
STABILITY_API_KEY=your_stability_key
ELEVENLABS_API_KEY=your_elevenlabs_key

# 文件存储配置
STORAGE_TYPE=s3
S3_ENDPOINT=your_oss_endpoint
S3_BUCKET_NAME=your_bucket
S3_ACCESS_KEY=your_access_key
S3_SECRET_KEY=your_secret_key
```

### Orange.ai后端集成

**新增依赖包**：
```python
# requirements.txt 新增依赖
httpx>=0.25.0                    # HTTP客户端（与Dify通信）
moviepy>=1.0.3                   # 视频处理
pydub>=0.25.1                    # 音频处理
pillow>=10.0.0                   # 图像处理
ffmpeg-python>=0.2.0             # FFmpeg Python绑定
```

**Dify集成服务**：
```python
# services/dify_client.py
class DifyClient:
    def __init__(self):
        self.base_url = settings.DIFY_API_URL
        self.api_key = settings.DIFY_API_KEY
        self.client = httpx.AsyncClient(timeout=300.0)  # 5分钟超时

    async def run_workflow(self, workflow_id: str, inputs: Dict[str, Any]) -> Dict[str, Any]:
        """运行Dify工作流"""
        response = await self.client.post(
            f"{self.base_url}/v1/workflows/{workflow_id}/runs",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            },
            json={
                "inputs": inputs,
                "response_mode": "blocking",  # 阻塞模式等待完成
                "user": f"orange_ai_user"
            }
        )

        if response.status_code != 200:
            raise DifyAPIError(f"Dify API错误: {response.text}")

        return response.json()

    async def get_workflow_status(self, run_id: str) -> Dict[str, Any]:
        """获取工作流运行状态"""
        response = await self.client.get(
            f"{self.base_url}/v1/workflows/runs/{run_id}",
            headers={"Authorization": f"Bearer {self.api_key}"}
        )

        if response.status_code == 200:
            return response.json()
        else:
            raise DifyAPIError(f"获取状态失败: {response.text}")

# services/agent_video_service.py
class AgentVideoService:
    def __init__(self):
        self.dify_client = DifyClient()
        self.video_service = VideoService()  # 现有的视频服务
        self.subscription_service = SubscriptionService()  # 现有的订阅服务

    async def create_agent_video(self, user_input: str, user_id: int) -> Dict[str, Any]:
        """使用Agent创建视频"""

        # 1. 检查用户权限和积分
        user_quota = await self.subscription_service.get_user_quota(user_id)
        if user_quota["available_credits"] < 90:  # Agent模式消耗更多积分
            raise InsufficientCreditsError("积分不足，Agent模式需要90积分")

        # 2. 创建本地任务记录
        task = await self.video_service.create_task({
            "user_id": user_id,
            "task_type": "agent_video_creation",
            "prompt": user_input,
            "status": "preparing",
            "credits_consumed": 90
        })

        # 3. 调用Dify工作流
        try:
            workflow_result = await self.dify_client.run_workflow(
                workflow_id="video_creation_pipeline",
                inputs={
                    "user_request": user_input,
                    "user_id": user_id,
                    "task_id": task["id"]
                }
            )

            # 4. 处理工作流结果
            if workflow_result["status"] == "succeeded":
                final_video_url = workflow_result["data"]["outputs"]["final_video_url"]

                # 更新任务状态
                await self.video_service.update_task(task["id"], {
                    "status": "completed",
                    "video_url": final_video_url,
                    "completed_at": datetime.utcnow()
                })

                # 扣除积分
                await self.subscription_service.consume_credits(user_id, 90)

                return {
                    "task_id": task["id"],
                    "video_url": final_video_url,
                    "status": "completed"
                }
            else:
                # 工作流失败，退还积分
                await self.video_service.update_task(task["id"], {
                    "status": "failed",
                    "error_message": workflow_result.get("error", "工作流执行失败")
                })

                return {
                    "task_id": task["id"],
                    "status": "failed",
                    "error": workflow_result.get("error", "生成失败")
                }

        except Exception as e:
            # 异常处理，退还积分
            await self.video_service.update_task(task["id"], {
                "status": "failed",
                "error_message": str(e)
            })
            raise
```

### 前端界面升级

**Agent对话界面**：
```typescript
// components/agent/AgentChat.tsx
interface AgentChatProps {
  onWorkflowStart: (input: string) => void;
}

const AgentChat: React.FC<AgentChatProps> = ({ onWorkflowStart }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async () => {
    if (!input.trim()) return;

    setIsProcessing(true);
    setMessages(prev => [...prev, {
      type: 'user',
      content: input,
      timestamp: new Date()
    }]);

    try {
      await onWorkflowStart(input);
      setMessages(prev => [...prev, {
        type: 'agent',
        content: '我已经开始为您创作视频，请稍等...',
        timestamp: new Date()
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        type: 'error',
        content: '抱歉，处理您的请求时出现了问题',
        timestamp: new Date()
      }]);
    } finally {
      setIsProcessing(false);
      setInput('');
    }
  };

  return (
    <div className="agent-chat-container">
      <div className="chat-messages">
        {messages.map((message, index) => (
          <ChatMessage key={index} message={message} />
        ))}
      </div>

      <div className="chat-input">
        <Input.TextArea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="描述您想要的视频内容，例如：一只可爱的小猫在花园里玩耍"
          autoSize={{ minRows: 2, maxRows: 4 }}
          disabled={isProcessing}
        />
        <Button
          type="primary"
          onClick={handleSubmit}
          loading={isProcessing}
          disabled={!input.trim()}
        >
          开始创作
        </Button>
      </div>
    </div>
  );
};
```

**工作流进度监控**：
```typescript
// components/agent/WorkflowProgress.tsx
interface WorkflowProgressProps {
  workflowId: string;
}

const WorkflowProgress: React.FC<WorkflowProgressProps> = ({ workflowId }) => {
  const [progress, setProgress] = useState<WorkflowProgress | null>(null);

  useEffect(() => {
    const ws = new WebSocket(`ws://localhost:8000/ws/workflow/${workflowId}`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setProgress(data);
    };

    return () => ws.close();
  }, [workflowId]);

  const stages = [
    { key: 'creative_generation', title: '创意生成', icon: <BulbOutlined /> },
    { key: 'storyboard_design', title: '分镜设计', icon: <PictureOutlined /> },
    { key: 'video_generation', title: '视频生成', icon: <VideoCameraOutlined /> },
    { key: 'editing_integration', title: '剪辑整合', icon: <ScissorOutlined /> },
    { key: 'audio_production', title: '音频制作', icon: <SoundOutlined /> },
    { key: 'final_output', title: '完成输出', icon: <CheckCircleOutlined /> }
  ];

  return (
    <div className="workflow-progress">
      <Steps direction="vertical" current={progress?.currentStage || 0}>
        {stages.map((stage, index) => (
          <Step
            key={stage.key}
            title={stage.title}
            icon={stage.icon}
            description={progress?.stages[stage.key]?.description}
            status={getStepStatus(progress, stage.key)}
          />
        ))}
      </Steps>

      {progress?.currentStage !== undefined && (
        <Progress
          percent={progress.overallProgress}
          status={progress.status === 'error' ? 'exception' : 'active'}
        />
      )}
    </div>
  );
};
```

## 📊 数据模型设计

### 工作流数据模型
```sql
-- Agent工作流表
CREATE TABLE agent_workflows (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    workflow_type VARCHAR(50) DEFAULT 'video_creation',
    user_input TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'processing',
    current_stage VARCHAR(50),
    overall_progress INTEGER DEFAULT 0,
    estimated_completion TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT
);

-- 创意生成结果表
CREATE TABLE creative_results (
    id SERIAL PRIMARY KEY,
    workflow_id INTEGER REFERENCES agent_workflows(id) ON DELETE CASCADE,
    creative_concept JSONB NOT NULL,
    script JSONB NOT NULL,
    style_preferences JSONB,
    target_audience VARCHAR(100),
    estimated_duration INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 分镜设计表
CREATE TABLE storyboards (
    id SERIAL PRIMARY KEY,
    workflow_id INTEGER REFERENCES agent_workflows(id) ON DELETE CASCADE,
    total_shots INTEGER NOT NULL,
    estimated_duration INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 分镜镜头表
CREATE TABLE storyboard_shots (
    id SERIAL PRIMARY KEY,
    storyboard_id INTEGER REFERENCES storyboards(id) ON DELETE CASCADE,
    shot_index INTEGER NOT NULL,
    description TEXT NOT NULL,
    image_url VARCHAR(500),
    duration INTEGER NOT NULL,
    camera_movement VARCHAR(100),
    transition_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 视频片段表
CREATE TABLE video_segments (
    id SERIAL PRIMARY KEY,
    workflow_id INTEGER REFERENCES agent_workflows(id) ON DELETE CASCADE,
    shot_id INTEGER REFERENCES storyboard_shots(id),
    video_url VARCHAR(500),
    duration INTEGER,
    status VARCHAR(20) DEFAULT 'pending',
    minimax_task_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 最终视频表
CREATE TABLE final_videos (
    id SERIAL PRIMARY KEY,
    workflow_id INTEGER REFERENCES agent_workflows(id) ON DELETE CASCADE,
    video_url VARCHAR(500),
    thumbnail_url VARCHAR(500),
    duration INTEGER,
    has_audio BOOLEAN DEFAULT FALSE,
    audio_type VARCHAR(50), -- 'voiceover', 'music', 'effects'
    file_size BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🚀 基于Dify的快速实施计划

### 总体时间线：1-2周快速上线

**核心优势**：利用Dify成熟的工作流引擎，大幅缩短开发周期

### 第1天：Dify环境搭建

**任务清单**：
1. **部署Dify平台**
   ```bash
   # 克隆并部署Dify
   git clone https://github.com/langgenius/dify.git
   cd dify/docker
   cp .env.example .env
   # 配置环境变量
   docker-compose up -d
   ```

2. **配置AI服务API**
   - 配置OpenAI API密钥（创意生成）
   - 配置Stability AI密钥（图像生成）
   - 配置ElevenLabs密钥（语音合成）
   - 测试各API连通性

3. **数据库扩展**
   ```sql
   -- 添加Agent工作流相关表
   ALTER TABLE video_tasks ADD COLUMN dify_workflow_run_id VARCHAR(255);
   ALTER TABLE video_tasks ADD COLUMN task_type VARCHAR(50) DEFAULT 'manual';
   ```

**验收标准**：
- [ ] Dify平台成功部署并可访问
- [ ] 所有AI服务API配置完成
- [ ] 数据库结构更新完成

### 第2-3天：Dify工作流设计

**任务清单**：
1. **创建视频生成工作流**
   - 在Dify中设计完整的视频创作管道
   - 配置LLM节点（创意生成）
   - 配置HTTP节点（图像生成、视频生成）
   - 配置代码节点（视频剪辑、音频合成）

2. **工作流测试**
   - 使用测试数据验证每个节点
   - 调试节点间的数据传递
   - 优化提示词模板

3. **错误处理机制**
   - 配置异常处理节点
   - 设置重试机制
   - 添加日志记录

**验收标准**：
- [ ] 完整工作流创建完成
- [ ] 端到端测试通过
- [ ] 错误处理机制就位

### 第4-5天：后端集成开发

**任务清单**：
1. **Dify集成服务开发**
   ```python
   # 实现DifyClient和AgentVideoService
   # 参考前面的技术实现代码
   ```

2. **API端点扩展**
   ```python
   # api/v1/agent.py
   @router.post("/videos/create-with-agent")
   async def create_agent_video(request: AgentVideoRequest):
       # 调用AgentVideoService
       pass
   ```

3. **WebSocket实时通信**
   - 扩展现有WebSocket服务
   - 添加Agent工作流状态推送
   - 实现进度实时更新

**验收标准**：
- [ ] Dify集成服务开发完成
- [ ] API端点测试通过
- [ ] WebSocket通信正常

### 第6-7天：前端界面开发

**任务清单**：
1. **Agent对话界面**
   ```typescript
   // components/agent/AgentChat.tsx
   // 实现对话式交互界面
   ```

2. **工作流进度监控**
   ```typescript
   // components/agent/WorkflowProgress.tsx
   // 实现实时进度展示
   ```

3. **现有界面改造**
   - 在工作台添加"Agent模式"选项
   - 保持传统模式兼容性
   - 优化用户体验流程

**验收标准**：
- [ ] Agent对话界面开发完成
- [ ] 进度监控功能正常
- [ ] 界面集成测试通过

### 第8-10天：系统集成测试

**任务清单**：
1. **端到端测试**
   - 完整的用户流程测试
   - 各种输入场景测试
   - 异常情况处理测试

2. **性能优化**
   - 工作流执行效率优化
   - 并发处理能力测试
   - 资源使用监控

3. **用户体验优化**
   - 界面交互优化
   - 错误提示改进
   - 帮助文档编写

**验收标准**：
- [ ] 所有功能测试通过
- [ ] 性能指标达标
- [ ] 用户体验良好

### 第11-14天：部署和上线

**任务清单**：
1. **生产环境部署**
   - Dify生产环境配置
   - Orange.ai后端更新部署
   - 前端构建和部署

2. **监控和告警**
   - 添加Dify工作流监控
   - 配置异常告警
   - 性能指标监控

3. **用户培训和文档**
   - 编写用户使用指南
   - 制作演示视频
   - 客服培训

**验收标准**：
- [ ] 生产环境部署成功
- [ ] 监控告警配置完成
- [ ] 用户文档准备就绪

## 💰 成本效益分析

### 开发成本对比

| 方案 | 开发时间 | 人力成本 | 技术风险 | 维护成本 |
|------|----------|----------|----------|----------|
| **Dify集成** | 1-2周 | 低 | 低 | 低 |
| 自研Agent | 4-6周 | 高 | 高 | 高 |
| LangChain | 3-4周 | 中 | 中 | 中 |

### 积分定价策略

**Agent模式定价**：
- **消耗积分**：90积分/次（比传统模式高3倍）
- **价值提升**：用户只需输入关键词，获得完整视频
- **目标用户**：愿意为便利性付费的高端用户

### ROI预期

**预期收益**：
- **用户转化率提升**：30-50%（降低使用门槛）
- **客单价提升**：50-100%（Agent模式高价值）
- **用户留存率提升**：20-30%（更好的用户体验）

## 📋 风险评估与应对

### 技术风险

1. **Dify平台稳定性**
   - **风险**：第三方平台依赖
   - **应对**：部署自托管版本，掌控核心数据

2. **AI服务API限制**
   - **风险**：API调用限制和成本
   - **应对**：多服务商备选方案，智能负载均衡

3. **视频质量控制**
   - **风险**：自动生成质量不稳定
   - **应对**：质量检测机制，人工审核备选

### 业务风险

1. **用户接受度**
   - **风险**：用户可能不适应Agent模式
   - **应对**：保持传统模式，渐进式引导

2. **成本控制**
   - **风险**：AI服务成本过高
   - **应对**：精确的成本核算，动态定价调整

## 🎯 成功指标

### 技术指标
- [ ] 工作流成功率 > 85%
- [ ] 平均处理时间 < 5分钟
- [ ] 系统可用性 > 99%

### 业务指标
- [ ] Agent模式使用率 > 20%
- [ ] 用户满意度 > 4.5/5
- [ ] 收入增长 > 30%

这个基于Dify的实施方案可以让Orange.ai在最短时间内获得强大的Agent功能，同时保持系统稳定性和可扩展性。