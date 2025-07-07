import React from 'react';
import { Form, Input, Button, Checkbox, Typography, message } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const { Title, Text } = Typography;

interface LoginFormProps {
  onSubmit: (values: { email: string; password: string; remember: boolean }) => Promise<void>;
  loading?: boolean;
}

const LoginForm: React.FC<LoginFormProps> = ({ onSubmit, loading = false }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();

  const handleSubmit = async (values: any) => {
    try {
      await onSubmit({
        email: values.email,
        password: values.password,
        remember: values.remember || false
      });
      message.success(t('auth.loginSuccess'));
    } catch (error: any) {
      // 检查是否是邮箱未验证错误
      const errorMessage = error.response?.data?.detail || error.message || t('errors.loginFailed');
      
      if (errorMessage.includes('Email not verified') || errorMessage.includes('邮箱未验证')) {
        message.error('邮箱未验证。请检查您的邮箱并点击验证链接。', 8);
      } else {
        message.error(errorMessage);
      }
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '0 auto', padding: '24px' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={2} style={{ color: '#FF8C00', marginBottom: 8 }}>
          {t('auth.loginTitle')}
        </Title>
        <Text type="secondary">
          {t('auth.loginSubtitle')}
        </Text>
      </div>

      <Form
        form={form}
        onFinish={handleSubmit}
        layout="vertical"
        size="large"
        autoComplete="off"
      >
        <Form.Item
          name="email"
          label={t('auth.email')}
          rules={[
            { required: true, message: t('errors.required') },
            { type: 'email', message: t('errors.invalidEmail') }
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder={t('auth.email')}
            autoComplete="email"
          />
        </Form.Item>

        <Form.Item
          name="password"
          label={t('auth.password')}
          rules={[
            { required: true, message: t('errors.required') },
            { min: 8, message: t('errors.passwordTooShort') }
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder={t('auth.password')}
            autoComplete="current-password"
          />
        </Form.Item>

        <Form.Item>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <Checkbox>{t('auth.rememberMe')}</Checkbox>
            </Form.Item>
            <Link to="/auth/forgot-password" style={{ color: '#FF8C00' }}>
              {t('auth.forgotPassword')}
            </Link>
          </div>
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            style={{ 
              height: 48,
              backgroundColor: '#FF8C00',
              borderColor: '#FF8C00',
              fontSize: 16,
              color: '#ffffff',
              fontWeight: 'bold'
            }}
          >
            {t('auth.signIn')}
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">
            {t('auth.noAccount')}{' '}
            <Link to="/auth/register" style={{ color: '#FF8C00', fontWeight: 500 }}>
              {t('auth.signUp')}
            </Link>
          </Text>
        </div>
      </Form>
    </div>
  );
};

export default LoginForm;
