# WebSocket实时通知功能使用说明

## 📋 功能概述

本项目已集成WebSocket实时通知功能，用于在视频生成过程中向用户推送实时状态更新，提升用户体验。

## 🚀 已实现功能

### 1. WebSocket客户端服务 (`src/services/websocketService.ts`)
- ✅ 自动连接和重连机制
- ✅ 心跳检测保持连接活跃
- ✅ 消息队列处理离线消息
- ✅ 状态管理和错误处理
- ✅ 多种消息类型处理：
  - `task_update` - 任务状态更新
  - `credits_update` - 积分余额更新
  - `notification` - 通知消息

### 2. React Hook (`src/hooks/useWebSocket.ts`)
- ✅ `useWebSocket` - 基础WebSocket Hook
- ✅ `useWorkspaceWebSocket` - 工作台专用Hook
- ✅ 自动管理连接生命周期
- ✅ 页面可见性检测
- ✅ 认证状态监听

### 3. 智能轮询策略优化
- ✅ WebSocket连接时：低频轮询（60秒）
- ✅ WebSocket断开时：
  - 有进行中任务：高频轮询（10秒）
  - 无进行中任务：中频轮询（30秒）

### 4. 用户界面增强
- ✅ 简洁的任务状态指示器
  - 有任务进行中时：显示"X个任务生成中"
  - 无任务进行中时：不显示状态信息（简洁设计）
- ✅ 任务状态实时更新
- ✅ 积分余额实时显示
- ✅ 自动重连机制（后台运行，对用户透明）

## 📦 技术实现

### WebSocket连接流程
```
1. 用户登录 → 获取JWT Token
2. 工作台页面加载 → 自动连接WebSocket
3. 连接成功 → 开始接收实时消息
4. 任务提交 → 后端推送状态更新
5. 前端接收 → 更新Redux状态 → 刷新UI
```

### 消息格式
```typescript
interface WebSocketMessage {
  type: 'task_update' | 'credits_update' | 'notification';
  data: any;
  timestamp: string;
}
```

### 连接状态
- `connecting` - 连接中
- `connected` - 已连接
- `disconnected` - 已断开
- `error` - 连接错误

## 🔧 使用方法

### 在React组件中使用

```typescript
import { useWorkspaceWebSocket } from '../hooks/useWebSocket';

const MyComponent = () => {
  const { isConnected, connectionStatus } = useWorkspaceWebSocket();
  
  return (
    <div>
      <Badge 
        status={isConnected ? 'success' : 'error'}
        text={connectionStatus}
      />
    </div>
  );
};
```

### 监听特定消息类型

WebSocket服务会自动处理消息并更新Redux状态，无需手动监听。

## 🔍 调试信息

### 浏览器控制台日志
```
🔌 连接WebSocket: ws://localhost:3000/api/v1/ws?token=...
✅ WebSocket连接成功
📨 收到WebSocket消息: {...}
🔄 任务状态更新: {...}
```

### 连接状态检查
```typescript
import { websocketService } from '../services/websocketService';

// 检查连接状态
const status = websocketService.getConnectionStatus();
console.log('连接状态:', status);
```

## 🚨 故障排除

### 常见问题

1. **连接失败**
   - 检查JWT Token是否有效
   - 确认后端WebSocket服务正常运行
   - 检查网络连接

2. **消息不更新**
   - 查看浏览器控制台是否有错误
   - 确认Redux状态是否正确更新
   - 检查WebSocket连接状态

3. **频繁重连**
   - 可能是网络不稳定
   - 检查后端服务是否正常
   - 查看浏览器控制台重连日志

### 手动重连
```typescript
import { websocketService } from '../services/websocketService';

// 手动重连
websocketService.disconnect();
await websocketService.connect();
```

## 📈 性能优化

### 智能轮询策略
- **WebSocket正常**：降低HTTP轮询频率，减少服务器负载
- **WebSocket断开**：增加轮询频率，确保数据及时更新
- **无进行中任务**：降低轮询频率，节省资源

### 连接管理
- **自动重连**：最多尝试5次，避免无限重连
- **心跳检测**：30秒发送一次ping，保持连接活跃
- **页面可见性**：页面隐藏时暂停不必要的操作

## 🔄 升级说明

### 从轮询到WebSocket
- 原有的30秒固定轮询已替换为智能轮询
- WebSocket连接成功后，轮询频率自动降低
- 用户体验显著提升，状态更新更及时

### 向后兼容
- 保留HTTP轮询作为备用方案
- WebSocket失败时自动回退到轮询
- 不影响现有功能正常使用

### 极简设计理念
- **只显示用户真正关心的信息**：进行中的任务数量
- **隐藏技术细节**：WebSocket连接状态、重连过程对用户透明
- **无干扰体验**：没有任务时界面保持简洁，不显示冗余状态

## 📝 配置说明

### 环境变量
```
REACT_APP_WS_URL=ws://localhost:3000/api/v1/ws  # WebSocket服务地址
```

### 默认配置
```typescript
const config = {
  maxReconnectAttempts: 5,    // 最大重连次数
  reconnectDelay: 3000,       // 重连延迟 (ms)
  heartbeatInterval: 30000,   // 心跳间隔 (ms)
  connectionTimeout: 10000,   // 连接超时 (ms)
};
```

## 🎯 未来优化

- [ ] 支持房间/频道订阅
- [ ] 消息持久化和离线消息
- [ ] 更细粒度的任务进度显示
- [ ] 多设备同步支持
- [ ] 性能监控和统计

---

**注意**: 确保后端WebSocket服务正常运行，前端才能正常连接和接收实时更新。 