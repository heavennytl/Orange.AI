/**
 * WebSocket服务
 * 
 * 用于连接后端WebSocket并处理实时消息
 */

import { store } from '../store';
import { updateTask } from '../store/videoSlice';
import { updateCredits } from '../store/subscriptionSlice';
import { VideoTask } from '../types/video';
import { message } from 'antd';
import { authService } from './authService';

interface WebSocketMessage {
  type: 'task_update' | 'credits_update' | 'notification' | 'pong';
  data: any;
}

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10; // 增加重连次数
  private reconnectDelay = 3000;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private isConnected = false;
  private connectionPromise: Promise<void> | null = null;
  private messageQueue: WebSocketMessage[] = [];
  private connectionTimeout: NodeJS.Timeout | null = null;
  private lastPongTime = 0;

  constructor() {
    this.connect = this.connect.bind(this);
    this.disconnect = this.disconnect.bind(this);
    this.handleMessage = this.handleMessage.bind(this);
    this.handleError = this.handleError.bind(this);
    this.handleClose = this.handleClose.bind(this);
    this.reconnect = this.reconnect.bind(this);
  }

  /**
   * 🔥 获取WebSocket认证token - 通过API验证当前认证状态
   */
  private async getWebSocketToken(): Promise<string> {
    try {
      // 🔥 通过API调用验证认证状态并获取用户信息
      const userInfo = await authService.getCurrentUser();
      if (!userInfo || !userInfo.id) {
        throw new Error('User not authenticated');
      }
      
      // 🔥 临时方案：使用用户ID构造一个标识符
      // 注意：这不是真正的JWT token，只是用于WebSocket连接的临时标识
      // 实际的认证仍然依赖httpOnly cookie
      return `user_${userInfo.id}_${Date.now()}`;
    } catch (error) {
      throw new Error('Failed to get authentication for WebSocket');
    }
  }

  /**
   * 连接WebSocket - 🔥 现在通过API验证认证状态
   */
  async connect(): Promise<void> {
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise<void>(async (resolve, reject) => {
      try {
        // 🔥 检查认证状态而不是localStorage
        console.log('🔍 检查WebSocket认证状态...');
        const wsToken = await this.getWebSocketToken();
        
        if (!wsToken) {
          reject(new Error('No authentication available for WebSocket'));
          return;
        }

        // 构建WebSocket URL
        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsHost = window.location.hostname;
        const wsPort = window.location.port ? `:${window.location.port}` : '';
        const wsUrl = `${wsProtocol}//${wsHost}${wsPort}/api/v1/ws?token=${encodeURIComponent(wsToken)}`;

        console.log('🔌 连接WebSocket:', wsUrl);

        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('✅ WebSocket连接成功');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          
          // 处理消息队列
          this.processMessageQueue();
          
          resolve();
        };

        this.ws.onmessage = this.handleMessage;
        this.ws.onerror = this.handleError;
        this.ws.onclose = this.handleClose;

        // 连接超时处理
        setTimeout(() => {
          if (!this.isConnected) {
            reject(new Error('WebSocket connection timeout'));
          }
        }, 10000);

      } catch (error) {
        console.error('❌ WebSocket连接失败:', error);
        reject(error);
      }
    });

    return this.connectionPromise;
  }

  /**
   * 断开WebSocket连接
   */
  disconnect(): void {
    console.log('🔌 断开WebSocket连接');
    
    this.isConnected = false;
    this.connectionPromise = null;
    
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * 处理WebSocket消息
   */
  private handleMessage(event: MessageEvent): void {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      console.log('📨 收到WebSocket消息:', message);

      switch (message.type) {
        case 'task_update':
          this.handleTaskUpdate(message.data);
          break;
        case 'credits_update':
          this.handleCreditsUpdate(message.data);
          break;
        case 'notification':
          this.handleNotification(message.data);
          break;
        case 'pong':
          this.handlePong(message.data);
          break;
        default:
          console.log('⚠️ 未知消息类型:', message.type);
      }
    } catch (error) {
      console.error('❌ 处理WebSocket消息失败:', error);
    }
  }

  /**
   * 处理任务更新
   */
  private handleTaskUpdate(data: VideoTask): void {
    console.log('🔄 任务状态更新:', data);
    
    // 更新Redux状态
    store.dispatch(updateTask(data));
    
    // 显示状态更新通知
    const statusMessages = {
      'Preparing': '任务准备中...',
      'Queueing': '任务已加入队列',
      'Processing': '正在生成视频...',
      'DOWNLOADING': '视频生成完成，正在准备文件...',
      'Success': '视频生成成功！',
      'Fail': '视频生成失败'
    };
    
    const statusMessage = statusMessages[data.status as keyof typeof statusMessages] || `任务状态: ${data.status}`;
    
    if (data.status === 'Success') {
      message.success(statusMessage);
    } else if (data.status === 'Fail') {
      message.error(`${statusMessage}: ${data.error_message || '未知错误'}`);
    } else {
      message.info(statusMessage);
    }
  }

  /**
   * 处理积分更新
   */
  private handleCreditsUpdate(data: { remaining: number; total: number }): void {
    console.log('💰 积分更新:', data);
    
    // 更新Redux状态
    store.dispatch(updateCredits(data));
    
    // 显示积分更新通知
    message.info(`积分余额: ${data.remaining}`);
  }

  /**
   * 处理通知消息
   */
  private handleNotification(data: { message: string; type: 'info' | 'success' | 'warning' | 'error' }): void {
    console.log('📢 收到通知:', data);

    // 显示通知
    message[data.type](data.message);
  }

  /**
   * 处理pong响应
   */
  private handlePong(data: any): void {
    this.lastPongTime = Date.now();
    console.log('🏓 收到pong响应:', data);

    // 🔥 收到pong响应时，清除当前的超时定时器
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }

    // 重置重连计数
    this.reconnectAttempts = 0;
  }

  /**
   * 处理WebSocket错误
   */
  private handleError(error: Event): void {
    console.error('❌ WebSocket错误:', error);
    this.isConnected = false;
  }

  /**
   * 处理WebSocket关闭
   */
  private handleClose(event: CloseEvent): void {
    console.log('🔌 WebSocket连接关闭:', event.code, event.reason);
    this.isConnected = false;
    this.connectionPromise = null;
    
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    
    // 🔥 根据关闭原因决定是否重连
    if (event.code === 4001) {
      // 认证失败，不重连
      console.log('🔒 WebSocket认证失败，停止重连');
      message.warning('实时连接认证失败，请刷新页面重新登录');
      return;
    }
    
    // 自动重连
    if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnect();
    }
  }

  /**
   * 重连WebSocket - 🔥 重连前重新验证认证状态
   */
  private reconnect(): void {
    this.reconnectAttempts++;
    console.log(`🔄 尝试重连WebSocket (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(async () => {
      try {
        // 🔥 重连前检查认证状态
        const isAuthenticated = await authService.isAuthenticated();
        if (!isAuthenticated) {
          console.log('🔒 用户未认证，停止WebSocket重连');
          return;
        }
        
        await this.connect();
      } catch (error) {
        console.error('❌ WebSocket重连失败:', error);
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.log('❌ WebSocket重连次数已达上限，停止重连');
          message.error('实时连接已断开，请刷新页面重试');
        }
      }
    }, this.reconnectDelay);
  }

  /**
   * 开始心跳检测
   */
  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
    }

    this.lastPongTime = Date.now();

    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.isConnected) {
        // 检查是否超时
        const now = Date.now();
        if (this.lastPongTime > 0 && now - this.lastPongTime > 90000) {
          console.warn('⚠️ WebSocket连接超时，主动断开重连');
          this.disconnect();
          this.reconnect();
          return;
        }

        // 🔥 发送心跳前，先清除之前的超时定时器
        if (this.connectionTimeout) {
          clearTimeout(this.connectionTimeout);
          this.connectionTimeout = null;
        }

        // 发送心跳
        this.ws.send(JSON.stringify({ type: 'ping' }));

        // 设置超时检测
        this.connectionTimeout = setTimeout(() => {
          if (this.isConnected) {
            console.warn('⚠️ 心跳响应超时，重新连接');
            this.disconnect();
            this.reconnect();
          }
        }, 90000); // 🔥 调整为90秒超时，与上面的检查保持一致
      }
    }, 30000); // 30秒心跳
  }

  /**
   * 处理消息队列
   */
  private processMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      if (message) {
        this.sendMessage(message);
      }
    }
  }

  /**
   * 发送消息
   */
  private sendMessage(message: WebSocketMessage): void {
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify(message));
    } else {
      // 如果未连接，加入队列
      this.messageQueue.push(message);
    }
  }

  /**
   * 获取连接状态
   */
  isWebSocketConnected(): boolean {
    return this.isConnected;
  }

  /**
   * 获取连接状态详情
   */
  getConnectionStatus(): { connected: boolean; reconnectAttempts: number } {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts
    };
  }
}

// 创建全局WebSocket服务实例
export const websocketService = new WebSocketService();

// 导出类型
export type { WebSocketMessage }; 