import React, { useState } from 'react';
import { Form, Input, Button, Typography, message, Select } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const { Title, Text } = Typography;
const { Option } = Select;

interface RegisterFormProps {
  onSubmit: (values: { 
    email: string; 
    password: string; 
    fullName: string;
    language: string;
  }) => Promise<void>;
  loading?: boolean;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onSubmit, loading = false }) => {
  const { t, i18n } = useTranslation();
  const [form] = Form.useForm();

  const handleSubmit = async (values: any) => {
    try {
      await onSubmit({
        email: values.email,
        password: values.password,
        fullName: values.fullName,
        language: values.language || i18n.language
      });
      message.success(t('auth.registerSuccess'));
    } catch (error: any) {
      message.error(error.message || t('errors.registerFailed'));
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '0 auto', padding: '24px' }}>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <Title level={2} style={{ color: '#FF8C00', marginBottom: 8 }}>
          {t('auth.registerTitle')}
        </Title>
        <Text type="secondary">
          {t('auth.registerSubtitle')}
        </Text>
      </div>

      <Form
        form={form}
        onFinish={handleSubmit}
        layout="vertical"
        size="large"
        autoComplete="off"
        initialValues={{
          language: i18n.language
        }}
      >
        <Form.Item
          name="fullName"
          label={t('auth.fullName')}
          rules={[
            { required: true, message: t('errors.required') },
            { min: 2, message: '姓名至少需要2个字符' }
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder={t('auth.fullName')}
            autoComplete="name"
          />
        </Form.Item>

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
            autoComplete="new-password"
          />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label={t('auth.confirmPassword')}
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
            autoComplete="new-password"
          />
        </Form.Item>

        <Form.Item
          name="language"
          label={t('profile.language')}
        >
          <Select placeholder={t('profile.language')}>
            <Option value="en">🇺🇸 English</Option>
            <Option value="zh">🇨🇳 中文</Option>
          </Select>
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
              fontSize: 16
            }}
          >
            {t('auth.createAccount')}
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">
            {t('auth.hasAccount')}{' '}
            <Link to="/auth/login" style={{ color: '#FF8C00', fontWeight: 500 }}>
              {t('auth.signIn')}
            </Link>
          </Text>
        </div>
      </Form>
    </div>
  );
};

export default RegisterForm;
