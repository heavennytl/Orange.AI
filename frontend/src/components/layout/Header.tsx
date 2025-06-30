import React, { useState, useEffect } from 'react';
import { Layout, Menu, Dropdown, Avatar, Button, Space, Typography } from 'antd';
import { 
  HomeOutlined, 
  UserOutlined, 
  LogoutOutlined, 
  CrownOutlined, 
  DashboardOutlined,
  DollarOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store';
import { logout, loginSuccess } from '../../store/authSlice';
import { authService } from '../../services/authService';
import api from '../../services/api';
import LanguageSwitcher from './LanguageSwitcher';

const { Header: AntHeader } = Layout;
const { Text } = Typography;

interface HeaderProps {
  isAuthenticated?: boolean;
  user?: {
    name: string;
    email: string;
  };
  userCredits?: number;
  onLogout?: () => void;
}

const Header: React.FC<HeaderProps> = ({
  isAuthenticated,
  user,
  userCredits,
  onLogout
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  
  // 从Redux状态获取认证信息
  const authState = useSelector((state: RootState) => state.auth);
  const [credits, setCredits] = useState(0);

  // 初始化用户状态
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token && !authState.isAuthenticated) {
        try {
          // 获取用户信息并更新Redux状态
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
        } catch (error) {
          console.error('获取用户信息失败:', error);
          // Token无效，清除登录状态
          dispatch(logout());
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
        }
      }
    };

    initializeAuth();
  }, [authState.isAuthenticated, dispatch]);

  // 获取积分信息
  useEffect(() => {
    const fetchCredits = async () => {
      if (authState.isAuthenticated && authState.token) {
        try {
          const creditsResponse = await api.get('/subscriptions/stats');
          setCredits(creditsResponse.data.remaining_credits || 0);
        } catch (error) {
          console.error('获取积分信息失败:', error);
        }
      }
    };

    fetchCredits();
  }, [authState.isAuthenticated, authState.token]);

  // 使用Redux状态或传入的props
  const finalAuthStatus = isAuthenticated !== undefined ? isAuthenticated : authState.isAuthenticated;
  
  // 统一用户信息格式
  let finalUser;
  if (user) {
    finalUser = { fullName: user.name, email: user.email };
  } else if (authState.user) {
    finalUser = authState.user;
  } else {
    finalUser = { fullName: '未登录用户', email: '' };
  }
  
  const finalCredits = userCredits !== undefined ? userCredits : credits;

  // 获取当前激活的菜单项
  const getActiveMenuItem = () => {
    const path = location.pathname;
    if (path === '/' || path === '/home') return 'home';
    if (path === '/workspace') return 'workspace';
    if (path === '/pricing') return 'pricing';
    if (path === '/profile') return 'profile';
    return '';
  };

  // 默认退出登录处理
  const handleLogout = () => {
    dispatch(logout());
    navigate('/auth/login');
    if (onLogout) {
      onLogout();
    }
  };

  // 处理pricing点击 - 首页内锚点跳转
  const handlePricingClick = () => {
    if (location.pathname === '/') {
      // 在首页，滚动到pricing区域
      const pricingSection = document.getElementById('pricing-section');
      if (pricingSection) {
        pricingSection.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      // 不在首页，先跳转到首页
      navigate('/?section=pricing');
    }
  };

  // 处理首页点击
  const handleHomeClick = () => {
    if (location.pathname === '/') {
      // 在首页，滚动到顶部
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // 跳转到首页
      navigate('/');
    }
  };

  // 用户菜单
  const userMenu = (
    <Menu>
      <Menu.Item key="profile" icon={<UserOutlined />} onClick={() => navigate('/profile')}>
        个人资料
      </Menu.Item>
      <Menu.Item key="subscription" icon={<CrownOutlined />} onClick={() => navigate('/subscription')}>
        订阅管理
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item key="logout" icon={<LogoutOutlined />} onClick={handleLogout}>
        退出登录
      </Menu.Item>
    </Menu>
  );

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
            首页
          </Button>
          
          {finalAuthStatus && (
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
              工作台
            </Button>
          )}
          
          <Button 
            type="text"
            icon={<DollarOutlined />}
            onClick={handlePricingClick}
            style={{ 
              color: getActiveMenuItem() === 'pricing' ? '#FF8C00' : '#ffffff',
              fontSize: 16,
              fontWeight: getActiveMenuItem() === 'pricing' ? 'bold' : 'normal',
              height: 40,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            套餐价格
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
              💎 {finalCredits} 积分
            </Text>
          </div>
        )}

        {/* 语言切换 */}
        <div style={{ height: 32, display: 'flex', alignItems: 'center' }}>
          <LanguageSwitcher />
        </div>

        {/* 用户菜单或登录按钮 */}
        {finalAuthStatus ? (
          <Dropdown overlay={userMenu} placement="bottomRight">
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
                  {finalUser.fullName || '用户'}
                </div>
                <div style={{ 
                  fontSize: 11, 
                  color: '#999',
                  lineHeight: '14px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {finalUser.email ? (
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
              登录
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
              注册
            </Button>
          </Space>
        )}
      </div>
    </AntHeader>
  );
};

export default Header;
