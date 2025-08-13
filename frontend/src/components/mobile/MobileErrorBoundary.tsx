import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button, Result, Typography } from 'antd';
import { ReloadOutlined, HomeOutlined } from '@ant-design/icons';
import { useResponsive } from '../../hooks/useResponsive';

const { Paragraph, Text } = Typography;

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

class MobileErrorBoundaryClass extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('移动端错误边界捕获到错误:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });

    // 调用外部错误处理函数
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // 发送错误报告到监控服务
    this.reportError(error, errorInfo);
  }

  private reportError = (error: Error, errorInfo: ErrorInfo) => {
    // 这里可以集成错误监控服务，如 Sentry
    const errorReport = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    console.log('错误报告:', errorReport);
    
    // 示例：发送到监控服务
    // fetch('/api/error-report', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(errorReport)
    // });
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  render() {
    if (this.state.hasError) {
      // 如果提供了自定义fallback，使用它
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // 默认错误UI
      return <MobileErrorUI 
        error={this.state.error}
        onReload={this.handleReload}
        onGoHome={this.handleGoHome}
        onRetry={this.handleRetry}
      />;
    }

    return this.props.children;
  }
}

// 移动端错误UI组件
const MobileErrorUI: React.FC<{
  error?: Error;
  onReload: () => void;
  onGoHome: () => void;
  onRetry: () => void;
}> = ({ error, onReload, onGoHome, onRetry }) => {
  const { isMobile } = useResponsive();

  return (
    <div className="mobile-error-boundary" style={{
      padding: isMobile ? '24px 16px' : '48px 24px',
      textAlign: 'center',
      background: 'rgba(255, 77, 79, 0.1)',
      border: '1px solid #ff4d4f',
      borderRadius: 8,
      margin: isMobile ? '16px' : '24px',
      minHeight: isMobile ? '60vh' : 'auto'
    }}>
      <Result
        status="error"
        title={isMobile ? "出错了" : "页面出现错误"}
        subTitle={isMobile ? 
          "应用遇到了问题，请尝试刷新页面" : 
          "很抱歉，页面遇到了一些问题。请尝试刷新页面或返回首页。"
        }
        extra={[
          <Button 
            key="retry" 
            type="primary" 
            icon={<ReloadOutlined />}
            onClick={onRetry}
            style={{
              backgroundColor: '#FF8C00',
              borderColor: '#FF8C00',
              marginBottom: isMobile ? 8 : 0,
              width: isMobile ? '100%' : 'auto',
              height: isMobile ? 44 : 'auto'
            }}
          >
            重试
          </Button>,
          <Button 
            key="reload" 
            icon={<ReloadOutlined />}
            onClick={onReload}
            style={{
              marginBottom: isMobile ? 8 : 0,
              width: isMobile ? '100%' : 'auto',
              height: isMobile ? 44 : 'auto'
            }}
          >
            刷新页面
          </Button>,
          <Button 
            key="home" 
            icon={<HomeOutlined />}
            onClick={onGoHome}
            style={{
              width: isMobile ? '100%' : 'auto',
              height: isMobile ? 44 : 'auto'
            }}
          >
            返回首页
          </Button>
        ]}
      />
      
      {/* 开发环境显示错误详情 */}
      {process.env.NODE_ENV === 'development' && error && (
        <div style={{ 
          marginTop: 24, 
          textAlign: 'left',
          background: '#f5f5f5',
          padding: 16,
          borderRadius: 4,
          fontSize: isMobile ? 12 : 14
        }}>
          <Text strong>错误详情（仅开发环境显示）:</Text>
          <Paragraph code style={{ 
            marginTop: 8,
            fontSize: isMobile ? 11 : 12,
            wordBreak: 'break-all'
          }}>
            {error.message}
          </Paragraph>
          {error.stack && (
            <Paragraph code style={{ 
              fontSize: isMobile ? 10 : 11,
              wordBreak: 'break-all',
              maxHeight: 200,
              overflow: 'auto'
            }}>
              {error.stack}
            </Paragraph>
          )}
        </div>
      )}
    </div>
  );
};

// 高阶组件包装器
export const withMobileErrorBoundary = <P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, 'children'>
) => {
  return (props: P) => (
    <MobileErrorBoundaryClass {...errorBoundaryProps}>
      <Component {...props} />
    </MobileErrorBoundaryClass>
  );
};

// Hook版本的错误边界
export const useMobileErrorHandler = () => {
  const handleError = React.useCallback((error: Error, errorInfo?: ErrorInfo) => {
    console.error('移动端错误处理:', error, errorInfo);
    
    // 这里可以添加错误上报逻辑
    const errorReport = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    console.log('错误报告:', errorReport);
  }, []);

  return { handleError };
};

export default MobileErrorBoundaryClass;
