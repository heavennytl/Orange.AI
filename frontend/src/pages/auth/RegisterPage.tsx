import React, { useState } from 'react';
import { Card, Layout } from 'antd';
import { useNavigate } from 'react-router-dom';
import RegisterForm from '../../components/forms/RegisterForm';
import LanguageSwitcher from '../../components/layout/LanguageSwitcher';
import { authService } from '../../services/authService';

const { Content } = Layout;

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
      await authService.register(
        values.email, 
        values.password, 
        values.fullName,
        values.language
      );
      
      // 注册成功后跳转到登录页
      navigate('/auth/login', { 
        state: { 
          message: '注册成功！请检查您的邮箱进行验证。' 
        }
      });
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#000' }}>
      <Content style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        position: 'relative'
      }}>
        {/* 语言切换器 */}
        <div style={{ 
          position: 'absolute', 
          top: 24, 
          right: 24,
          zIndex: 1000
        }}>
          <LanguageSwitcher />
        </div>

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
      </Content>
    </Layout>
  );
};

export default RegisterPage;
