# 错误码说明文档

## 📋 概述

本文档详细说明了 Orange.ai API 中所有可能出现的错误码、错误类型和解决方案。所有错误响应都遵循统一的格式。

## 🔧 错误响应格式

### 标准错误响应
```json
{
  "success": false,
  "error": {
    "code": 400,
    "message": "请求参数错误",
    "type": "validation_error"
  },
  "data": null
}
```

### 详细错误响应
```json
{
  "success": false,
  "error": {
    "code": 422,
    "message": "参数验证失败",
    "type": "validation_error",
    "details": {
      "field": "email",
      "issue": "邮箱格式不正确"
    }
  },
  "data": null
}
```

## 🚨 HTTP 状态码

### 2xx 成功状态码

| 状态码 | 说明 | 使用场景 |
|--------|------|----------|
| 200 | OK | 请求成功 |
| 201 | Created | 资源创建成功 |
| 202 | Accepted | 请求已接受，异步处理中 |
| 204 | No Content | 请求成功，无返回内容 |

### 4xx 客户端错误

| 状态码 | 说明 | 常见原因 | 解决方案 |
|--------|------|----------|----------|
| 400 | Bad Request | 请求参数错误 | 检查请求参数格式和内容 |
| 401 | Unauthorized | 未认证或认证失败 | 重新登录或刷新令牌 |
| 403 | Forbidden | 权限不足 | 检查用户权限或账户状态 |
| 404 | Not Found | 资源不存在 | 确认请求的资源ID正确 |
| 405 | Method Not Allowed | HTTP方法不允许 | 使用正确的HTTP方法 |
| 409 | Conflict | 资源冲突 | 检查资源状态或重试 |
| 422 | Unprocessable Entity | 参数验证失败 | 检查参数类型和格式 |
| 429 | Too Many Requests | 请求频率超限 | 稍后重试或降低请求频率 |

### 5xx 服务器错误

| 状态码 | 说明 | 常见原因 | 解决方案 |
|--------|------|----------|----------|
| 500 | Internal Server Error | 服务器内部错误 | 联系技术支持 |
| 502 | Bad Gateway | 外部服务不可用 | 稍后重试 |
| 503 | Service Unavailable | 服务暂时不可用 | 稍后重试 |
| 504 | Gateway Timeout | 网关超时 | 稍后重试 |

## 🔍 错误类型分类

### 1. 认证错误 (Authentication Errors)

#### 401001 - 未认证
```json
{
  "code": 401,
  "message": "请先登录",
  "type": "authentication_required"
}
```
**解决方案**: 调用登录API获取认证令牌

#### 401002 - 令牌无效
```json
{
  "code": 401,
  "message": "访问令牌无效或已过期",
  "type": "invalid_token"
}
```
**解决方案**: 使用刷新令牌获取新的访问令牌

#### 401003 - 令牌过期
```json
{
  "code": 401,
  "message": "访问令牌已过期",
  "type": "token_expired"
}
```
**解决方案**: 自动刷新令牌或重新登录

#### 403001 - 邮箱未验证
```json
{
  "code": 403,
  "message": "请先验证您的邮箱地址",
  "type": "email_not_verified"
}
```
**解决方案**: 完成邮箱验证流程

### 2. 参数验证错误 (Validation Errors)

#### 422001 - 必填参数缺失
```json
{
  "code": 422,
  "message": "缺少必填参数",
  "type": "missing_required_field",
  "details": {
    "field": "email",
    "message": "邮箱地址不能为空"
  }
}
```

#### 422002 - 参数格式错误
```json
{
  "code": 422,
  "message": "参数格式错误",
  "type": "invalid_format",
  "details": {
    "field": "email",
    "message": "邮箱格式不正确"
  }
}
```

#### 422003 - 参数值超出范围
```json
{
  "code": 422,
  "message": "参数值超出允许范围",
  "type": "value_out_of_range",
  "details": {
    "field": "duration",
    "message": "视频时长只能是6秒或10秒"
  }
}
```

### 3. 业务逻辑错误 (Business Logic Errors)

#### 402001 - 积分不足
```json
{
  "code": 402,
  "message": "您的积分余额不足，请升级套餐或购买积分",
  "type": "insufficient_credits",
  "details": {
    "required_credits": 10,
    "available_credits": 5
  }
}
```

#### 402002 - 配额超限
```json
{
  "code": 402,
  "message": "您已达到当前套餐的并发任务上限",
  "type": "quota_exceeded",
  "details": {
    "max_concurrent_tasks": 2,
    "current_tasks": 2
  }
}
```

#### 409001 - 资源冲突
```json
{
  "code": 409,
  "message": "邮箱地址已被注册",
  "type": "resource_conflict",
  "details": {
    "field": "email",
    "conflict_type": "already_exists"
  }
}
```

#### 409002 - 状态冲突
```json
{
  "code": 409,
  "message": "任务当前状态不允许此操作",
  "type": "state_conflict",
  "details": {
    "current_state": "Processing",
    "required_state": "Pending"
  }
}
```

### 4. 文件处理错误 (File Processing Errors)

#### 400001 - 文件格式不支持
```json
{
  "code": 400,
  "message": "不支持的文件格式",
  "type": "unsupported_file_format",
  "details": {
    "uploaded_format": "gif",
    "supported_formats": ["jpg", "png", "webp"]
  }
}
```

#### 400002 - 文件过大
```json
{
  "code": 400,
  "message": "文件大小超出限制",
  "type": "file_too_large",
  "details": {
    "file_size": 15728640,
    "max_size": 10485760
  }
}
```

#### 400003 - 文件损坏
```json
{
  "code": 400,
  "message": "文件损坏或格式错误",
  "type": "corrupted_file"
}
```

### 5. 外部服务错误 (External Service Errors)

#### 502001 - MiniMax API 错误
```json
{
  "code": 502,
  "message": "视频生成服务暂时不可用",
  "type": "minimax_service_error",
  "details": {
    "external_code": 1002,
    "external_message": "API调用频率超限"
  }
}
```

#### 502002 - PayPal 服务错误
```json
{
  "code": 502,
  "message": "支付服务暂时不可用",
  "type": "paypal_service_error",
  "details": {
    "external_code": "PAYMENT_DENIED",
    "external_message": "Payment was denied"
  }
}
```

#### 503001 - 数据库连接错误
```json
{
  "code": 503,
  "message": "数据库服务暂时不可用",
  "type": "database_unavailable"
}
```

#### 503002 - Redis 连接错误
```json
{
  "code": 503,
  "message": "缓存服务暂时不可用",
  "type": "cache_unavailable"
}
```

### 6. 速率限制错误 (Rate Limiting Errors)

#### 429001 - API 调用频率超限
```json
{
  "code": 429,
  "message": "API调用频率超出限制",
  "type": "rate_limit_exceeded",
  "details": {
    "limit": 100,
    "window": "5分钟",
    "retry_after": 300
  }
}
```

#### 429002 - 登录尝试频率超限
```json
{
  "code": 429,
  "message": "登录尝试过于频繁，请稍后重试",
  "type": "login_rate_limit",
  "details": {
    "retry_after": 300
  }
}
```

## 🔧 MiniMax API 错误码映射

| MiniMax 错误码 | HTTP 状态码 | 错误类型 | 说明 | 处理方式 |
|----------------|-------------|----------|------|----------|
| 0 | 200 | success | 成功 | 正常处理 |
| 1002 | 429 | rate_limit | API调用频率超限 | 延迟重试 |
| 1004 | 401 | auth_failed | 鉴权失败 | 检查API密钥 |
| 1008 | 402 | insufficient_balance | 余额不足 | 通知管理员充值 |
| 1026 | 400 | sensitive_content | 视频描述敏感 | 提示用户修改 |
| 1027 | 400 | sensitive_video | 生成视频敏感 | 退还积分 |
| 2013 | 400 | invalid_params | 参数异常 | 检查参数 |
| 2049 | 401 | invalid_api_key | 无效API密钥 | 检查配置 |

## 🛠️ 错误处理最佳实践

### 1. 客户端错误处理

```javascript
async function handleApiCall(apiFunction) {
    try {
        const response = await apiFunction();
        return response.data;
    } catch (error) {
        const errorData = error.response?.data?.error;
        
        switch (errorData?.code) {
            case 401:
                // 认证错误，尝试刷新令牌
                await refreshToken();
                return handleApiCall(apiFunction);
                
            case 402:
                // 积分不足，显示升级提示
                showUpgradeDialog();
                break;
                
            case 429:
                // 频率限制，延迟重试
                const retryAfter = errorData.details?.retry_after || 60;
                setTimeout(() => handleApiCall(apiFunction), retryAfter * 1000);
                break;
                
            case 502:
            case 503:
                // 服务不可用，稍后重试
                setTimeout(() => handleApiCall(apiFunction), 5000);
                break;
                
            default:
                // 显示错误消息
                showErrorMessage(errorData?.message || '请求失败');
        }
    }
}
```

### 2. 错误重试策略

```javascript
class RetryHandler {
    constructor(maxRetries = 3, baseDelay = 1000) {
        this.maxRetries = maxRetries;
        this.baseDelay = baseDelay;
    }

    async retry(fn, retryableErrors = [502, 503, 504]) {
        let lastError;
        
        for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
            try {
                return await fn();
            } catch (error) {
                lastError = error;
                const statusCode = error.response?.status;
                
                if (!retryableErrors.includes(statusCode) || attempt === this.maxRetries) {
                    throw error;
                }
                
                // 指数退避
                const delay = this.baseDelay * Math.pow(2, attempt);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        
        throw lastError;
    }
}
```

### 3. 用户友好的错误提示

```javascript
function getErrorMessage(error) {
    const errorData = error.response?.data?.error;
    
    const errorMessages = {
        401: '请重新登录',
        402: '积分不足，请升级套餐',
        403: '权限不足',
        404: '请求的资源不存在',
        422: '输入信息有误，请检查后重试',
        429: '操作过于频繁，请稍后重试',
        500: '服务器错误，请稍后重试',
        502: '外部服务暂时不可用',
        503: '服务暂时不可用，请稍后重试'
    };
    
    return errorData?.message || errorMessages[errorData?.code] || '请求失败，请重试';
}
```

## 📞 技术支持

如果遇到文档中未涵盖的错误码或需要技术支持，请联系：

- **邮箱**: support@orangeai.me
- **错误报告**: 请提供完整的错误响应和请求信息
- **紧急问题**: 请在邮件标题中标注 [URGENT]

## 🔗 相关文档

- [API 概览](./README.md)
- [认证 API](./authentication.md)
- [视频生成 API](./video-generation.md)
- [支付 API](./payments.md)

---

**最后更新**: 2025年1月30日
