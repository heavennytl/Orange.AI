import React, { useState, useEffect } from 'react';
import { Card, Button, Typography, message, Result } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';

const { Title, Text } = Typography;

const VerifyEmailPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setError('缺少验证令牌');
        setLoading(false);
        return;
      }

      try {
        await authService.verifyEmail(token);
        setVerified(true);
        message.success('邮箱验证成功！');
      } catch (error: any) {
        console.error('邮箱验证失败:', error);
        setError(error.response?.data?.detail || '邮箱验证失败，请重试');
        setVerified(false);
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [token]);

  const renderContent = () => {
    if (loading) {
      return (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Title level={3} style={{ color: '#ff8c00', marginBottom: 16 }}>
            验证邮箱中...
          </Title>
          <Text type="secondary">请稍候，正在验证您的邮箱地址</Text>
        </div>
      );
    }

    if (verified === true) {
      return (
        <Result
          icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          title="邮箱验证成功"
          subTitle="恭喜您，邮箱验证已完成！您现在可以正常使用所有功能。"
          extra={[
            <Button
              key="login"
              type="primary"
              size="large"
              onClick={() => navigate('/auth/login')}
              style={{
                backgroundColor: '#ff8c00',
                borderColor: '#ff8c00',
                color: '#ffffff'
              }}
            >
              立即登录
            </Button>,
            <Button
              key="home"
              size="large"
              onClick={() => navigate('/')}
              style={{
                color: '#ff8c00',
                borderColor: '#ff8c00'
              }}
            >
              返回首页
            </Button>
          ]}
        />
      );
    }

    if (verified === false) {
      return (
        <Result
          icon={<CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
          title="邮箱验证失败"
          subTitle={error || '验证链接已过期或无效，请重新注册或联系客服。'}
          extra={[
            <Button
              key="register"
              type="primary"
              size="large"
              onClick={() => navigate('/auth/register')}
              style={{
                backgroundColor: '#ff8c00',
                borderColor: '#ff8c00',
                color: '#ffffff'
              }}
            >
              重新注册
            </Button>,
            <Button
              key="home"
              size="large"
              onClick={() => navigate('/')}
              style={{
                color: '#ff8c00',
                borderColor: '#ff8c00'
              }}
            >
              返回首页
            </Button>
          ]}
        />
      );
    }

    return null;
  };

  return (
    <PageLayout showHeader={false} showFooter={false}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        minHeight: '100vh',
        position: 'relative'
      }}>
        {/* 验证结果卡片 */}
        <Card
          style={{
            width: '100%',
            maxWidth: 600,
            backgroundColor: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
            boxShadow: '0 8px 32px rgba(255, 140, 0, 0.1)'
          }}
          bodyStyle={{ padding: '32px' }}
        >
          {renderContent()}
        </Card>

        {/* 背景装饰 */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 50% 50%, rgba(255, 140, 0, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none'
        }} />
      </div>
    </PageLayout>
  );
};

export default VerifyEmailPage; 