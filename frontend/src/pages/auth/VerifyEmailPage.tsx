import React, { useState, useEffect } from 'react';
import { Card, Button, Typography, message, Result } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircleOutlined, CloseCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';

const { Title, Text } = Typography;

const VerifyEmailPage: React.FC = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email') || '';

  const handleResendEmail = async () => {
    if (!email) {
      message.error(t('auth.emailVerification.pending.emailMissing'));
      navigate('/auth/register');
      return;
    }

    setResending(true);
    try {
      await authService.resendVerificationEmail(email);
      message.success(t('auth.emailVerification.pending.resendSuccess'));
    } catch (error: any) {
      console.error('重新发送验证邮件失败:', error);
      message.error(error.response?.data?.detail || t('auth.emailVerification.pending.resendError'));
    } finally {
      setResending(false);
    }
  };

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setError(t('auth.emailVerification.verify.tokenMissing'));
        setLoading(false);
        return;
      }

      try {
        await authService.verifyEmail(token);
        setVerified(true);
        message.success(t('auth.emailVerification.verify.success'));
      } catch (error: any) {
        console.error('邮箱验证失败:', error);
        setError(error.response?.data?.detail || t('auth.emailVerification.verify.failed'));
        setVerified(false);
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [token, t]);

  const renderContent = () => {
    if (loading) {
      return (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Title level={3} style={{ color: '#ff8c00', marginBottom: 16 }}>
            {t('auth.emailVerification.verify.verifying')}
          </Title>
          <Text type="secondary">{t('auth.emailVerification.verify.verifyingDesc')}</Text>
        </div>
      );
    }

    if (verified === true) {
      return (
        <Result
          icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          title={t('auth.emailVerification.verify.success')}
          subTitle={t('auth.emailVerification.verify.successDesc')}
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
              {t('auth.emailVerification.verify.loginNow')}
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
              {t('auth.emailVerification.verify.backToHome')}
            </Button>
          ]}
        />
      );
    }

    if (verified === false) {
      const extraButtons = [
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
          {t('auth.emailVerification.verify.registerAgain')}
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
          {t('auth.emailVerification.verify.backToHome')}
        </Button>
      ];

      // 如果有邮箱地址，添加重新发送按钮
      if (email) {
        extraButtons.unshift(
          <Button
            key="resend"
            icon={<ReloadOutlined />}
            loading={resending}
            onClick={handleResendEmail}
            style={{
              backgroundColor: 'transparent',
              borderColor: '#ff8c00',
              color: '#ff8c00'
            }}
          >
            {t('auth.emailVerification.verify.resendButton')}
          </Button>
        );
      }

      return (
        <Result
          icon={<CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
          title={t('auth.emailVerification.verify.failed')}
          subTitle={error || t('auth.emailVerification.verify.failedDesc')}
          extra={extraButtons}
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
          styles={{ body: { padding: '32px' } }}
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