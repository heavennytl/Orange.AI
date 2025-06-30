import React, { useState } from 'react';
import { Card } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import LoginForm from '../../components/forms/LoginForm';
import PageLayout from '../../components/layout/PageLayout';
import { authService } from '../../services/authService';
import { loginSuccess } from '../../store/authSlice';

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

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
      
      // 获取用户信息并更新Redux状态
      try {
        const userInfo = await authService.getCurrentUser();
        dispatch(loginSuccess({
          user: {
            id: userInfo.id,
            email: userInfo.email,
            fullName: userInfo.full_name,
            language: userInfo.language
          },
          token: response.access_token
        }));
      } catch (userError) {
        console.warn('获取用户信息失败，但登录成功:', userError);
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
    <PageLayout showHeader={false} showFooter={false}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        minHeight: '100vh',
        position: 'relative'
      }}>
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
      </div>
    </PageLayout>
  );
};

export default LoginPage;
