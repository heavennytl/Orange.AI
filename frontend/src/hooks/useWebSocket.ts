/**
 * WebSocket Hook
 * 
 * 用于在React组件中方便地使用WebSocket服务
 */

import { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { websocketService } from '../services/websocketService';

interface UseWebSocketReturn {
  isConnected: boolean;
  reconnectAttempts: number;
  connect: () => Promise<void>;
  disconnect: () => void;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
}

export const useWebSocket = (autoConnect: boolean = true): UseWebSocketReturn => {
  const [isConnected, setIsConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  
  // 从Redux获取认证状态
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  // 连接WebSocket
  const connect = useCallback(async () => {
    if (!isAuthenticated) {
      console.log('🔌 用户未认证，跳过WebSocket连接');
      return;
    }

    try {
      setConnectionStatus('connecting');
      await websocketService.connect();
      setIsConnected(true);
      setConnectionStatus('connected');
      console.log('✅ WebSocket连接成功');
    } catch (error) {
      console.error('❌ WebSocket连接失败:', error);
      setIsConnected(false);
      setConnectionStatus('error');
    }
  }, [isAuthenticated]);

  // 断开WebSocket
  const disconnect = useCallback(() => {
    websocketService.disconnect();
    setIsConnected(false);
    setConnectionStatus('disconnected');
    console.log('🔌 WebSocket已断开');
  }, []);

  // 更新连接状态
  const updateConnectionStatus = useCallback(() => {
    const status = websocketService.getConnectionStatus();
    setIsConnected(status.connected);
    setReconnectAttempts(status.reconnectAttempts);
    
    if (status.connected) {
      setConnectionStatus('connected');
    } else if (status.reconnectAttempts > 0) {
      setConnectionStatus('connecting');
    } else {
      setConnectionStatus('disconnected');
    }
  }, []);

  // 监听认证状态变化
  useEffect(() => {
    if (isAuthenticated && autoConnect) {
      connect();
    } else if (!isAuthenticated) {
      disconnect();
    }
  }, [isAuthenticated, autoConnect, connect, disconnect]);

  // 定期更新连接状态
  useEffect(() => {
    const interval = setInterval(() => {
      updateConnectionStatus();
    }, 1000);

    return () => clearInterval(interval);
  }, [updateConnectionStatus]);

  // 页面隐藏/显示时的处理
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 页面隐藏时不断开连接，但停止心跳
        console.log('📱 页面隐藏，WebSocket保持连接');
      } else {
        // 页面显示时重新检查连接状态
        console.log('📱 页面显示，检查WebSocket连接状态');
        updateConnectionStatus();
        
        // 如果连接已断开且用户已认证，尝试重新连接
        if (!websocketService.isWebSocketConnected() && isAuthenticated && autoConnect) {
          console.log('🔄 尝试重新连接WebSocket');
          connect();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isAuthenticated, autoConnect, connect, updateConnectionStatus]);

  // 页面卸载时断开连接
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    reconnectAttempts,
    connect,
    disconnect,
    connectionStatus
  };
};

// 专门用于工作台页面的Hook
export const useWorkspaceWebSocket = () => {
  const webSocket = useWebSocket(true);
  
  return {
    ...webSocket,
    // 可以添加工作台特有的WebSocket功能
  };
}; 