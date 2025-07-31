import React, { useState } from 'react';
import { Card, Form, Input, Button, message, Typography } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MailOutlined, LockOutlined } from '@ant-design/icons';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';
const { Title, Text } = Typography;

const ResetPasswordPage: React.FC = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  // 如果URL中有token，直接显示重置密码表单
  React.useEffect(() => {
    if (token) {
      setStep('reset');
    }
  }, [token]);

  const handleRequestReset = async (values: { email: string }) => {
    setLoading(true);
    try {
      await authService.forgotPassword(values.email);
      message.success('Password reset email sent, please check your mailbox');
    } catch (error: any) {
      console.error('发送重置邮件失败:', error);
      message.error(error.response?.data?.detail || t('errors.resetEmailFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (values: { password: string; confirmPassword: string }) => {
    if (!token) {
      message.error(t('errors.missingResetToken'));
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(token, values.password);
      message.success(t('auth.passwordResetSuccess'));
      navigate('/auth/login');
    } catch (error: any) {
      console.error('密码重置失败:', error);
      message.error(error.response?.data?.detail || t('errors.resetPasswordFailed'));
    } finally {
      setLoading(false);
    }
  };

  const renderRequestForm = () => (
    <Form onFinish={handleRequestReset} layout="vertical" size="large">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={3} style={{ color: '#ff8c00', marginBottom: 8 }}>
          {t('auth.resetPasswordTitle')}
        </Title>
        <Text type="secondary">
          {t('auth.resetPasswordSubtitle')}
        </Text>
      </div>

      <Form.Item
        name="email"
        rules={[
          { required: true, message: t('errors.required') },
          { type: 'email', message: t('errors.invalidEmail') }
        ]}
      >
        <Input
          prefix={<MailOutlined />}
          placeholder={t('auth.email')}
          style={{ borderRadius: 8 }}
        />
      </Form.Item>

      <Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          block
          style={{
            height: 48,
            borderRadius: 8,
            fontSize: 16,
            backgroundColor: '#ff8c00',
            borderColor: '#ff8c00'
          }}
        >
          {t('auth.sendResetLink')}
        </Button>
      </Form.Item>

      <div style={{ textAlign: 'center' }}>
        <Button type="link" onClick={() => navigate('/auth/login')}>
          {t('auth.backToLogin')}
        </Button>
      </div>
    </Form>
  );

  const renderResetForm = () => (
    <Form onFinish={handleResetPassword} layout="vertical" size="large">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={3} style={{ color: '#ff8c00', marginBottom: 8 }}>
          {t('auth.resetPassword')}
        </Title>
        <Text type="secondary">
          Please enter your new password
        </Text>
      </div>

      <Form.Item
        name="password"
        rules={[
          { required: true, message: t('errors.required') },
          { min: 8, message: t('errors.passwordTooShort') }
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder={t('auth.password')}
          style={{ borderRadius: 8 }}
        />
      </Form.Item>

      <Form.Item
        name="confirmPassword"
        dependencies={['password']}
        rules={[
          { required: true, message: t('errors.required') },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error(t('errors.passwordMismatch')));
            },
          }),
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder={t('auth.confirmPassword')}
          style={{ borderRadius: 8 }}
        />
      </Form.Item>

      <Form.Item>
        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          block
          style={{
            height: 48,
            borderRadius: 8,
            fontSize: 16,
            backgroundColor: '#ff8c00',
            borderColor: '#ff8c00'
          }}
        >
          {t('auth.resetPassword')}
        </Button>
      </Form.Item>
    </Form>
  );

  return (
    <PageLayout showHeader={false} showFooter={false}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        minHeight: '100vh',
        position: 'relative'
      }}>
        {/* 重置密码卡片 */}
        <Card
          style={{
            width: '100%',
            maxWidth: 480,
            backgroundColor: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
            boxShadow: '0 8px 32px rgba(255, 140, 0, 0.1)'
          }}
          styles={{ body: { padding: '32px' } }}
        >
          {step === 'request' ? renderRequestForm() : renderResetForm()}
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

export default ResetPasswordPage;
