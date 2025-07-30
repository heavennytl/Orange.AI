# 视频生成 API 文档

## 📋 概述

视频生成模块是 Orange.ai 的核心功能，支持文本转视频和图片转视频两种生成方式，提供多种模型和运镜效果选择。

## 🎬 支持的模型

| 模型名称 | 类型 | 运镜支持 | 最大时长 | 说明 |
|----------|------|----------|----------|------|
| MiniMax-Hailuo-02 | 通用 | ✅ | 10秒 | 最新通用模型，支持文本和图片转视频 |
| T2V-01-Director | 文本转视频 | ✅ | 6秒 | 专业文本转视频模型 |
| I2V-01-Director | 图片转视频 | ✅ | 6秒 | 专业图片转视频模型 |
| I2V-01-live | 图片转视频 | ❌ | 6秒 | 实时图片转视频模型 |

## 🚀 API 端点

### 1. 获取支持的模型列表

**端点**: `GET /api/v1/videos/models`

**描述**: 获取所有支持的视频生成模型及其配置信息

**认证**: 不需要

**成功响应** (200):
```json
{
  "success": true,
  "data": [
    {
      "name": "MiniMax-Hailuo-02",
      "supports_camera_movement": true,
      "max_duration": 10,
      "default_duration": 6,
      "supports_text_to_video": true,
      "supports_image_to_video": true
    },
    {
      "name": "T2V-01-Director",
      "supports_camera_movement": true,
      "max_duration": 6,
      "default_duration": 6,
      "supports_text_to_video": true,
      "supports_image_to_video": false
    }
  ],
  "error": null
}
```

### 2. 获取运镜方式列表

**端点**: `GET /api/v1/videos/camera-movements`

**描述**: 获取所有支持的运镜方式

**认证**: 不需要

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "movements": [
      {
        "id": "zoom_in",
        "name": "推镜",
        "description": "镜头向前推进，突出主体"
      },
      {
        "id": "zoom_out",
        "name": "拉镜",
        "description": "镜头向后拉远，展现全景"
      },
      {
        "id": "pan_left",
        "name": "左摇",
        "description": "镜头向左水平移动"
      }
    ],
    "max_selections": 3,
    "description": "最多可选择3种运镜方式，运镜功能仅在支持的模型中可用"
  },
  "error": null
}
```

### 3. 上传图片

**端点**: `POST /api/v1/videos/upload-image`

**描述**: 上传图片用于图片转视频功能

**认证**: 需要登录

**请求参数**: 
- Content-Type: `multipart/form-data`
- `file`: 图片文件 (支持 JPG, PNG, WebP，最大 10MB)

**成功响应** (200):
```json
{
  "success": true,
  "message": "图片上传成功",
  "data": {
    "image_url": "https://orangeai.me/uploads/images/user_1_20250120_103000.jpg",
    "file_size": 1024000,
    "dimensions": {
      "width": 1920,
      "height": 1080
    }
  },
  "error": null
}
```

**错误响应**:
- `400`: 文件格式不支持或文件过大
- `401`: 未认证

### 4. 创建视频生成任务

**端点**: `POST /api/v1/videos/generate`

**描述**: 创建新的视频生成任务

**认证**: 需要登录

**请求参数**:
```json
{
  "task_type": "text_to_video",  // 或 "image_to_video"
  "model": "MiniMax-Hailuo-02",
  "prompt": "一只可爱的小猫在花园里玩耍，阳光明媚，花朵盛开",
  "duration": 6,  // 6 或 10 秒
  "resolution": "720P",  // "720P", "768P", "1080P"
  "camera_movements": ["zoom_in", "pan_right"],  // 可选，最多3种
  "prompt_optimizer": true,  // 是否启用提示词优化
  "first_frame_image_url": "https://example.com/image.jpg"  // 图片转视频时必需
}
```

**参数说明**:
- `task_type`: 任务类型，`text_to_video` 或 `image_to_video`
- `model`: 使用的模型名称
- `prompt`: 视频描述，最多2000字符
- `duration`: 视频时长，6秒或10秒
- `resolution`: 视频分辨率
- `camera_movements`: 运镜方式数组，最多3种
- `prompt_optimizer`: 是否启用AI提示词优化
- `first_frame_image_url`: 图片转视频的首帧图片URL

**成功响应** (201):
```json
{
  "success": true,
  "message": "视频生成任务创建成功",
  "data": {
    "id": 123,
    "user_id": 1,
    "task_type": "text_to_video",
    "status": "Preparing",
    "minimax_task_id": null,
    "model": "MiniMax-Hailuo-02",
    "prompt": "一只可爱的小猫在花园里玩耍，阳光明媚，花朵盛开",
    "duration": 6,
    "resolution": "720P",
    "camera_movements": ["zoom_in", "pan_right"],
    "prompt_optimizer": true,
    "first_frame_image_url": null,
    "video_url": null,
    "thumbnail_url": null,
    "error_message": null,
    "credits_consumed": 10,
    "credits_refunded": 0,
    "created_at": "2025-01-20T10:30:00Z",
    "updated_at": "2025-01-20T10:30:00Z",
    "completed_at": null
  },
  "error": null
}
```

**错误响应**:
- `400`: 参数验证失败
- `401`: 未认证
- `402`: 积分不足
- `422`: 参数组合无效

### 5. 获取任务详情

**端点**: `GET /api/v1/videos/tasks/{task_id}`

**描述**: 获取指定任务的详细信息

**认证**: 需要登录

**路径参数**:
- `task_id`: 任务ID

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "id": 123,
    "user_id": 1,
    "task_type": "text_to_video",
    "status": "Success",
    "minimax_task_id": "minimax_task_123",
    "model": "MiniMax-Hailuo-02",
    "prompt": "一只可爱的小猫在花园里玩耍",
    "duration": 6,
    "resolution": "720P",
    "camera_movements": ["zoom_in"],
    "video_url": "https://orangeai.me/videos/task_123.mp4",
    "thumbnail_url": "https://orangeai.me/videos/task_123_thumb.jpg",
    "credits_consumed": 10,
    "created_at": "2025-01-20T10:30:00Z",
    "completed_at": "2025-01-20T10:35:00Z"
  },
  "error": null
}
```

**错误响应**:
- `404`: 任务不存在
- `403`: 无权访问该任务

### 6. 获取任务列表

**端点**: `GET /api/v1/videos/tasks`

**描述**: 获取当前用户的视频任务列表

**认证**: 需要登录

**查询参数**:
- `page`: 页码，默认1
- `per_page`: 每页数量，默认20，最大100
- `status`: 任务状态过滤，可选值：`Preparing`, `Queueing`, `Processing`, `Success`, `Fail`
- `task_type`: 任务类型过滤，可选值：`text_to_video`, `image_to_video`

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "tasks": [
      {
        "id": 123,
        "status": "Success",
        "task_type": "text_to_video",
        "model": "MiniMax-Hailuo-02",
        "prompt": "一只可爱的小猫...",
        "video_url": "https://orangeai.me/videos/task_123.mp4",
        "thumbnail_url": "https://orangeai.me/videos/task_123_thumb.jpg",
        "created_at": "2025-01-20T10:30:00Z",
        "completed_at": "2025-01-20T10:35:00Z"
      }
    ],
    "pagination": {
      "total": 50,
      "page": 1,
      "per_page": 20,
      "total_pages": 3,
      "has_next": true,
      "has_prev": false
    }
  },
  "error": null
}
```

### 7. 获取队列信息

**端点**: `GET /api/v1/videos/queue`

**描述**: 获取当前用户的任务队列信息

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "queue_position": 3,
    "estimated_wait_time": 180,
    "processing_tasks": 2,
    "pending_tasks": 5,
    "total_tasks": 7
  },
  "error": null
}
```

### 8. 下载视频

**端点**: `GET /api/v1/videos/tasks/{task_id}/download`

**描述**: 下载生成的视频文件

**认证**: 需要登录

**成功响应** (302):
- 重定向到视频文件的下载链接

**错误响应**:
- `404`: 任务不存在或视频未生成
- `403`: 无权访问该任务

## 📊 任务状态说明

| 状态 | 说明 | 可操作 |
|------|------|--------|
| Preparing | 准备中 | 查看详情 |
| Queueing | 排队中 | 查看详情、查看队列位置 |
| Processing | 生成中 | 查看详情 |
| Success | 成功 | 查看详情、下载视频 |
| Fail | 失败 | 查看详情、查看错误信息 |

## 🎯 积分消耗规则

| 操作 | 消耗积分 | 说明 |
|------|----------|------|
| 文本转视频 (6秒) | 10积分 | 基础消耗 |
| 文本转视频 (10秒) | 15积分 | 长视频额外消耗 |
| 图片转视频 (6秒) | 12积分 | 图片处理额外消耗 |
| 图片转视频 (10秒) | 18积分 | 长视频+图片处理 |
| 运镜效果 | +2积分/种 | 每种运镜方式额外消耗 |
| 高分辨率 (1080P) | +5积分 | 高分辨率额外消耗 |

## 🚦 限制说明

### 1. 文件限制
- **图片格式**: JPG, PNG, WebP
- **图片大小**: 最大 10MB
- **图片尺寸**: 建议 16:9 比例

### 2. 内容限制
- **提示词长度**: 最多 2000 字符
- **运镜数量**: 最多 3 种
- **并发任务**: 免费用户最多 2 个，付费用户最多 5 个

### 3. 速率限制
- **创建任务**: 50次/小时
- **查询任务**: 200次/5分钟
- **上传图片**: 100次/小时

## 🔗 相关文档

- [订阅管理 API](./subscriptions.md)
- [WebSocket API](./websocket.md)
- [错误码说明](./error-codes.md)

---

**最后更新**: 2025年1月30日
