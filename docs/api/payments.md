# 支付 API 文档

## 📋 概述

支付模块集成 PayPal 支付系统，提供订阅支付、一次性支付、支付历史查询等功能。支持多种支付场景和完整的支付生命周期管理。

## 💳 支付方式

- **PayPal**: 主要支付方式，支持信用卡、借记卡、PayPal余额
- **货币**: USD (美元)
- **支付类型**: 订阅支付、一次性支付

## 🚀 API 端点

### 1. 获取支付历史

**端点**: `GET /api/v1/payments/history`

**描述**: 获取当前用户的支付记录

**认证**: 需要登录

**查询参数**:
- `page`: 页码，默认1
- `per_page`: 每页数量，默认20，最大50
- `status`: 支付状态过滤，可选值：`pending`, `completed`, `failed`, `cancelled`, `refunded`
- `payment_type`: 支付类型过滤，可选值：`subscription`, `one_time`, `upgrade`
- `start_date`: 开始日期，格式：`YYYY-MM-DD`
- `end_date`: 结束日期，格式：`YYYY-MM-DD`

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": 1001,
        "user_id": 1,
        "amount": 9.90,
        "currency": "USD",
        "payment_type": "subscription",
        "provider": "paypal",
        "status": "completed",
        "description": "Standard标准版月度订阅",
        "paypal_order_id": "8XY12345678901234",
        "paypal_payment_id": "PAYID-ABCDEFG",
        "subscription_tier": "standard",
        "billing_cycle": "monthly",
        "payment_method": "paypal",
        "created_at": "2025-01-01T10:30:00Z",
        "completed_at": "2025-01-01T10:31:00Z"
      },
      {
        "id": 1000,
        "user_id": 1,
        "amount": 19.90,
        "currency": "USD",
        "payment_type": "upgrade",
        "provider": "paypal",
        "status": "completed",
        "description": "升级到Pro专业版",
        "subscription_tier": "pro",
        "created_at": "2025-01-15T14:20:00Z",
        "completed_at": "2025-01-15T14:21:00Z"
      }
    ],
    "pagination": {
      "total": 12,
      "page": 1,
      "per_page": 20,
      "total_pages": 1,
      "has_next": false,
      "has_prev": false
    }
  },
  "error": null
}
```

### 2. 获取支付统计

**端点**: `GET /api/v1/payments/stats`

**描述**: 获取当前用户的支付统计信息

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "total_payments": 12,
    "total_amount": 119.40,
    "successful_payments": 11,
    "failed_payments": 1,
    "refunded_amount": 0.00,
    "current_month_revenue": 19.90,
    "subscription_revenue": 99.50,
    "one_time_revenue": 19.90,
    "average_payment_amount": 9.95,
    "first_payment_date": "2025-01-01T10:30:00Z",
    "last_payment_date": "2025-01-30T08:15:00Z",
    "payment_methods": {
      "paypal": 12
    },
    "monthly_breakdown": [
      {
        "month": "2025-01",
        "amount": 119.40,
        "payments": 12
      }
    ]
  },
  "error": null
}
```

**字段说明**:
- `total_payments`: 总支付次数
- `total_amount`: 总支付金额
- `successful_payments`: 成功支付次数
- `failed_payments`: 失败支付次数
- `refunded_amount`: 退款总金额
- `subscription_revenue`: 订阅收入
- `one_time_revenue`: 一次性支付收入

### 3. 创建 PayPal 订阅

**端点**: `POST /api/v1/payments/paypal/subscription`

**描述**: 创建 PayPal 订阅支付

**认证**: 需要登录

**请求参数**:
```json
{
  "subscription_tier": "standard",
  "billing_cycle": "monthly",
  "return_url": "https://orangeai.me/dashboard?payment=success",
  "cancel_url": "https://orangeai.me/dashboard?payment=cancelled"
}
```

**参数说明**:
- `subscription_tier`: 订阅套餐，可选值：`standard`, `pro`, `ultimate`
- `billing_cycle`: 计费周期，目前只支持 `monthly`
- `return_url`: 支付成功后的返回URL
- `cancel_url`: 支付取消后的返回URL

**成功响应** (201):
```json
{
  "success": true,
  "message": "PayPal订阅创建成功",
  "data": {
    "subscription_id": "I-BW452GLLEP1G",
    "approval_url": "https://www.paypal.com/webapps/billing/subscriptions/...",
    "status": "pending",
    "plan_id": "P-5ML4271244454362WXNWU5NQ",
    "amount": 9.90,
    "currency": "USD"
  },
  "error": null
}
```

**错误响应**:
- `400`: 参数验证失败
- `402`: PayPal 服务不可用
- `409`: 用户已有活跃订阅

### 4. 创建一次性支付

**端点**: `POST /api/v1/payments/paypal/order`

**描述**: 创建 PayPal 一次性支付订单

**认证**: 需要登录

**请求参数**:
```json
{
  "amount": 50.00,
  "description": "购买额外积分",
  "credits": 5000,
  "return_url": "https://orangeai.me/dashboard?payment=success",
  "cancel_url": "https://orangeai.me/dashboard?payment=cancelled"
}
```

**参数说明**:
- `amount`: 支付金额
- `description`: 支付描述
- `credits`: 购买的积分数量
- `return_url`: 支付成功后的返回URL
- `cancel_url`: 支付取消后的返回URL

**成功响应** (201):
```json
{
  "success": true,
  "message": "PayPal订单创建成功",
  "data": {
    "order_id": "8XY12345678901234",
    "approval_url": "https://www.paypal.com/checkoutnow?token=8XY12345678901234",
    "status": "pending",
    "amount": 50.00,
    "currency": "USD"
  },
  "error": null
}
```

### 5. 确认支付

**端点**: `POST /api/v1/payments/paypal/capture`

**描述**: 确认并捕获 PayPal 支付

**认证**: 需要登录

**请求参数**:
```json
{
  "order_id": "8XY12345678901234",
  "payer_id": "ABCDEFGHIJKLM"
}
```

**参数说明**:
- `order_id`: PayPal 订单ID
- `payer_id`: PayPal 付款人ID

**成功响应** (200):
```json
{
  "success": true,
  "message": "支付确认成功",
  "data": {
    "payment_id": 1001,
    "status": "completed",
    "amount": 50.00,
    "credits_added": 5000,
    "transaction_id": "PAYID-ABCDEFG",
    "completed_at": "2025-01-30T10:30:00Z"
  },
  "error": null
}
```

**错误响应**:
- `400`: 订单ID无效或已处理
- `402`: 支付处理失败

### 6. 取消支付

**端点**: `POST /api/v1/payments/cancel`

**描述**: 取消待处理的支付

**认证**: 需要登录

**请求参数**:
```json
{
  "payment_id": 1001,
  "reason": "用户取消"
}
```

**成功响应** (200):
```json
{
  "success": true,
  "message": "支付取消成功",
  "data": {
    "payment_id": 1001,
    "status": "cancelled",
    "cancelled_at": "2025-01-30T10:30:00Z"
  },
  "error": null
}
```

### 7. 申请退款

**端点**: `POST /api/v1/payments/refund`

**描述**: 申请支付退款

**认证**: 需要登录

**请求参数**:
```json
{
  "payment_id": 1001,
  "amount": 9.90,
  "reason": "服务不满意"
}
```

**参数说明**:
- `payment_id`: 支付记录ID
- `amount`: 退款金额，可选（默认全额退款）
- `reason`: 退款原因

**成功响应** (200):
```json
{
  "success": true,
  "message": "退款申请已提交",
  "data": {
    "payment_id": 1001,
    "refund_amount": 9.90,
    "refund_status": "pending",
    "refund_id": "REFUND-123456",
    "processed_at": "2025-01-30T10:30:00Z"
  },
  "error": null
}
```

**错误响应**:
- `400`: 支付不符合退款条件
- `404`: 支付记录不存在

### 8. PayPal Webhook 处理

**端点**: `POST /api/v1/payments/webhook/paypal`

**描述**: 处理 PayPal Webhook 事件（系统内部使用）

**认证**: PayPal 签名验证

**支持的事件类型**:
- `BILLING.SUBSCRIPTION.ACTIVATED`: 订阅激活
- `BILLING.SUBSCRIPTION.CANCELLED`: 订阅取消
- `PAYMENT.SALE.COMPLETED`: 支付完成
- `PAYMENT.SALE.DENIED`: 支付被拒绝

**成功响应** (200):
```json
{
  "status": "success",
  "message": "Webhook处理成功"
}
```

## 💰 支付流程说明

### 1. 订阅支付流程
```
1. 用户选择套餐 → 2. 创建PayPal订阅 → 3. 跳转PayPal支付
4. 用户完成支付 → 5. PayPal回调确认 → 6. 激活订阅
```

### 2. 一次性支付流程
```
1. 用户选择积分包 → 2. 创建PayPal订单 → 3. 跳转PayPal支付
4. 用户完成支付 → 5. 确认支付 → 6. 添加积分
```

### 3. 退款流程
```
1. 用户申请退款 → 2. 系统审核 → 3. 处理PayPal退款
4. 退款完成 → 5. 更新订阅状态 → 6. 通知用户
```

## 📊 支付状态说明

| 状态 | 说明 | 可操作 |
|------|------|--------|
| pending | 待支付 | 完成支付、取消支付 |
| completed | 支付成功 | 申请退款 |
| failed | 支付失败 | 重新支付 |
| cancelled | 已取消 | 重新支付 |
| refunded | 已退款 | 查看详情 |
| processing | 处理中 | 等待处理 |

## 🔐 安全特性

### 1. 支付安全
- PayPal 官方 SDK 集成
- HTTPS 加密传输
- Webhook 签名验证

### 2. 数据保护
- 不存储敏感支付信息
- 支付记录加密存储
- 定期安全审计

### 3. 风险控制
- 重复支付检测
- 异常交易监控
- 自动风险评估

## 🚦 限制说明

### 1. 支付限制
- **最小金额**: $1.00
- **最大金额**: $1000.00
- **支付频率**: 每小时最多10次

### 2. 退款政策
- **退款期限**: 支付后30天内
- **退款条件**: 服务未使用或技术问题
- **处理时间**: 3-5个工作日

### 3. 货币支持
- **主要货币**: USD
- **汇率**: 实时汇率转换
- **手续费**: 由PayPal收取

## 📝 错误码说明

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 400 | 请求参数错误 | 检查支付参数 |
| 402 | 支付处理失败 | 检查PayPal账户或重试 |
| 404 | 支付记录不存在 | 确认支付ID正确 |
| 409 | 重复支付 | 检查是否已有活跃订阅 |
| 422 | 参数验证失败 | 检查金额和货币格式 |
| 502 | PayPal服务不可用 | 稍后重试 |

## 🔗 相关文档

- [订阅管理 API](./subscriptions.md)
- [用户管理 API](./user-management.md)
- [错误码说明](./error-codes.md)

---

**最后更新**: 2025年1月30日
