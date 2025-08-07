# Orange.ai API 文档

## 📋 API 概览

Orange.ai 是一个基于人工智能的视频生成平台，提供完整的 RESTful API 和 WebSocket 实时通信接口。

### 🌐 基础信息

- **API 版本**: v1.0
- **基础 URL**: `https://orangeai.me/api/v1`
- **协议**: HTTPS
- **数据格式**: JSON
- **字符编码**: UTF-8

### 🔐 认证方式

Orange.ai API 使用基于 JWT 的认证机制，支持两种认证方式：

1. **HttpOnly Cookie** (推荐)：安全的 cookie 认证
2. **Bearer Token**：传统的 Authorization 头认证

详细认证说明请参考：[认证文档](./authentication.md)

### 📚 API 模块

| 模块 | 描述 | 文档链接 |
|------|------|----------|
| 认证 | 用户注册、登录、邮箱验证 | [authentication.md](./authentication.md) |
| 用户管理 | 用户信息管理 | [user-management.md](./user-management.md) |
| 视频生成 | 视频生成任务管理 | [video-generation.md](./video-generation.md) |
| 订阅管理 | 订阅套餐和配额管理 | [subscriptions.md](./subscriptions.md) |
| 支付 | PayPal 支付和交易历史 | [payments.md](./payments.md) |
| WebSocket | 实时通信接口 | [websocket.md](./websocket.md) |

### 🚀 快速开始

#### 1. 用户注册
```bash
curl -X POST https://orangeai.me/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "your_password",
    "username": "your_username"
  }'
```

#### 2. 用户登录
```bash
curl -X POST https://orangeai.me/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "user@example.com",
    "password": "your_password"
  }'
```

#### 3. 创建视频生成任务

**文本转视频**:
```bash
curl -X POST https://orangeai.me/api/v1/videos/generate \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "task_type": "text_to_video",
    "model": "MiniMax-Hailuo-02",
    "prompt": "一只可爱的小猫在花园里玩耍",
    "duration": 6,
    "resolution": "720P",
    "camera_movements": ["zoom_in"]
  }'
```

**图片转视频**:
```bash
# 1. 先上传图片
curl -X POST https://orangeai.me/api/v1/videos/upload-image \
  -b cookies.txt \
  -F "file=@/path/to/image.jpg"

# 2. 使用图片URL生成视频
curl -X POST https://orangeai.me/api/v1/videos/generate \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "task_type": "image_to_video",
    "model": "I2V-01-Director",
    "prompt": "让图片中的人物动起来",
    "duration": 6,
    "first_frame_image_url": "https://orangeai.me/uploads/images/..."
  }'
```

### 📊 响应格式

#### 成功响应
```json
{
  "success": true,
  "message": "操作成功",
  "data": {
    // 具体数据内容
  },
  "error": null
}
```

#### 错误响应
```json
{
  "success": false,
  "error": {
    "code": 400,
    "message": "错误描述",
    "type": "error_type"
  },
  "data": null
}
```

### 🔢 HTTP 状态码

| 状态码 | 含义 | 说明 |
|--------|------|------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 400 | Bad Request | 请求参数错误 |
| 401 | Unauthorized | 未认证或认证失败 |
| 403 | Forbidden | 权限不足 |
| 404 | Not Found | 资源不存在 |
| 422 | Unprocessable Entity | 请求参数验证失败 |
| 429 | Too Many Requests | 请求频率超限 |
| 500 | Internal Server Error | 服务器内部错误 |
| 502 | Bad Gateway | 外部服务不可用 |
| 503 | Service Unavailable | 服务暂时不可用 |

### 🚦 速率限制

为了保护服务稳定性，API 实施了速率限制：

| API 类型 | 限制 | 说明 |
|----------|------|------|
| 登录 API | 20次/5分钟 | 防止暴力破解 |
| 注册 API | 10次/5分钟 | 防止批量注册 |
| 视频生成 API | 50次/小时 | 控制资源消耗 |
| 支付 API | 30次/5分钟 | 防止支付滥用 |
| 用户信息 API | 200次/5分钟 | 允许频繁查询 |
| 默认限制 | 1000次/小时 | 全局保护 |

## 📋 API 端点速查表

### 认证相关
| 方法 | 端点 | 说明 |
|------|------|------|
| POST | `/auth/register` | 用户注册 |
| POST | `/auth/login` | 用户登录 |
| POST | `/auth/logout` | 用户登出 |
| GET | `/auth/me` | 获取当前用户信息 |
| POST | `/auth/refresh` | 刷新访问令牌 |
| POST | `/auth/verify-email` | 验证邮箱 |

### 视频生成
| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/videos/models` | 获取支持的模型 |
| GET | `/videos/camera-movements` | 获取运镜方式 |
| POST | `/videos/upload-image` | 上传图片 |
| POST | `/videos/generate` | 创建视频任务 |
| GET | `/videos/tasks` | 获取任务列表 |
| GET | `/videos/tasks/{id}` | 获取任务详情 |
| GET | `/videos/queue` | 获取队列信息 |

### 订阅管理
| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/subscriptions/tiers` | 获取套餐列表 |
| GET | `/subscriptions/current` | 获取当前订阅 |
| GET | `/subscriptions/quota` | 获取配额信息 |
| POST | `/subscriptions/upgrade` | 升级订阅 |
| POST | `/subscriptions/cancel` | 取消订阅 |

### 支付相关
| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/payments/history` | 获取支付历史 |
| GET | `/payments/stats` | 获取支付统计 |
| POST | `/payments/paypal/subscription` | 创建PayPal订阅 |
| POST | `/payments/paypal/order` | 创建PayPal订单 |

## 💎 订阅套餐

| 套餐 | 价格 | 积分/月 | 并发任务 | 水印 |
|------|------|---------|----------|------|
| Free | $0 | 60 (总额度) | 2 | 有 |
| Standard | $9.9 | 1000 | 3 | 无 |
| Pro | $19.9 | 3000 | 5 | 无 |
| Ultimate | $39.9 | 10000 | 10 | 无 |

## 🎯 积分消耗规则

| 操作 | 消耗积分 |
|------|----------|
| 文本转视频 (6秒) | 10 |
| 文本转视频 (10秒) | 15 |
| 图片转视频 (6秒) | 12 |
| 图片转视频 (10秒) | 18 |
| 运镜效果 | +2/种 |
| 高分辨率 (1080P) | +5 |

## 🚦 常见错误码

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 401 | 未认证 | 重新登录 |
| 402 | 积分不足 | 升级套餐 |
| 403 | 权限不足 | 验证邮箱 |
| 422 | 参数错误 | 检查参数格式 |
| 429 | 频率超限 | 稍后重试 |
| 502 | 外部服务错误 | 稍后重试 |

### 🌍 国际化支持

API 支持中英文双语：

- **Accept-Language**: `zh-CN` (中文) 或 `en-US` (英文)
- **默认语言**: 中文
- **错误消息**: 根据语言设置返回对应语言的错误信息

### 📝 时间格式

所有时间字段均使用 ISO 8601 UTC 格式：
```
2025-01-20T10:30:00Z
```

### 📊 API 文档统计

- **文档数量**: 8个模块
- **总文档行数**: 3000+ 行
- **覆盖功能**: 认证、用户管理、视频生成、订阅、支付、WebSocket、错误处理
- **示例代码**: 包含完整的请求/响应示例和客户端实现

### 🔗 相关链接

- [项目主页](https://orangeai.me)
- [用户指南](../user-guide.md)
- [技术架构](../v1-architecture.md)
- [开发规范](../project-rules.md)

### 📞 技术支持

如有 API 使用问题，请联系技术支持：
- 邮箱：support@orangeai.me
- 文档更新：本文档会随 API 版本更新而更新

---

**最后更新**: 2025年1月30日  
**API 版本**: v1.0
