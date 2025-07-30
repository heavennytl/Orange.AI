# 订阅管理 API 文档

## 📋 概述

订阅管理模块提供用户套餐管理、积分查询、配额使用等功能，支持多层级订阅套餐和灵活的积分系统。

## 💎 订阅套餐

| 套餐 | 价格 | 积分 | 并发任务 | 水印 | 特性 |
|------|------|------|----------|------|------|
| Free | $0/月 | 60 (总额度) | 2 | 有 | 基础功能 |
| Standard | $9.9/月 | 1000/月 | 3 | 无 | 标准功能 |
| Pro | $19.9/月 | 3000/月 | 5 | 无 | 专业功能 |
| Ultimate | $39.9/月 | 10000/月 | 10 | 无 | 全部功能 |

## 🚀 API 端点

### 1. 获取订阅套餐列表

**端点**: `GET /api/v1/subscriptions/tiers`

**描述**: 获取所有可用的订阅套餐配置

**认证**: 可选（登录用户会显示当前套餐）

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "tiers": [
      {
        "tier": "free",
        "name": "Free免费版",
        "price": 0.00,
        "currency": "USD",
        "billing_cycle": "monthly",
        "credits_per_month": 60,
        "max_concurrent_tasks": 2,
        "has_watermark": true,
        "features": [
          "基础视频生成",
          "标准分辨率",
          "社区支持"
        ],
        "limitations": [
          "带水印",
          "总额度限制",
          "基础模型"
        ]
      },
      {
        "tier": "standard",
        "name": "Standard标准版",
        "price": 9.90,
        "currency": "USD",
        "billing_cycle": "monthly",
        "credits_per_month": 1000,
        "max_concurrent_tasks": 3,
        "has_watermark": false,
        "features": [
          "无水印视频",
          "高清分辨率",
          "运镜效果",
          "邮件支持"
        ]
      }
    ],
    "current_user_tier": "free"
  },
  "error": null
}
```

### 2. 获取当前订阅信息

**端点**: `GET /api/v1/subscriptions/current`

**描述**: 获取当前用户的订阅详情

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 1,
    "tier": "standard",
    "status": "active",
    "paypal_subscription_id": "I-BW452GLLEP1G",
    "current_period_start": "2025-01-01T00:00:00Z",
    "current_period_end": "2025-02-01T00:00:00Z",
    "cancel_at_period_end": false,
    "created_at": "2025-01-01T10:30:00Z",
    "updated_at": "2025-01-30T08:15:00Z",
    "config": {
      "tier": "standard",
      "name": "Standard标准版",
      "price": 9.90,
      "credits_per_month": 1000,
      "max_concurrent_tasks": 3,
      "has_watermark": false
    }
  },
  "error": null
}
```

**字段说明**:
- `status`: 订阅状态，可能值：`active`, `cancelled`, `expired`, `pending`
- `cancel_at_period_end`: 是否在当前周期结束时取消
- `config`: 套餐配置信息

### 3. 获取用户配额信息

**端点**: `GET /api/v1/subscriptions/quota`

**描述**: 获取当前用户的积分配额和使用情况

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_id": 1,
    "total_credits": 1000,
    "used_credits": 350,
    "remaining_credits": 650,
    "credits_reset_date": "2025-02-01T00:00:00Z",
    "last_reset_date": "2025-01-01T00:00:00Z",
    "lifetime_video_count": 45,
    "this_month_video_count": 12,
    "subscription_tier": "standard",
    "usage_percentage": 35.0,
    "days_until_reset": 2
  },
  "error": null
}
```

**字段说明**:
- `total_credits`: 总积分额度
- `used_credits`: 已使用积分
- `remaining_credits`: 剩余积分
- `credits_reset_date`: 积分重置日期
- `usage_percentage`: 使用百分比
- `days_until_reset`: 距离重置天数

### 4. 获取积分使用历史

**端点**: `GET /api/v1/subscriptions/credits/history`

**描述**: 获取用户的积分使用记录

**认证**: 需要登录

**查询参数**:
- `page`: 页码，默认1
- `per_page`: 每页数量，默认20，最大50
- `transaction_type`: 交易类型，可选值：`consume`, `refund`, `purchase`, `reset`
- `start_date`: 开始日期，格式：`YYYY-MM-DD`
- `end_date`: 结束日期，格式：`YYYY-MM-DD`

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": 1001,
        "user_id": 1,
        "amount": -10,
        "transaction_type": "consume",
        "description": "视频生成任务消耗",
        "video_task_id": 123,
        "balance_before": 660,
        "balance_after": 650,
        "created_at": "2025-01-30T10:30:00Z"
      },
      {
        "id": 1000,
        "user_id": 1,
        "amount": 1000,
        "transaction_type": "reset",
        "description": "月度积分重置",
        "balance_before": 0,
        "balance_after": 1000,
        "created_at": "2025-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "total": 25,
      "page": 1,
      "per_page": 20,
      "total_pages": 2,
      "has_next": true,
      "has_prev": false
    },
    "summary": {
      "total_consumed": 350,
      "total_refunded": 20,
      "total_purchased": 1000,
      "net_usage": 330
    }
  },
  "error": null
}
```

### 5. 升级订阅

**端点**: `POST /api/v1/subscriptions/upgrade`

**描述**: 升级到更高级的订阅套餐

**认证**: 需要登录

**请求参数**:
```json
{
  "new_tier": "pro",
  "billing_cycle": "monthly",
  "return_url": "https://orangeai.me/dashboard?payment=success",
  "cancel_url": "https://orangeai.me/dashboard?payment=cancelled"
}
```

**参数说明**:
- `new_tier`: 新套餐等级，可选值：`standard`, `pro`, `ultimate`
- `billing_cycle`: 计费周期，目前只支持 `monthly`
- `return_url`: 支付成功后的返回URL
- `cancel_url`: 支付取消后的返回URL

**成功响应** (200):
```json
{
  "success": true,
  "message": "订阅升级请求已创建",
  "data": {
    "paypal_subscription_id": "I-BW452GLLEP1G",
    "approval_url": "https://www.paypal.com/webapps/billing/subscriptions/...",
    "status": "pending",
    "new_tier": "pro",
    "monthly_price": 19.90
  },
  "error": null
}
```

**错误响应**:
- `400`: 无法升级到相同或更低级别的套餐
- `402`: 支付处理失败

### 6. 取消订阅

**端点**: `POST /api/v1/subscriptions/cancel`

**描述**: 取消当前订阅（在当前周期结束时生效）

**认证**: 需要登录

**请求参数**:
```json
{
  "reason": "暂时不需要",
  "cancel_at_period_end": true
}
```

**参数说明**:
- `reason`: 取消原因，可选
- `cancel_at_period_end`: 是否在周期结束时取消，默认 true

**成功响应** (200):
```json
{
  "success": true,
  "message": "订阅取消成功，将在当前周期结束时生效",
  "data": {
    "subscription_id": 1,
    "status": "active",
    "cancel_at_period_end": true,
    "current_period_end": "2025-02-01T00:00:00Z",
    "cancelled_at": "2025-01-30T10:30:00Z"
  },
  "error": null
}
```

### 7. 重新激活订阅

**端点**: `POST /api/v1/subscriptions/reactivate`

**描述**: 重新激活已取消的订阅

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "message": "订阅重新激活成功",
  "data": {
    "subscription_id": 1,
    "status": "active",
    "cancel_at_period_end": false,
    "reactivated_at": "2025-01-30T10:30:00Z"
  },
  "error": null
}
```

**错误响应**:
- `400`: 订阅未处于可重新激活状态
- `404`: 订阅不存在

### 8. 获取订阅统计

**端点**: `GET /api/v1/subscriptions/stats`

**描述**: 获取用户的订阅使用统计

**认证**: 需要登录

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "current_tier": "standard",
    "subscription_days": 30,
    "total_credits_used": 350,
    "total_videos_generated": 35,
    "average_credits_per_video": 10,
    "most_used_model": "MiniMax-Hailuo-02",
    "usage_trends": {
      "daily_average": 11.7,
      "weekly_average": 82,
      "peak_usage_day": "2025-01-25",
      "peak_usage_amount": 45
    },
    "efficiency_metrics": {
      "success_rate": 94.3,
      "average_generation_time": 180,
      "refund_rate": 5.7
    }
  },
  "error": null
}
```

## 💳 积分系统说明

### 1. 积分获取方式
- **订阅套餐**: 每月自动充值
- **一次性购买**: 通过支付购买额外积分
- **推荐奖励**: 邀请新用户注册

### 2. 积分消耗规则
- **文本转视频**: 10-15积分
- **图片转视频**: 12-18积分
- **运镜效果**: +2积分/种
- **高分辨率**: +5积分

### 3. 积分重置规则
- **付费套餐**: 每月1号重置
- **免费套餐**: 总额度，不重置
- **未使用积分**: 不累积到下月

## 📊 订阅状态说明

| 状态 | 说明 | 可操作 |
|------|------|--------|
| active | 活跃订阅 | 升级、取消 |
| cancelled | 已取消（周期内有效） | 重新激活 |
| expired | 已过期 | 重新订阅 |
| pending | 待支付 | 完成支付 |
| suspended | 暂停（支付失败） | 更新支付方式 |

## 🚦 限制说明

### 1. 套餐限制
- **免费套餐**: 总额度60积分，不可升级到更低级别
- **付费套餐**: 只能升级，不能降级
- **取消订阅**: 在当前周期结束时生效

### 2. 积分限制
- **最大余额**: 根据套餐等级限制
- **转移限制**: 积分不可转移给其他用户
- **退款政策**: 失败任务自动退还积分

### 3. 操作限制
- **升级频率**: 每月最多1次
- **取消重新激活**: 每月最多3次

## 🔗 相关文档

- [支付 API](./payments.md)
- [视频生成 API](./video-generation.md)
- [错误码说明](./error-codes.md)

---

**最后更新**: 2025年1月30日
