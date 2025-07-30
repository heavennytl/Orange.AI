# 用户管理 API 文档

## 📋 概述

用户管理模块提供用户信息查询和管理功能，包括个人资料管理、账户设置等。

## 🚀 API 端点

### 1. 获取用户资料

**端点**: `GET /api/v1/users/profile`

**描述**: 获取当前用户的详细资料信息

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "message": "获取用户资料成功",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "张三",
    "avatar_url": "https://orangeai.me/avatars/user_1.jpg",
    "email_verified": true,
    "phone": "+86 138****8888",
    "phone_verified": false,
    "timezone": "Asia/Shanghai",
    "language": "zh-CN",
    "created_at": "2025-01-20T10:30:00Z",
    "last_login": "2025-01-30T08:15:00Z",
    "profile_completed": true
  },
  "error": null
}
```

**字段说明**:
- `id`: 用户唯一标识
- `email`: 邮箱地址
- `full_name`: 用户姓名
- `avatar_url`: 头像URL
- `email_verified`: 邮箱是否已验证
- `phone`: 手机号码（脱敏显示）
- `phone_verified`: 手机号是否已验证
- `timezone`: 用户时区
- `language`: 界面语言
- `profile_completed`: 资料是否完整

**错误响应**:
- `401`: 未认证
- `404`: 用户不存在

### 2. 更新用户资料

**端点**: `PUT /api/v1/users/profile`

**描述**: 更新当前用户的资料信息

**认证**: 需要登录

**请求参数**:
```json
{
  "full_name": "李四",
  "phone": "+86 13800138000",
  "timezone": "Asia/Shanghai",
  "language": "en-US"
}
```

**参数说明**:
- `full_name`: 用户姓名，可选
- `phone`: 手机号码，可选
- `timezone`: 时区设置，可选
- `language`: 界面语言，可选值：`zh-CN`, `en-US`

**成功响应** (200):
```json
{
  "success": true,
  "message": "用户资料更新成功",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "李四",
    "phone": "+86 138****8000",
    "timezone": "Asia/Shanghai",
    "language": "en-US",
    "updated_at": "2025-01-30T10:30:00Z"
  },
  "error": null
}
```

**错误响应**:
- `400`: 参数验证失败
- `401`: 未认证
- `422`: 手机号格式错误

### 3. 上传头像

**端点**: `POST /api/v1/users/avatar`

**描述**: 上传用户头像

**认证**: 需要登录

**请求参数**:
- Content-Type: `multipart/form-data`
- `file`: 头像文件 (支持 JPG, PNG，最大 5MB，建议正方形)

**成功响应** (200):
```json
{
  "success": true,
  "message": "头像上传成功",
  "data": {
    "avatar_url": "https://orangeai.me/avatars/user_1_20250130.jpg",
    "file_size": 512000,
    "dimensions": {
      "width": 400,
      "height": 400
    }
  },
  "error": null
}
```

**错误响应**:
- `400`: 文件格式不支持或文件过大
- `401`: 未认证

### 4. 获取用户统计信息

**端点**: `GET /api/v1/users/stats`

**描述**: 获取当前用户的使用统计信息

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "total_videos_generated": 25,
    "total_credits_consumed": 350,
    "total_credits_purchased": 500,
    "current_subscription": {
      "tier": "standard",
      "status": "active",
      "expires_at": "2025-02-20T10:30:00Z"
    },
    "this_month": {
      "videos_generated": 8,
      "credits_consumed": 120
    },
    "account_age_days": 45,
    "last_video_generated_at": "2025-01-29T15:20:00Z"
  },
  "error": null
}
```

**字段说明**:
- `total_videos_generated`: 总生成视频数
- `total_credits_consumed`: 总消耗积分
- `total_credits_purchased`: 总购买积分
- `current_subscription`: 当前订阅信息
- `this_month`: 本月统计
- `account_age_days`: 账户注册天数
- `last_video_generated_at`: 最后生成视频时间

### 5. 获取用户活动日志

**端点**: `GET /api/v1/users/activity`

**描述**: 获取用户的活动记录

**认证**: 需要登录

**查询参数**:
- `page`: 页码，默认1
- `per_page`: 每页数量，默认20，最大50
- `activity_type`: 活动类型过滤，可选值：`login`, `video_generation`, `subscription`, `payment`
- `start_date`: 开始日期，格式：`YYYY-MM-DD`
- `end_date`: 结束日期，格式：`YYYY-MM-DD`

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "activities": [
      {
        "id": 1001,
        "activity_type": "video_generation",
        "description": "生成视频：一只可爱的小猫...",
        "metadata": {
          "task_id": 123,
          "model": "MiniMax-Hailuo-02",
          "credits_consumed": 10
        },
        "ip_address": "192.168.1.100",
        "user_agent": "Mozilla/5.0...",
        "created_at": "2025-01-30T10:30:00Z"
      },
      {
        "id": 1000,
        "activity_type": "login",
        "description": "用户登录",
        "metadata": {
          "login_method": "email"
        },
        "ip_address": "192.168.1.100",
        "created_at": "2025-01-30T08:15:00Z"
      }
    ],
    "pagination": {
      "total": 150,
      "page": 1,
      "per_page": 20,
      "total_pages": 8,
      "has_next": true,
      "has_prev": false
    }
  },
  "error": null
}
```

### 6. 修改密码

**端点**: `PUT /api/v1/users/password`

**描述**: 修改用户密码

**认证**: 需要登录

**请求参数**:
```json
{
  "current_password": "old_password",
  "new_password": "new_password",
  "confirm_password": "new_password"
}
```

**参数说明**:
- `current_password`: 当前密码
- `new_password`: 新密码，最少8位
- `confirm_password`: 确认新密码，必须与新密码一致

**成功响应** (200):
```json
{
  "success": true,
  "message": "密码修改成功",
  "data": null,
  "error": null
}
```

**错误响应**:
- `400`: 当前密码错误
- `422`: 新密码格式不正确或两次输入不一致

### 7. 删除账户

**端点**: `DELETE /api/v1/users/account`

**描述**: 删除用户账户（软删除）

**认证**: 需要登录

**请求参数**:
```json
{
  "password": "user_password",
  "reason": "不再使用该服务",
  "confirm_deletion": true
}
```

**参数说明**:
- `password`: 用户密码确认
- `reason`: 删除原因，可选
- `confirm_deletion`: 确认删除，必须为 true

**成功响应** (200):
```json
{
  "success": true,
  "message": "账户删除成功，您的数据将在30天后永久删除",
  "data": {
    "deletion_scheduled_at": "2025-03-01T10:30:00Z",
    "recovery_deadline": "2025-03-01T10:30:00Z"
  },
  "error": null
}
```

**错误响应**:
- `400`: 密码错误或确认删除参数错误
- `409`: 账户有未完成的订阅或任务

### 8. 恢复已删除账户

**端点**: `POST /api/v1/users/recover`

**描述**: 恢复已删除的账户

**认证**: 不需要（使用邮箱和密码验证）

**请求参数**:
```json
{
  "email": "user@example.com",
  "password": "user_password"
}
```

**成功响应** (200):
```json
{
  "success": true,
  "message": "账户恢复成功",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "full_name": "张三",
      "recovered_at": "2025-01-30T10:30:00Z"
    }
  },
  "error": null
}
```

**错误响应**:
- `404`: 账户不存在或已永久删除
- `401`: 邮箱或密码错误

## 🔐 安全特性

### 1. 数据保护
- 敏感信息（如手机号）自动脱敏显示
- 密码使用 bcrypt 哈希存储
- 活动日志记录用户操作

### 2. 账户安全
- 修改密码需要验证当前密码
- 删除账户需要密码确认
- 软删除机制，30天内可恢复

### 3. 隐私保护
- 用户可以查看自己的活动记录
- 支持账户删除和数据清理
- 遵循数据保护法规

## 🚦 限制说明

### 1. 文件限制
- **头像格式**: JPG, PNG
- **头像大小**: 最大 5MB
- **头像尺寸**: 建议正方形，最小 100x100

### 2. 操作限制
- **修改资料**: 10次/小时
- **上传头像**: 5次/小时
- **修改密码**: 3次/小时

### 3. 数据保留
- **活动日志**: 保留1年
- **已删除账户**: 30天后永久删除
- **头像文件**: 账户删除后立即清理

## 📝 活动类型说明

| 类型 | 说明 | 记录内容 |
|------|------|----------|
| login | 用户登录 | 登录时间、IP地址、设备信息 |
| video_generation | 视频生成 | 任务ID、模型、积分消耗 |
| subscription | 订阅操作 | 套餐变更、支付信息 |
| payment | 支付操作 | 支付金额、支付方式 |
| profile_update | 资料更新 | 更新字段、更新时间 |
| password_change | 密码修改 | 修改时间、IP地址 |

## 🔗 相关文档

- [认证 API](./authentication.md)
- [订阅管理 API](./subscriptions.md)
- [错误码说明](./error-codes.md)

---

**最后更新**: 2025年1月30日
