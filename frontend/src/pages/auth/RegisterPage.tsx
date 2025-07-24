import React, { useState } from 'react';
import { Card } from 'antd';
import { useNavigate } from 'react-router-dom';
import RegisterForm from '../../components/forms/RegisterForm';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';

const RegisterPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (values: {
    email: string;
    password: string;
    fullName: string;
    language: string;
  }) => {
    setLoading(true);
    try {
      const response = await authService.register(
        values.email,
        values.password,
        values.fullName,
        values.language
      );

      // 🔥 跳转到邮件验证提醒页面，而不是直接到登录页
      navigate(`/auth/email-verification-pending?email=${encodeURIComponent(values.email)}`, {
        state: {
          message: response.message || '注册成功，请查收验证邮件',
          email: values.email
        }
      });
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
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
        {/* 注册卡片 */}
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
          <RegisterForm onSubmit={handleRegister} loading={loading} />
        </Card>

        {/* 背景装饰 */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 80% 50%, rgba(255, 140, 0, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none'
        }} />
      </div>
    </PageLayout>
  );
};

export default RegisterPage;
