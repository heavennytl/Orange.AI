import React, { useState, useEffect } from 'react';
import { Alert, Typography } from 'antd';
import { WifiOutlined, DisconnectOutlined } from '@ant-design/icons';
import { useResponsive } from '../../hooks/useResponsive';
import { useMobileOptimization } from '../../hooks/useMobileOptimization';

const { Text } = Typography;

interface MobileNetworkIndicatorProps {
  showConnectionType?: boolean;
  autoHide?: boolean;
  autoHideDelay?: number;
}

export const MobileNetworkIndicator: React.FC<MobileNetworkIndicatorProps> = ({
  showConnectionType = true,
  autoHide = true,
  autoHideDelay = 3000
}) => {
  const { isMobile } = useResponsive();
  const { network } = useMobileOptimization();
  const [visible, setVisible] = useState(false);
  const [lastOnlineState, setLastOnlineState] = useState(network.online);

  useEffect(() => {
    // 当网络状态发生变化时显示指示器
    if (network.online !== lastOnlineState) {
      setVisible(true);
      setLastOnlineState(network.online);

      // 自动隐藏
      if (autoHide && network.online) {
        const timer = setTimeout(() => {
          setVisible(false);
        }, autoHideDelay);

        return () => clearTimeout(timer);
      }
    }
  }, [network.online, lastOnlineState, autoHide, autoHideDelay]);

  // 如果不是移动端或网络正常且不显示，则不渲染
  if (!isMobile || (!visible && network.online)) {
    return null;
  }

  const getNetworkMessage = () => {
    if (!network.online) {
      return '网络连接已断开';
    }

    if (showConnectionType && network.effectiveType) {
      const connectionTypes: { [key: string]: string } = {
        'slow-2g': '网络连接较慢 (2G)',
        '2g': '网络连接较慢 (2G)',
        '3g': '网络连接一般 (3G)',
        '4g': '网络连接良好 (4G)'
      };

      return connectionTypes[network.effectiveType] || '网络已连接';
    }

    return '网络已连接';
  };

  const getAlertType = () => {
    if (!network.online) {
      return 'error';
    }

    if (network.effectiveType === 'slow-2g' || network.effectiveType === '2g') {
      return 'warning';
    }

    return 'success';
  };

  const getIcon = () => {
    if (!network.online) {
      return <DisconnectOutlined />;
    }

    return <WifiOutlined />;
  };

  return (
    <div 
      className={`mobile-offline-indicator ${visible ? 'visible' : ''}`}
      style={{
        position: 'fixed',
        top: 56, // Header高度
        left: 0,
        right: 0,
        zIndex: 1002,
        transform: visible ? 'translateY(0)' : 'translateY(-100%)',
        transition: 'transform 0.3s ease'
      }}
    >
      <Alert
        message={
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            gap: 8
          }}>
            {getIcon()}
            <Text style={{ 
              color: 'inherit',
              fontSize: 14,
              fontWeight: 500
            }}>
              {getNetworkMessage()}
            </Text>
          </div>
        }
        type={getAlertType()}
        showIcon={false}
        closable={network.online}
        onClose={() => setVisible(false)}
        style={{
          margin: 0,
          borderRadius: 0,
          textAlign: 'center',
          border: 'none',
          borderBottom: '1px solid rgba(0, 0, 0, 0.1)'
        }}
      />
    </div>
  );
};

// 网络状态Hook
export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [connectionType, setConnectionType] = useState<string>('');

  useEffect(() => {
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine);
    };

    const updateConnectionType = () => {
      const connection = (navigator as any).connection || 
                        (navigator as any).mozConnection || 
                        (navigator as any).webkitConnection;
      
      if (connection) {
        setConnectionType(connection.effectiveType || '');
      }
    };

    // 初始化
    updateConnectionType();

    // 监听事件
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    const connection = (navigator as any).connection;
    if (connection) {
      connection.addEventListener('change', updateConnectionType);
    }

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      if (connection) {
        connection.removeEventListener('change', updateConnectionType);
      }
    };
  }, []);

  return {
    isOnline,
    connectionType,
    isSlowConnection: connectionType === 'slow-2g' || connectionType === '2g'
  };
};

// 网络状态提供者组件
export const NetworkStatusProvider: React.FC<{ children: React.ReactNode }> = ({ 
  children 
}) => {
  return (
    <>
      {children}
      <MobileNetworkIndicator />
    </>
  );
};

export default MobileNetworkIndicator;
