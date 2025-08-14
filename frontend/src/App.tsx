import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from './store';
import { setLoading, setAuthenticatedUser } from './store/authSlice';
import { pageAnalytics, setAnalyticsUserId } from './services/pageAnalyticsService';

// 🔧 开发环境下引入认证测试工具
if (process.env.NODE_ENV === 'development') {
  import('./utils/authTestUtils');
}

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
import SimpleBlogPage from './pages/blog/SimpleBlogPage';
import BlogDetailPage from './pages/blog/BlogDetailPage';
import { MobileErrorBoundary, NetworkStatusProvider } from './components/mobile';
import './App.css';
import './styles/mobile.css';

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

  // 🔥 应用启动时检查认证状态 - 支持自动token刷新
  useEffect(() => {
    const initializeAuth = async () => {
      // 🔥 避免重复检查 - 只有在已经认证的情况下才跳过
      if (authState.isAuthenticated) {
        dispatch(setLoading(false)); // 确保清除loading状态
        return;
      }

      try {
        console.log('🔍 检查认证状态...');

        // 🔥 首次尝试检查认证状态
        let response = await fetch('/api/v1/auth/me', {
          credentials: 'include', // 确保发送cookie
          headers: {
            'Content-Type': 'application/json',
          },
        });

        // 🔥 如果Access Token过期(401)，尝试刷新token
        if (response.status === 401) {
          console.log('🔄 Access Token可能已过期，尝试刷新...');

          try {
            // 尝试刷新token
            const refreshResponse = await fetch('/api/v1/auth/refresh', {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
              },
            });

            if (refreshResponse.ok) {
              console.log('✅ Token刷新成功，重新检查认证状态');

              // 刷新成功，重新检查认证状态
              response = await fetch('/api/v1/auth/me', {
                credentials: 'include',
                headers: {
                  'Content-Type': 'application/json',
                },
              });
            } else {
              console.log('❌ Token刷新失败，状态码:', refreshResponse.status);
              // 刷新失败，保持未认证状态
              dispatch(setLoading(false));
              return;
            }
          } catch (refreshError) {
            console.log('❌ Token刷新请求失败:', refreshError);
            // 刷新请求失败，保持未认证状态
            dispatch(setLoading(false));
            return;
          }
        }

        // 🔥 处理最终的认证检查结果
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

          // 🔥 启动定时刷新机制
          try {
            const { authService } = await import('./services/authService');
            authService.startTokenRefreshTimer();
          } catch (error) {
            console.error('❌ 启动定时刷新失败:', error);
          }
        } else {
          console.log('🔍 最终认证检查失败，状态码:', response.status);
          // 最终检查失败，保持未认证状态
        }
      } catch (error) {
        console.log('🔍 认证检查过程出错:', error);
        // 检查过程出错，保持未认证状态
      } finally {
        dispatch(setLoading(false));
      }
    };

    initializeAuth();
  }, []); // 🔥 只在组件首次挂载时执行，无依赖避免重复检查

  return (
    <ConfigProvider theme={orangeTheme}>
      <Router>
        <MobileErrorBoundary>
          <NetworkStatusProvider>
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
            <Route path="/blog" element={<SimpleBlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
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
          </NetworkStatusProvider>
        </MobileErrorBoundary>
      </Router>
    </ConfigProvider>
  );
}

export default App;

