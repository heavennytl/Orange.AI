import React, { useState } from 'react';
import { Card, Layout } from 'antd';
import { useNavigate } from 'react-router-dom';
import LoginForm from '../../components/forms/LoginForm';
import LanguageSwitcher from '../../components/layout/LanguageSwitcher';
import { authService } from '../../services/authService';

const { Content } = Layout;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (values: { email: string; password: string; remember: boolean }) => {
    setLoading(true);
    try {
      const response = await authService.login(values.email, values.password);
      
      // 保存token
      localStorage.setItem('accessToken', response.access_token);
      localStorage.setItem('refreshToken', response.refresh_token);
      
      // 保存记住我状态
      if (values.remember) {
        localStorage.setItem('rememberLogin', 'true');
      }
      
      // 跳转到工作台
      navigate('/workspace');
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

        {/* 登录卡片 */}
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
          <LoginForm onSubmit={handleLogin} loading={loading} />
        </Card>

        {/* 背景装饰 */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 20% 50%, rgba(255, 140, 0, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none'
        }} />
      </Content>
    </Layout>
  );
};

export default LoginPage;
