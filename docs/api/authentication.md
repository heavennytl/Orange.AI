# 认证 API 文档

## 📋 概述

Orange.ai 使用基于 JWT 的认证机制，支持 HttpOnly Cookie 和 Bearer Token 两种认证方式。

### 🔐 认证方式

1. **HttpOnly Cookie** (推荐)：更安全，防止 XSS 攻击
2. **Bearer Token**：传统方式，适用于移动端或第三方集成

## 🚀 API 端点

### 1. 用户注册

**端点**: `POST /api/v1/auth/register`

**描述**: 注册新用户账户

**请求参数**:
```json
{
  "email": "user@example.com",
  "password": "your_password",
  "username": "your_username"  // 可选，默认使用邮箱前缀
}
```

**参数说明**:
- `email`: 邮箱地址，必须唯一
- `password`: 密码，最少8位
- `username`: 用户名，可选

**成功响应** (201):
```json
{
  "success": true,
  "message": "注册成功，请检查邮箱验证链接",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "full_name": "your_username",
      "email_verified": false,
      "created_at": "2025-01-20T10:30:00Z"
    }
  },
  "error": null
}
```

**错误响应**:
- `400`: 邮箱已被注册
- `422`: 参数验证失败

### 2. 用户登录

**端点**: `POST /api/v1/auth/login`

**描述**: 用户登录，设置认证 Cookie

**请求参数**:
```json
{
  "email": "user@example.com",
  "password": "your_password"
}
```

**成功响应** (200):
```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "full_name": "your_username",
      "email_verified": true,
      "last_login": "2025-01-20T10:30:00Z"
    }
  },
  "error": null
}
```

**Cookie 设置**:
- `access_token`: 访问令牌 (HttpOnly, 15分钟有效)
- `refresh_token`: 刷新令牌 (HttpOnly, 7天有效)

**错误响应**:
- `401`: 邮箱或密码错误
- `403`: 邮箱未验证

### 3. 用户登出

**端点**: `POST /api/v1/auth/logout`

**描述**: 用户登出，清除认证 Cookie

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "message": "登出成功",
  "data": null,
  "error": null
}
```

### 4. 获取当前用户信息

**端点**: `GET /api/v1/auth/me`

**描述**: 获取当前登录用户的详细信息

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "message": "获取用户信息成功",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "your_username",
    "email_verified": true,
    "created_at": "2025-01-20T10:30:00Z",
    "last_login": "2025-01-20T10:30:00Z"
  },
  "error": null
}
```

**错误响应**:
- `401`: 未认证或令牌无效

### 5. 刷新访问令牌

**端点**: `POST /api/v1/auth/refresh`

**描述**: 使用刷新令牌获取新的访问令牌

**认证**: 需要有效的 refresh_token Cookie

**成功响应** (200):
```json
{
  "success": true,
  "message": "令牌刷新成功",
  "data": null,
  "error": null
}
```

**Cookie 更新**:
- 设置新的 `access_token`
- 可能更新 `refresh_token`

**错误响应**:
- `401`: 刷新令牌无效或过期

### 6. 邮箱验证

**端点**: `POST /api/v1/auth/verify-email`

**描述**: 验证用户邮箱地址

**请求参数**:
```json
{
  "token": "email_verification_token"
}
```

**成功响应** (200):
```json
{
  "success": true,
  "message": "邮箱验证成功",
  "data": null,
  "error": null
}
```

**错误响应**:
- `400`: 验证令牌无效或过期
- `404`: 用户不存在

### 7. 重发验证邮件

**端点**: `POST /api/v1/auth/resend-verification`

**描述**: 重新发送邮箱验证邮件

**请求参数**:
```json
{
  "email": "user@example.com"
}
```

**成功响应** (200):
```json
{
  "success": true,
  "message": "验证邮件已发送",
  "data": null,
  "error": null
}
```

**错误响应**:
- `404`: 用户不存在
- `400`: 邮箱已验证

## 🔧 认证机制详解

### HttpOnly Cookie 认证 (推荐)

**优势**:
- 防止 XSS 攻击
- 自动处理令牌刷新
- 更安全的存储方式

**使用方式**:
```bash
# 登录时会自动设置 Cookie
curl -X POST https://orangeai.me/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email": "user@example.com", "password": "password"}'

# 后续请求携带 Cookie
curl -X GET https://orangeai.me/api/v1/auth/me \
  -b cookies.txt
```

### Bearer Token 认证

**使用方式**:
```bash
# 在 Authorization 头中携带令牌
curl -X GET https://orangeai.me/api/v1/auth/me \
  -H "Authorization: Bearer your_access_token"
```

## 🚦 安全特性

### 1. 令牌过期时间
- **访问令牌**: 15分钟
- **刷新令牌**: 7天
- **邮箱验证令牌**: 24小时

### 2. 密码安全
- 使用 bcrypt 哈希算法
- 最少8位密码要求
- 防止暴力破解 (20次/5分钟)

### 3. 邮箱验证
- 注册后必须验证邮箱才能登录
- 验证令牌一次性使用
- 支持重发验证邮件

### 4. 速率限制
- 登录 API: 20次/5分钟
- 注册 API: 10次/5分钟
- 其他认证 API: 100次/5分钟

## 📝 错误码说明

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 400 | 请求参数错误 | 检查请求参数格式 |
| 401 | 认证失败 | 重新登录或刷新令牌 |
| 403 | 权限不足 | 验证邮箱或检查账户状态 |
| 422 | 参数验证失败 | 检查参数类型和格式 |
| 429 | 请求频率超限 | 稍后重试 |

## 🔗 相关文档

- [用户管理 API](./user-management.md)
- [错误码说明](./error-codes.md)
- [API 概览](./README.md)

---

**最后更新**: 2025年1月30日
