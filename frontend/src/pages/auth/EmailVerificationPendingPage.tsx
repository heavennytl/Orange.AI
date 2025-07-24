import React, { useState } from 'react';
import { Card, Button, Typography, Space, message, Result } from 'antd';
import { MailOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';

const { Title, Text } = Typography;

const EmailVerificationPendingPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [resending, setResending] = useState(false);
  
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

  const handleGoToLogin = () => {
    navigate('/auth/login');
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
        {/* 验证提醒卡片 */}
        <Card
          style={{
            width: '100%',
            maxWidth: 520,
            backgroundColor: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
            boxShadow: '0 8px 32px rgba(255, 140, 0, 0.1)'
          }}
          styles={{ body: { padding: '40px' } }}
        >
          <Result
            icon={<MailOutlined style={{ color: '#ff8c00', fontSize: 64 }} />}
            title={
              <Title level={3} style={{ color: '#ffffff', marginBottom: 16 }}>
                {t('auth.emailVerification.pending.title')}
              </Title>
            }
            subTitle={
              <div style={{ textAlign: 'center' }}>
                <div style={{ color: '#ffffff', fontSize: 16, marginBottom: 24, lineHeight: '1.5' }}>
                  {t('auth.emailVerification.pending.subtitle')} <span style={{ color: '#ff8c00', fontWeight: 'bold' }}>{email}</span>
                </div>
                <div style={{ color: '#ffffff', fontSize: 14, marginBottom: 0, lineHeight: '1.5' }}>
                  {t('auth.emailVerification.pending.description')}
                </div>
              </div>
            }
            extra={
              <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <div style={{ textAlign: 'center' }}>
                  <Space direction="vertical" size="middle">
                    <Button
                      type="primary"
                      icon={<ReloadOutlined />}
                      loading={resending}
                      onClick={handleResendEmail}
                      style={{
                        backgroundColor: '#ff8c00',
                        borderColor: '#ff8c00',
                        height: 40,
                        fontSize: 14,
                        borderRadius: 8
                      }}
                    >
                      {t('auth.emailVerification.pending.resendButton')}
                    </Button>

                    <Text style={{ color: '#666666', fontSize: 12 }}>
                      {t('auth.emailVerification.pending.resendHint')}
                    </Text>
                  </Space>
                </div>

                <div style={{
                  borderTop: '1px solid #333',
                  paddingTop: 24,
                  textAlign: 'center'
                }}>
                  <Button
                    type="default"
                    onClick={handleGoToLogin}
                    style={{
                      backgroundColor: 'transparent',
                      borderColor: '#666',
                      color: '#cccccc',
                      height: 36,
                      borderRadius: 6
                    }}
                  >
                    {t('auth.emailVerification.pending.backToLogin')}
                  </Button>
                </div>
              </Space>
            }
          />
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

export default EmailVerificationPendingPage;
