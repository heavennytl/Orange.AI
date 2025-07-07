import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from './store';
import { loginSuccess, logout } from './store/authSlice';
import { authService } from './services/authService';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import WorkspacePage from './pages/workspace/WorkspacePage';
import { LandingPage } from './pages/home/LandingPage';
import ProfilePage from './pages/profile/ProfilePage';
import './App.css';

// Orange.ai 主题配置
const orangeTheme = {
  token: {
    colorPrimary: '#FF8C00',
    colorBgContainer: '#1a1a1a',
    colorBgBase: '#000000',
    colorText: '#ffffff',
    colorTextSecondary: '#cccccc',
    borderRadius: 8,
    fontSize: 14,
  },
  components: {
    Button: {
      // 确保按钮文字颜色正确显示
      colorText: '#ffffff',
      colorTextLightSolid: '#ffffff',
      primaryColor: '#ffffff',
    },
    Card: {
      headerBg: '#1a1a1a',
      bodyBg: '#1a1a1a',
    },
    Input: {
      colorBgContainer: '#2a2a2a',
      colorBorder: '#404040',
    },
    Select: {
      colorBgContainer: '#2a2a2a',
      colorBorder: '#404040',
    },
    Tabs: {
      cardBg: '#1a1a1a',
      itemColor: '#cccccc',
      itemSelectedColor: '#FF8C00',
      itemHoverColor: '#FF8C00',
      inkBarColor: '#FF8C00',
    },
  },
};

function App() {
  const { i18n } = useTranslation();
  const dispatch = useDispatch();
  const authState = useSelector((state: RootState) => state.auth);

  // 应用启动时初始化认证状态
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('accessToken');
      
      if (token && !authState.user) {
        try {
          // 验证token并获取用户信息
          const userInfo = await authService.getCurrentUser();
          dispatch(loginSuccess({
            user: {
              id: userInfo.id,
              email: userInfo.email,
              fullName: userInfo.full_name,
              language: userInfo.language
            },
            token: token
          }));
          
          // 根据用户语言设置界面语言
          if (userInfo.language !== i18n.language) {
            i18n.changeLanguage(userInfo.language);
          }
        } catch (error) {
          console.error('Token验证失败，清除登录状态:', error);
          // Token无效，清除所有登录信息
          dispatch(logout());
        }
      }
    };

    initializeAuth();
  }, [dispatch, i18n, authState.user]);

  return (
    <ConfigProvider theme={orangeTheme}>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<LandingPage />} />
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/forgot-password" element={<ResetPasswordPage />} />
            <Route path="/workspace" element={<WorkspacePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* 兼容旧的订阅路由，重定向到profile页面的subscription tab */}
            <Route path="/subscription" element={<Navigate to="/profile#subscription" replace />} />
            <Route path="/profile/subscription" element={<Navigate to="/profile#subscription" replace />} />
            {/* 兼容旧的定价路由，重定向到首页pricing section */}
            <Route path="/pricing" element={<Navigate to="/#pricing-section" replace />} />
            {/* 支付相关路由重定向到profile页面 */}
            <Route path="/subscription/success" element={<Navigate to="/profile#subscription" replace />} />
            <Route path="/subscription/cancel" element={<Navigate to="/profile#subscription" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ConfigProvider>
  );
}

export default App;

