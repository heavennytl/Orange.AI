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
      console.log('🚀 开始登录请求...', values.email);
      const response = await authService.login(values.email, values.password);
      
      console.log('✅ 登录响应:', response);
      
      // 🔥 检查新的响应格式：{ message: string, user: UserResponse }
      if (!response || !response.user || !response.user.email) {
        console.error('❌ 响应格式无效:', response);
        throw new Error('登录失败：未收到有效的用户信息');
      }
      
      console.log('✅ 用户信息:', response.user);
      
      // 🔥 保存记住我状态（仅前端状态，不依赖localStorage token）
      if (values.remember) {
        localStorage.setItem('rememberLogin', 'true');
      } else {
        localStorage.removeItem('rememberLogin');
      }
      
      // 🔥 直接使用后端返回的用户信息更新Redux状态
      dispatch(loginSuccess({
        user: {
          id: response.user.id,
          email: response.user.email,
          fullName: response.user.username || response.user.full_name || response.user.email.split('@')[0],
          language: response.user.language || 'en'
        }
        // 🔥 不再传递token，因为现在使用httpOnly cookie
      }));
      
      console.log('✅ Redux状态已更新，准备跳转...');
      
      // 🔥 登录成功直接跳转，不需要再次获取用户信息
      navigate('/workspace');
      
    } catch (error) {
      console.error('❌ 登录失败:', error);
      // 🔥 移除localStorage清理，因为不再使用localStorage存储token
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout>
      <div className="auth-page">
        <Card className="auth-card">
          <LoginForm onSubmit={handleLogin} loading={loading} />
        </Card>
      </div>
    </PageLayout>
  );
};

export default LoginPage;
