# WebSocket API 文档

## 📋 概述

WebSocket API 提供实时双向通信功能，主要用于视频生成任务的实时状态更新、进度通知等场景。支持安全的认证机制和自动重连功能。

## 🔌 连接信息

- **WebSocket URL**: `wss://orangeai.me/api/v1/ws`
- **协议**: WSS (WebSocket Secure)
- **认证**: 支持 Cookie 和 Token 两种方式

## 🔐 认证方式

### 1. HttpOnly Cookie 认证 (推荐)

**使用场景**: 网页应用

**认证流程**:
1. 用户通过 `/api/v1/auth/login` 登录
2. 服务器设置 HttpOnly Cookie
3. WebSocket 连接时自动携带 Cookie

**连接示例**:
```javascript
// 浏览器中直接连接，会自动携带 Cookie
const ws = new WebSocket('wss://orangeai.me/api/v1/ws');
```

### 2. Token 认证

**使用场景**: 移动应用、第三方集成

**认证流程**:
1. 获取访问令牌
2. 在 WebSocket URL 中添加 token 参数

**连接示例**:
```javascript
const token = 'your_access_token';
const ws = new WebSocket(`wss://orangeai.me/api/v1/ws?token=${token}`);
```

### 3. 临时标识符认证

**使用场景**: 前端临时标识配合 Cookie

**连接示例**:
```javascript
const tempId = 'user_123_temp_456';
const ws = new WebSocket(`wss://orangeai.me/api/v1/ws?token=${tempId}`);
```

## 🚀 连接管理

### 1. 建立连接

**连接事件**:
```javascript
const ws = new WebSocket('wss://orangeai.me/api/v1/ws');

ws.onopen = function(event) {
    console.log('WebSocket 连接已建立');
    
    // 发送心跳包
    ws.send(JSON.stringify({
        type: 'ping',
        timestamp: new Date().toISOString()
    }));
};
```

### 2. 连接状态

| 状态 | 说明 | 处理方式 |
|------|------|----------|
| CONNECTING | 连接中 | 等待连接完成 |
| OPEN | 已连接 | 可以发送和接收消息 |
| CLOSING | 关闭中 | 等待关闭完成 |
| CLOSED | 已关闭 | 需要重新连接 |

### 3. 错误处理

**错误事件**:
```javascript
ws.onerror = function(error) {
    console.error('WebSocket 错误:', error);
};

ws.onclose = function(event) {
    console.log('WebSocket 连接关闭:', event.code, event.reason);
    
    // 根据关闭代码处理
    switch(event.code) {
        case 4001:
            console.error('认证失败，请重新登录');
            break;
        case 4000:
            console.error('连接错误，尝试重连');
            setTimeout(reconnect, 5000);
            break;
        default:
            console.log('正常关闭');
    }
};
```

## 📨 消息格式

### 1. 消息结构

所有 WebSocket 消息都使用 JSON 格式：

```json
{
  "type": "message_type",
  "data": {
    // 消息数据
  },
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

### 2. 客户端发送消息

#### 心跳包 (Ping)
```json
{
  "type": "ping",
  "timestamp": "2025-01-30T10:30:00Z"
}
```

#### 订阅任务更新
```json
{
  "type": "subscribe",
  "data": {
    "task_id": 123
  }
}
```

#### 取消订阅
```json
{
  "type": "unsubscribe",
  "data": {
    "task_id": 123
  }
}
```

### 3. 服务器发送消息

#### 心跳响应 (Pong)
```json
{
  "type": "pong",
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

#### 任务状态更新
```json
{
  "type": "task_update",
  "data": {
    "task_id": 123,
    "status": "Processing",
    "progress": 45,
    "estimated_time": 120,
    "message": "正在生成视频..."
  },
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

#### 任务完成通知
```json
{
  "type": "task_completed",
  "data": {
    "task_id": 123,
    "status": "Success",
    "video_url": "https://orangeai.me/videos/task_123.mp4",
    "thumbnail_url": "https://orangeai.me/videos/task_123_thumb.jpg",
    "duration": 6,
    "file_size": 2048000
  },
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

#### 任务失败通知
```json
{
  "type": "task_failed",
  "data": {
    "task_id": 123,
    "status": "Fail",
    "error_code": 1026,
    "error_message": "视频内容包含敏感信息",
    "credits_refunded": 10
  },
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

#### 系统通知
```json
{
  "type": "system_notification",
  "data": {
    "title": "系统维护通知",
    "message": "系统将在今晚22:00-24:00进行维护",
    "level": "info",
    "action_url": "https://orangeai.me/maintenance"
  },
  "timestamp": "2025-01-30T10:30:00Z"
}
```

## 🔄 实时功能

### 1. 视频生成进度

**功能**: 实时显示视频生成进度

**消息类型**: `task_update`

**进度阶段**:
- `Preparing` (0%): 任务准备中
- `Queueing` (10%): 排队等待
- `Processing` (20-90%): 生成中
- `Success` (100%): 生成完成

### 2. 队列位置更新

**功能**: 实时更新用户在队列中的位置

**消息示例**:
```json
{
  "type": "queue_update",
  "data": {
    "queue_position": 3,
    "estimated_wait_time": 180,
    "ahead_tasks": 2
  },
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

### 3. 积分余额更新

**功能**: 实时更新用户积分余额

**消息示例**:
```json
{
  "type": "credits_update",
  "data": {
    "remaining_credits": 650,
    "credits_consumed": 10,
    "transaction_type": "consume",
    "description": "视频生成任务消耗"
  },
  "timestamp": "2025-01-30T10:30:00Z",
  "user_id": 123
}
```

## 🔧 客户端实现示例

### 1. 基础连接管理

```javascript
class OrangeAIWebSocket {
    constructor() {
        this.ws = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectInterval = 5000;
        this.heartbeatInterval = 30000;
        this.heartbeatTimer = null;
    }

    connect() {
        try {
            this.ws = new WebSocket('wss://orangeai.me/api/v1/ws');
            this.setupEventHandlers();
        } catch (error) {
            console.error('WebSocket 连接失败:', error);
            this.scheduleReconnect();
        }
    }

    setupEventHandlers() {
        this.ws.onopen = (event) => {
            console.log('WebSocket 连接成功');
            this.reconnectAttempts = 0;
            this.startHeartbeat();
        };

        this.ws.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                this.handleMessage(message);
            } catch (error) {
                console.error('消息解析失败:', error);
            }
        };

        this.ws.onclose = (event) => {
            console.log('WebSocket 连接关闭:', event.code);
            this.stopHeartbeat();
            
            if (event.code !== 1000) { // 非正常关闭
                this.scheduleReconnect();
            }
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket 错误:', error);
        };
    }

    handleMessage(message) {
        switch (message.type) {
            case 'pong':
                console.log('收到心跳响应');
                break;
            case 'task_update':
                this.onTaskUpdate(message.data);
                break;
            case 'task_completed':
                this.onTaskCompleted(message.data);
                break;
            case 'task_failed':
                this.onTaskFailed(message.data);
                break;
            default:
                console.log('未知消息类型:', message.type);
        }
    }

    startHeartbeat() {
        this.heartbeatTimer = setInterval(() => {
            if (this.ws.readyState === WebSocket.OPEN) {
                this.send({
                    type: 'ping',
                    timestamp: new Date().toISOString()
                });
            }
        }, this.heartbeatInterval);
    }

    stopHeartbeat() {
        if (this.heartbeatTimer) {
            clearInterval(this.heartbeatTimer);
            this.heartbeatTimer = null;
        }
    }

    send(message) {
        if (this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }

    scheduleReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`尝试重连 (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
            
            setTimeout(() => {
                this.connect();
            }, this.reconnectInterval * this.reconnectAttempts);
        } else {
            console.error('重连次数已达上限，停止重连');
        }
    }

    // 业务处理方法
    onTaskUpdate(data) {
        console.log('任务更新:', data);
        // 更新UI进度条
    }

    onTaskCompleted(data) {
        console.log('任务完成:', data);
        // 显示完成通知，更新任务列表
    }

    onTaskFailed(data) {
        console.log('任务失败:', data);
        // 显示错误信息
    }

    disconnect() {
        this.stopHeartbeat();
        if (this.ws) {
            this.ws.close(1000, '用户主动断开');
        }
    }
}

// 使用示例
const wsClient = new OrangeAIWebSocket();
wsClient.connect();
```

### 2. React Hook 示例

```javascript
import { useEffect, useRef, useState } from 'react';

export function useWebSocket() {
    const [isConnected, setIsConnected] = useState(false);
    const [lastMessage, setLastMessage] = useState(null);
    const ws = useRef(null);

    useEffect(() => {
        ws.current = new WebSocket('wss://orangeai.me/api/v1/ws');

        ws.current.onopen = () => {
            setIsConnected(true);
        };

        ws.current.onmessage = (event) => {
            const message = JSON.parse(event.data);
            setLastMessage(message);
        };

        ws.current.onclose = () => {
            setIsConnected(false);
        };

        return () => {
            ws.current?.close();
        };
    }, []);

    const sendMessage = (message) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify(message));
        }
    };

    return { isConnected, lastMessage, sendMessage };
}
```

## 📊 连接统计

### 获取连接统计

**端点**: `GET /api/v1/ws/stats`

**描述**: 获取 WebSocket 连接统计信息

**认证**: 不需要

**成功响应** (200):
```json
{
  "success": true,
  "data": {
    "total_connections": 150,
    "user_connections": 145
  },
  "error": null
}
```

## 🚦 限制说明

### 1. 连接限制
- **每用户最大连接数**: 5个
- **消息频率**: 每秒最多10条
- **连接超时**: 5分钟无活动自动断开

### 2. 消息限制
- **消息大小**: 最大 64KB
- **心跳间隔**: 建议 30 秒
- **重连间隔**: 建议指数退避

## 🔗 相关文档

- [认证 API](./authentication.md)
- [视频生成 API](./video-generation.md)
- [错误码说明](./error-codes.md)

---

**最后更新**: 2025年1月30日
