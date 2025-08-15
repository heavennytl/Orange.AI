import React, { useState, useEffect } from 'react';
import { Layout, Button, Drawer, Menu, Avatar, Space, Typography, Dropdown } from 'antd';
import {
  MenuOutlined,
  HomeOutlined,
  DashboardOutlined,
  UserOutlined,
  LogoutOutlined,
  DollarOutlined,
  CloseOutlined,
  BookOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { RootState } from '../../store';
import { logout } from '../../store/authSlice';
import { authService } from '../../services/authService';
import { useResponsive } from '../../hooks/useResponsive';
import api from '../../services/api';
import LanguageSwitcher from './LanguageSwitcher';

const { Header: AntHeader } = Layout;
const { Text } = Typography;

interface ResponsiveHeaderProps {
  isAuthenticated?: boolean;
  user?: {
    name: string;
    email: string;
  };
  userCredits?: number;
  onLogout?: () => void;
}

export const ResponsiveHeader: React.FC<ResponsiveHeaderProps> = ({
  isAuthenticated,
  user,
  userCredits,
  onLogout
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { isMobile } = useResponsive();
  
  // 从Redux状态获取认证信息
  const authState = useSelector((state: RootState) => state.auth);
  const [credits, setCredits] = useState(0);
  const [drawerVisible, setDrawerVisible] = useState(false);

  // 获取积分信息
  useEffect(() => {
    const fetchCredits = async () => {
      if (authState.isAuthenticated) {
        try {
          const creditsResponse = await api.get('/subscriptions/stats');
          setCredits(creditsResponse.data.remaining_credits || 0);
        } catch (error) {
          console.error('获取积分信息失败:', error);
        }
      }
    };

    fetchCredits();
  }, [authState.isAuthenticated]);

  // 使用Redux状态或传入的props
  const finalAuthStatus = isAuthenticated !== undefined ? isAuthenticated : authState.isAuthenticated;
  
  // 统一用户信息格式
  let finalUser;
  if (user) {
    finalUser = { fullName: user.name, email: user.email };
  } else if (authState.user) {
    finalUser = authState.user;
  } else {
    finalUser = { fullName: 'Guest User', email: '' };
  }
  
  const finalCredits = userCredits !== undefined ? userCredits : credits;

  // 获取当前激活的菜单项
  const getActiveMenuItem = () => {
    const path = location.pathname;
    if (path === '/' || path === '/home') return 'home';
    if (path === '/workspace') return 'workspace';
    if (path === '/profile') return 'profile';
    if (path.startsWith('/faq')) return 'faq';
    return '';
  };

  // 默认退出登录处理
  const handleLogout = async () => {
    try {
      await authService.logout();
      console.log('✅ 登出成功');
      navigate('/auth/login');
      if (onLogout) {
        onLogout();
      }
    } catch (error) {
      console.error('❌ 登出失败:', error);
      dispatch(logout());
      navigate('/auth/login');
    }
  };

  // 处理pricing点击
  const handlePricingClick = () => {
    if (location.pathname === '/') {
      const pricingSection = document.getElementById('pricing-section');
      if (pricingSection) {
        pricingSection.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate('/?section=pricing');
    }
  };

  // 处理首页点击
  const handleHomeClick = () => {
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  // 导航处理函数
  const handleNavigate = (path: string) => {
    if (path === 'home') {
      handleHomeClick();
    } else if (path === 'pricing') {
      handlePricingClick();
    } else {
      navigate(`/${path}`);
    }
    setDrawerVisible(false);
  };

  if (isMobile) {
    return <MobileHeader 
      finalAuthStatus={finalAuthStatus}
      finalUser={finalUser}
      finalCredits={finalCredits}
      drawerVisible={drawerVisible}
      setDrawerVisible={setDrawerVisible}
      handleNavigate={handleNavigate}
      handleLogout={handleLogout}
      getActiveMenuItem={getActiveMenuItem}
      t={t}
    />;
  } else {
    return <DesktopHeader
      finalAuthStatus={finalAuthStatus}
      finalUser={finalUser}
      finalCredits={finalCredits}
      handleHomeClick={handleHomeClick}
      handlePricingClick={handlePricingClick}
      handleLogout={handleLogout}
      getActiveMenuItem={getActiveMenuItem}
      navigate={navigate}
      t={t}
    />;
  }
};

// 移动端Header组件
const MobileHeader: React.FC<any> = ({
  finalAuthStatus,
  finalUser,
  finalCredits,
  drawerVisible,
  setDrawerVisible,
  handleNavigate,
  handleLogout,
  getActiveMenuItem,
  t
}) => {
  return (
    <>
      <AntHeader className="mobile-header" style={{
        backgroundColor: '#1a1a1a',
        borderBottom: '1px solid #333',
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        height: 56
      }}>
        {/* Logo */}
        <div 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            cursor: 'pointer'
          }}
          onClick={() => handleNavigate('home')}
        >
          <div style={{
            width: 28,
            height: 28,
            backgroundColor: '#FF8C00',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 'bold',
            color: 'white',
            marginRight: 8
          }}>
            🍊
          </div>
          <span style={{ 
            fontSize: 18, 
            fontWeight: 'bold', 
            color: '#FF8C00' 
          }}>
            Orange.ai
          </span>
        </div>

        {/* 右侧菜单按钮 */}
        <Button
          type="text"
          icon={<MenuOutlined />}
          onClick={() => setDrawerVisible(true)}
          style={{
            color: '#ffffff',
            fontSize: 18,
            width: 48,
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        />
      </AntHeader>

      {/* 移动端导航抽屉 */}
      <Drawer
        title={
          <div style={{ 
            display: 'flex', 
            alignItems: 'center',
            color: '#FF8C00', 
            fontSize: 18, 
            fontWeight: 'bold' 
          }}>
            <div style={{
              width: 24,
              height: 24,
              backgroundColor: '#FF8C00',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 'bold',
              color: 'white',
              marginRight: 8
            }}>
              🍊
            </div>
            Orange.ai
          </div>
        }
        placement="right"
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        className="mobile-nav-drawer"
        width={280}
        closeIcon={<CloseOutlined style={{ color: '#ffffff' }} />}
        styles={{
          header: {
            backgroundColor: '#1a1a1a',
            borderBottom: '1px solid #333'
          },
          body: {
            backgroundColor: '#1a1a1a',
            padding: 0
          }
        }}
      >
        <MobileNavContent
          finalAuthStatus={finalAuthStatus}
          finalUser={finalUser}
          finalCredits={finalCredits}
          handleNavigate={handleNavigate}
          handleLogout={handleLogout}
          getActiveMenuItem={getActiveMenuItem}
          t={t}
        />
      </Drawer>
    </>
  );
};

// 移动端导航内容
const MobileNavContent: React.FC<any> = ({
  finalAuthStatus,
  finalUser,
  finalCredits,
  handleNavigate,
  handleLogout,
  getActiveMenuItem,
  t
}) => {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* 用户信息区域 */}
      {finalAuthStatus && (
        <div style={{
          padding: 24,
          borderBottom: '1px solid #333',
          textAlign: 'center'
        }}>
          <Avatar
            size={64}
            icon={<UserOutlined />}
            style={{
              backgroundColor: '#FF8C00',
              marginBottom: 12
            }}
          />
          <div style={{ color: '#ffffff', fontSize: 16, marginBottom: 4 }}>
            {finalUser?.fullName || 'User'}
          </div>
          <div style={{ color: '#cccccc', fontSize: 14, marginBottom: 12 }}>
            {finalUser?.email || 'user@example.com'}
          </div>
          <div style={{
            backgroundColor: '#2a2a2a',
            padding: '8px 16px',
            borderRadius: 8,
            border: '1px solid #404040',
            display: 'inline-block'
          }}>
            <Text style={{ color: '#FF8C00', fontWeight: 'bold', fontSize: 14 }}>
              💎 {finalCredits} {t('nav.credits')}
            </Text>
          </div>
        </div>
      )}

      {/* 导航菜单 */}
      <div style={{ flex: 1, padding: '16px 0' }}>
        <Menu
          mode="vertical"
          style={{
            background: 'transparent',
            border: 'none',
            fontSize: 16
          }}
          selectedKeys={[getActiveMenuItem()]}
        >
          <Menu.Item
            key="home"
            icon={<HomeOutlined style={{ color: getActiveMenuItem() === 'home' ? '#1a1a1a' : '#ffffff' }} />}
            onClick={() => handleNavigate('home')}
            style={{
              color: getActiveMenuItem() === 'home' ? '#1a1a1a' : '#ffffff',
              height: 48,
              lineHeight: '48px',
              margin: '4px 16px',
              borderRadius: 8
            }}
          >
            {t('nav.home')}
          </Menu.Item>
          <Menu.Item
            key="workspace"
            icon={<DashboardOutlined style={{ color: getActiveMenuItem() === 'workspace' ? '#1a1a1a' : '#ffffff' }} />}
            onClick={() => handleNavigate('workspace')}
            style={{
              color: getActiveMenuItem() === 'workspace' ? '#1a1a1a' : '#ffffff',
              height: 48,
              lineHeight: '48px',
              margin: '4px 16px',
              borderRadius: 8
            }}
          >
            {t('nav.workspace')}
          </Menu.Item>
          <Menu.Item
            key="faq"
            icon={<BookOutlined style={{ color: getActiveMenuItem() === 'faq' ? '#1a1a1a' : '#ffffff' }} />}
            onClick={() => handleNavigate('faq')}
            style={{
              color: getActiveMenuItem() === 'faq' ? '#1a1a1a' : '#ffffff',
              height: 48,
              lineHeight: '48px',
              margin: '4px 16px',
              borderRadius: 8
            }}
          >
            {t('nav.faq')}
          </Menu.Item>
          <Menu.Item
            key="pricing"
            icon={<DollarOutlined style={{ color: getActiveMenuItem() === 'pricing' ? '#1a1a1a' : '#ffffff' }} />}
            onClick={() => handleNavigate('pricing')}
            style={{
              color: getActiveMenuItem() === 'pricing' ? '#1a1a1a' : '#ffffff',
              height: 48,
              lineHeight: '48px',
              margin: '4px 16px',
              borderRadius: 8
            }}
          >
            {t('nav.pricing')}
          </Menu.Item>
          {finalAuthStatus && (
            <>
              <Menu.Item
                key="profile"
                icon={<UserOutlined style={{ color: getActiveMenuItem() === 'profile' ? '#1a1a1a' : '#ffffff' }} />}
                onClick={() => handleNavigate('profile')}
                style={{
                  color: getActiveMenuItem() === 'profile' ? '#1a1a1a' : '#ffffff',
                  height: 48,
                  lineHeight: '48px',
                  margin: '4px 16px',
                  borderRadius: 8
                }}
              >
                {t('nav.profile')}
              </Menu.Item>
              <Menu.Divider style={{ backgroundColor: '#333', margin: '16px' }} />
              <Menu.Item
                key="logout"
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                style={{
                  color: '#ff4d4f',
                  height: 48,
                  lineHeight: '48px',
                  margin: '4px 16px',
                  borderRadius: 8
                }}
              >
                {t('nav.logout')}
              </Menu.Item>
            </>
          )}
        </Menu>
      </div>

      {/* 底部区域 */}
      <div style={{
        padding: 16,
        borderTop: '1px solid #333'
      }}>
        {!finalAuthStatus && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Button
              type="text"
              onClick={() => handleNavigate('auth/login')}
              style={{
                color: '#ffffff',
                height: 48,
                width: '100%',
                fontSize: 16
              }}
            >
              {t('nav.login')}
            </Button>
            <Button
              type="primary"
              onClick={() => handleNavigate('auth/register')}
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00',
                height: 48,
                width: '100%',
                fontSize: 16,
                fontWeight: 600
              }}
            >
              {t('nav.register')}
            </Button>
          </Space>
        )}

        {/* 语言切换 */}
        <div style={{
          marginTop: finalAuthStatus ? 0 : 16,
          display: 'flex',
          justifyContent: 'center'
        }}>
          <LanguageSwitcher />
        </div>
      </div>
    </div>
  );
};

// 桌面端Header组件
const DesktopHeader: React.FC<any> = ({
  finalAuthStatus,
  finalUser,
  finalCredits,
  handleHomeClick,
  handlePricingClick,
  handleLogout,
  getActiveMenuItem,
  navigate,
  t
}) => {
  return (
    <AntHeader style={{
      backgroundColor: '#1a1a1a',
      borderBottom: '1px solid #333',
      padding: '0 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      height: 64
    }}>
      {/* 左侧 Logo 和导航 */}
      <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
        {/* Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            marginRight: 32,
            height: '100%'
          }}
          onClick={handleHomeClick}
        >
          <div style={{
            width: 32,
            height: 32,
            backgroundColor: '#FF8C00',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 'bold',
            color: 'white',
            marginRight: 8
          }}>
            🍊
          </div>
          <span style={{
            fontSize: 20,
            fontWeight: 'bold',
            color: '#FF8C00'
          }}>
            Orange.ai
          </span>
        </div>

        {/* 导航菜单 */}
        <Space size="large" style={{ height: '100%' }}>
          <Button
            type="text"
            icon={<HomeOutlined />}
            onClick={handleHomeClick}
            style={{
              color: getActiveMenuItem() === 'home' ? '#FF8C00' : '#ffffff',
              fontSize: 16,
              height: 40,
              fontWeight: getActiveMenuItem() === 'home' ? 'bold' : 'normal',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {t('nav.home')}
          </Button>

          <Button
            type="text"
            icon={<DashboardOutlined />}
            onClick={() => navigate('/workspace')}
            style={{
              color: getActiveMenuItem() === 'workspace' ? '#FF8C00' : '#ffffff',
              fontSize: 16,
              fontWeight: getActiveMenuItem() === 'workspace' ? 'bold' : 'normal',
              height: 40,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {t('nav.workspace')}
          </Button>

          <Button
            type="text"
            icon={<BookOutlined />}
            onClick={() => navigate('/faq')}
            style={{
              color: getActiveMenuItem() === 'faq' ? '#FF8C00' : '#ffffff',
              fontSize: 16,
              fontWeight: getActiveMenuItem() === 'faq' ? 'bold' : 'normal',
              height: 40,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {t('nav.faq')}
          </Button>

          <Button
            type="text"
            icon={<DollarOutlined />}
            onClick={handlePricingClick}
            style={{
              color: '#ffffff',
              fontSize: 16,
              fontWeight: 'normal',
              height: 40,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {t('nav.pricing')}
          </Button>
        </Space>
      </div>

      {/* 右侧用户信息和设置 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        height: '100%'
      }}>
        {/* 积分显示（仅登录用户） */}
        {finalAuthStatus && (
          <div style={{
            backgroundColor: '#2a2a2a',
            padding: '6px 12px',
            borderRadius: 6,
            border: '1px solid #404040',
            height: 32,
            display: 'flex',
            alignItems: 'center'
          }}>
            <Text style={{ color: '#FF8C00', fontWeight: 'bold', fontSize: 14 }}>
              💎 {finalCredits} {t('nav.credits')}
            </Text>
          </div>
        )}

        {/* 语言切换 */}
        <div style={{ height: 32, display: 'flex', alignItems: 'center' }}>
          <LanguageSwitcher />
        </div>

        {/* 用户菜单或登录按钮 */}
        {finalAuthStatus ? (
          <Dropdown menu={{ items: [
            {
              key: 'profile',
              icon: <UserOutlined />,
              label: t('nav.profile'),
              onClick: () => navigate('/profile')
            },
            {
              type: 'divider'
            },
            {
              key: 'logout',
              icon: <LogoutOutlined />,
              label: t('nav.logout'),
              onClick: handleLogout
            }
          ]}} placement="bottomRight" trigger={['hover', 'click']}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              padding: '8px 12px',
              borderRadius: 8,
              backgroundColor: '#2a2a2a',
              border: '1px solid #404040',
              height: 44,
              minWidth: 120,
              maxWidth: 180
            }}>
              <Avatar
                size={28}
                icon={<UserOutlined />}
                style={{
                  backgroundColor: '#FF8C00',
                  marginRight: 10,
                  flexShrink: 0
                }}
              />
              <div style={{
                color: '#ffffff',
                overflow: 'hidden',
                flex: 1,
                minWidth: 0
              }}>
                <div style={{
                  fontSize: 13,
                  fontWeight: 'bold',
                  lineHeight: '16px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  marginBottom: 2
                }}>
                  {finalUser?.fullName || 'User'}
                </div>
                <div style={{
                  fontSize: 11,
                  color: '#999',
                  lineHeight: '14px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {finalUser?.email ? (
                    finalUser.email.length > 15 ?
                      `${finalUser.email.substring(0, 15)}...` :
                      finalUser.email
                  ) : 'user@example.com'}
                </div>
              </div>
            </div>
          </Dropdown>
        ) : (
          <Space size="small" style={{ height: '100%', alignItems: 'center' }}>
            <Button
              type="text"
              onClick={() => navigate('/auth/login')}
              style={{
                color: '#ffffff',
                height: 36
              }}
            >
              {t('nav.login')}
            </Button>
            <Button
              type="primary"
              onClick={() => navigate('/auth/register')}
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00',
                height: 36
              }}
            >
              {t('nav.register')}
            </Button>
          </Space>
        )}
      </div>
    </AntHeader>
  );
};

export default ResponsiveHeader;
