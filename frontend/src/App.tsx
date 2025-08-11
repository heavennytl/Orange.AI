import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from './store';
import { setLoading, setAuthenticatedUser } from './store/authSlice';
import { pageAnalytics, setAnalyticsUserId } from './services/pageAnalyticsService';

// 路由监听组件，用于页面访问统计
const RouteTracker: React.FC = () => {
  const location = useLocation();
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    // 设置用户ID用于统计
    if (user?.id) {
      setAnalyticsUserId(user.id.toString());
    } else {
      setAnalyticsUserId(null);
    }
  }, [user]);

  useEffect(() => {
    // 页面路由变化时记录访问统计
    pageAnalytics.trackPageView(location.pathname);
  }, [location.pathname]);

  return null;
};

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import EmailVerificationPendingPage from './pages/auth/EmailVerificationPendingPage';
import WorkspacePage from './pages/workspace/WorkspacePage';
import { LandingPage } from './pages/home/LandingPage';
import ProfilePage from './pages/profile/ProfilePage';
import PaymentSuccessPage from './pages/subscription/PaymentSuccessPage';
import PrivacyPolicyPage from './pages/legal/PrivacyPolicyPage';
import TermsOfServicePage from './pages/legal/TermsOfServicePage';
import AnalyticsLogin from './pages/admin/AnalyticsLogin';
import AnalyticsDashboard from './pages/admin/AnalyticsDashboard';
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

  // 🔥 应用启动时检查认证状态 - 只在应用首次加载时执行一次
  useEffect(() => {
    const initializeAuth = async () => {
      // 🔥 避免重复检查 - 只有在已经认证的情况下才跳过
      if (authState.isAuthenticated) {
        dispatch(setLoading(false)); // 确保清除loading状态
        return;
      }

      // 🔥 初始状态已经是loading=true，这里不需要重复设置
      
      try {
        console.log('🔍 检查认证状态...');
        
        // 🔥 直接调用API，不通过authService.getCurrentUser()避免触发axios拦截器
        const response = await fetch('/api/v1/auth/me', {
          credentials: 'include', // 确保发送cookie
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const userInfo = await response.json();
          console.log('✅ 认证有效，用户信息:', userInfo);
          
          // 设置认证状态
          dispatch(setAuthenticatedUser({
            id: userInfo.id,
            email: userInfo.email,
            fullName: userInfo.username || userInfo.full_name || userInfo.email.split('@')[0],
            language: userInfo.language || 'en',
            created_at: userInfo.created_at
          }));
          
          // 根据用户语言设置界面语言
          if (userInfo.language && userInfo.language !== i18n.language) {
            i18n.changeLanguage(userInfo.language);
          }
        } else {
          console.log('🔍 未认证，状态码:', response.status);
          // 🔥 初始检查失败时，不调用dispatch(logout())，避免触发跳转
          // 只是保持默认的未认证状态
        }
      } catch (error) {
        console.log('🔍 认证检查失败:', error);
        // 🔥 初始检查出错时，不触发logout，避免无限循环
      } finally {
        dispatch(setLoading(false));
      }
    };

    initializeAuth();
  }, []); // 🔥 只在组件首次挂载时执行，无依赖避免重复检查

  return (
    <ConfigProvider theme={orangeTheme}>
      <Router>
        <div className="App">
          <RouteTracker />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<LandingPage />} />
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/email-verification-pending" element={<EmailVerificationPendingPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/forgot-password" element={<ResetPasswordPage />} />
            <Route path="/workspace" element={<WorkspacePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* 🔥 简化后的支付流程路由 */}
            <Route path="/payment/success" element={<PaymentSuccessPage />} />
            {/* PayPal取消支付直接重定向到定价页面，无需专门页面 */}
            <Route path="/payment/cancel" element={<Navigate to="/#pricing-section" replace />} />
            {/* 🔥 法律文档页面路由 */}
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsOfServicePage />} />
            {/* 🔥 运营数据看板路由 */}
            <Route path="/admin/dashboard/login" element={<AnalyticsLogin />} />
            <Route path="/admin/dashboard" element={<AnalyticsDashboard />} />
            {/* 兼容旧的订阅路由，重定向到profile页面的subscription tab */}
            <Route path="/subscription" element={<Navigate to="/profile#subscription" replace />} />
            <Route path="/profile/subscription" element={<Navigate to="/profile#subscription" replace />} />
            {/* 兼容旧的定价路由，重定向到首页pricing section */}
            <Route path="/pricing" element={<Navigate to="/#pricing-section" replace />} />
            {/* 🔥 兼容PayPal返回URL */}
            <Route path="/subscription/success" element={<PaymentSuccessPage />} />
            <Route path="/subscription/cancel" element={<Navigate to="/#pricing-section" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ConfigProvider>
  );
}

export default App;

