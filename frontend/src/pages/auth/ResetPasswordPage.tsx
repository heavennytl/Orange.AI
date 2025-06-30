import React, { useState } from 'react';
import { Card, Form, Input, Button, message, Typography } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MailOutlined, LockOutlined } from '@ant-design/icons';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';
const { Title, Text } = Typography;

const ResetPasswordPage: React.FC = () => {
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
      message.success('重置密码邮件已发送，请检查您的邮箱');
    } catch (error: any) {
      console.error('发送重置邮件失败:', error);
      message.error(error.response?.data?.detail || '发送重置邮件失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (values: { password: string; confirmPassword: string }) => {
    if (!token) {
      message.error('缺少重置令牌');
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(token, values.password);
      message.success('密码重置成功');
      navigate('/auth/login');
    } catch (error: any) {
      console.error('密码重置失败:', error);
      message.error(error.response?.data?.detail || '密码重置失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const renderRequestForm = () => (
    <Form onFinish={handleRequestReset} layout="vertical" size="large">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={3} style={{ color: '#ff8c00', marginBottom: 8 }}>
          重置密码
        </Title>
        <Text type="secondary">
          输入您的邮箱地址，我们将发送重置密码链接
        </Text>
      </div>

      <Form.Item
        name="email"
        rules={[
          { required: true, message: '请输入邮箱地址' },
          { type: 'email', message: '请输入有效的邮箱地址' }
        ]}
      >
        <Input
          prefix={<MailOutlined />}
          placeholder="邮箱地址"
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
          发送重置邮件
        </Button>
      </Form.Item>

      <div style={{ textAlign: 'center' }}>
        <Button type="link" onClick={() => navigate('/login')}>
          返回登录
        </Button>
      </div>
    </Form>
  );

  const renderResetForm = () => (
    <Form onFinish={handleResetPassword} layout="vertical" size="large">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={3} style={{ color: '#ff8c00', marginBottom: 8 }}>
          设置新密码
        </Title>
        <Text type="secondary">
          请输入您的新密码
        </Text>
      </div>

      <Form.Item
        name="password"
        rules={[
          { required: true, message: '请输入新密码' },
          { min: 8, message: '密码至少8个字符' }
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="新密码"
          style={{ borderRadius: 8 }}
        />
      </Form.Item>

      <Form.Item
        name="confirmPassword"
        dependencies={['password']}
        rules={[
          { required: true, message: '请确认新密码' },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error('两次输入的密码不一致'));
            },
          }),
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="确认新密码"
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
          重置密码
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
          bodyStyle={{ padding: '32px' }}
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
