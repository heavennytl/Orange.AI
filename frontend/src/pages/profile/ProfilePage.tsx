import React, { useState, useEffect } from 'react';
import { Card, Typography, Avatar, Space, Divider, Row, Col, Button, Progress, Tag, Empty, Spin, Image, Modal, message, Dropdown, Pagination, Tabs, Statistic, Alert } from 'antd';
import { UserOutlined, CrownOutlined, PlayCircleOutlined, DownloadOutlined, VideoCameraOutlined, CalendarOutlined, TrophyOutlined, EyeOutlined, DeleteOutlined, MoreOutlined, ThunderboltOutlined, StarOutlined, ExclamationCircleOutlined, ClockCircleOutlined, UpOutlined, SettingOutlined, CreditCardOutlined, CheckCircleOutlined, EditOutlined, MailOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import VideoPlayer from '../../components/video/VideoPlayer';
import { VideoService } from '../../services/videoService';
import { VideoTask, TaskStatus } from '../../types/video';
import api from '../../services/api';
import { useNavigate, useLocation } from 'react-router-dom';
import './ProfilePage.css';

const { Title, Text, Paragraph } = Typography;

interface SubscriptionInfo {
  plan_name: string;
  status: string;
  expires_at: string;
  next_billing_date: string;
  remaining_credits: number;
  total_credits: number;
  used_credits: number;
  refresh_date: string;
  monthly_usage: number;
  created_at: string;
  paypal_subscription_id?: string;
}

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const authState = useSelector((state: RootState) => state.auth);
  
  // 基础状态
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [videoWorks, setVideoWorks] = useState<VideoTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [worksLoading, setWorksLoading] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  
  // 作品相关状态
  const [currentPage, setCurrentPage] = useState(1);
  const [totalWorks, setTotalWorks] = useState(0);
  const [previewModal, setPreviewModal] = useState(false);
  const [selectedWork, setSelectedWork] = useState<VideoTask | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  
  // Tab相关状态
  const [activeTab, setActiveTab] = useState('profile');
  
  const pageSize = 8;

  // 从URL hash获取初始tab
  useEffect(() => {
    const hash = location.hash.slice(1); // 移除#号
    if (hash && ['profile', 'subscription', 'works'].includes(hash)) {
      setActiveTab(hash);
    }
  }, [location.hash]);

  // 获取订阅信息
  const fetchSubscriptionInfo = async () => {
    console.log('🚀 开始获取订阅信息...');
    try {
      console.log('📡 发起API请求: /subscriptions/stats');
      const response = await api.get('/subscriptions/stats');
      console.log('✅ API响应成功:', response.status);
      console.log('📊 原始后端数据:', response.data);
      
      const backendData = response.data;
      const currentTier = backendData.current_tier || 'free';
      
      // 映射后端数据到前端接口
      const mappedData: SubscriptionInfo = {
        plan_name: currentTier === 'free' ? 'Free' : currentTier,
        status: backendData.current_status || 'Active',
        expires_at: currentTier === 'free' ? 'Never' : (backendData.next_reset_date || '2024-12-31'),
        next_billing_date: currentTier === 'free' ? 'No billing cycle' : (backendData.next_reset_date || 'None'),
        remaining_credits: backendData.remaining_credits || 0,
        total_credits: backendData.total_credits || 0,
        used_credits: backendData.used_credits || 0,
        refresh_date: currentTier === 'free' ? 'Never' : (backendData.next_reset_date || '2024-02-01'),
        monthly_usage: backendData.used_credits || 0,
        created_at: '2024-01-01', // 暂时硬编码，后续可从用户信息获取
        paypal_subscription_id: undefined
      };
      
      console.log('🔄 映射后的数据:', mappedData);
      setSubscriptionInfo(mappedData);
      console.log('✨ 订阅信息设置成功');
    } catch (error) {
      console.error('❌ 获取订阅信息失败:', error);
      console.log('🔄 使用模拟数据');
      // 使用模拟数据 - 免费用户60积分，无周期
      setSubscriptionInfo({
        plan_name: 'Free',
        status: 'Active',
        expires_at: 'Never',
        next_billing_date: 'No billing cycle',
        remaining_credits: 60,  // 生命周期剩余积分
        total_credits: 60,      // 生命周期总积分
        used_credits: 0,        // 已使用积分
        refresh_date: 'Never',
        monthly_usage: 0,
        created_at: '2024-01-01',
        paypal_subscription_id: undefined
      });
    }
  };

  // 获取作品列表
  const fetchVideoWorks = async () => {
    if (activeTab !== 'works') return; // 只在作品tab时加载
    
    setWorksLoading(true);
    try {
      const offset = (currentPage - 1) * pageSize;
      const response: any = await VideoService.getMyWorks({
        limit: pageSize,
        offset,
        status_filter: 'SUCCESS',
      });
      
      if (Array.isArray(response)) {
        setVideoWorks(response);
        setTotalWorks(response.length < pageSize ? offset + response.length : offset + pageSize + 1);
      } else if (response && typeof response === 'object' && response.data) {
        // 如果API返回的是包装对象，提取data字段
        setVideoWorks(response.data);
        setTotalWorks(response.total || response.data.length);
      } else {
        // API返回格式不符合预期
        console.warn('API返回格式不符合预期:', response);
        setVideoWorks([]);
        setTotalWorks(0);
      }
    } catch (error: any) {
      console.error('获取作品列表失败:', error);
      
      // 显示具体的错误信息给用户
      if (error.response?.status === 401) {
        message.error('Login expired, please log in again');
      } else if (error.response?.status === 403) {
        message.error('No permission to access works list');
      } else if (error.response?.status === 500) {
        message.error('Server error, please try again later');
      } else {
        message.error('Failed to get works list, please check network connection');
      }
      
      // 设置空数据而不是模拟数据
      setVideoWorks([]);
      setTotalWorks(0);
    } finally {
      setWorksLoading(false);
    }
  };



  useEffect(() => {
    const initializePage = async () => {
      setLoading(true);
      await fetchSubscriptionInfo();
      setLoading(false);
    };

    initializePage();
  }, []);

  useEffect(() => {
    if (activeTab === 'works') {
      fetchVideoWorks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, currentPage]);

  // Tab切换处理
  const handleTabChange = (key: string) => {
    setActiveTab(key);
    // 更新URL hash，但不触发页面刷新
    window.history.pushState(null, '', `#${key}`);
  };

  // 作品操作函数
  const handlePreview = (work: VideoTask) => {
    setSelectedWork(work);
    setPreviewModal(true);
  };

  const handleDownload = async (work: VideoTask) => {
    if (!work.video_url) {
      message.error('Video file does not exist, cannot download');
      return;
    }

    try {
      message.loading('Preparing download...', 0.5);
      
      // 调用真实的下载API
      const response = await api.get(`/videos/download/${work.id}`, {
        responseType: 'blob'
      });
      
      // 创建下载链接
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `orange-ai-video-${work.id}-${work.prompt?.substring(0, 20) || 'generated'}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      message.success('Video download started');
    } catch (error: any) {
      console.error('下载失败:', error);
      if (error.response?.status === 404) {
        message.error('Video file does not exist, may have been deleted');
      } else if (error.response?.status === 403) {
        message.error('No permission to download this video');
      } else {
        message.error(error.response?.data?.detail || error.message || 'Video download failed, please try again');
      }
    }
  };

  const handleDelete = async (work: VideoTask) => {
    Modal.confirm({
      title: 'Confirm Delete',
      content: 'Are you sure you want to delete this video work? This action cannot be undone.',
      okText: 'Delete',
      cancelText: 'Cancel',
      okType: 'danger',
      onOk: async () => {
        setDeletingId(work.id);
        try {
          // 调用真实的删除API
          await api.delete(`/videos/tasks/${work.id}`);
          message.success('Work deleted successfully');
          
          // 从本地状态中移除已删除的作品
          setVideoWorks(prev => prev.filter(w => w.id !== work.id));
          setTotalWorks(prev => prev - 1);
        } catch (error: any) {
          console.error('删除作品失败:', error);
          if (error.response?.status === 404) {
            message.error('Work does not exist, may have been deleted');
          } else if (error.response?.status === 403) {
            message.error('No permission to delete this work');
          } else {
            message.error(error.response?.data?.detail || error.message || 'Failed to delete work, please try again');
          }
        } finally {
          setDeletingId(null);
        }
      },
    });
  };

  // 订阅管理函数
  const handleCancelSubscription = async () => {
    try {
      await api.post('/subscriptions/cancel');
      setSubscriptionInfo(prev => prev ? { ...prev, status: 'Cancelled' } : null);
      setCancelModalVisible(false);
      Modal.success({
        title: 'Subscription Cancelled',
        content: 'Your subscription has been successfully cancelled and will take effect at the end of the current billing cycle.',
      });
    } catch (error) {
      Modal.error({
        title: 'Cancellation Failed',
        content: 'An error occurred while cancelling subscription, please try again later or contact customer service.',
      });
    }
  };

  // 工具函数
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) {
      return `${seconds}s`;
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getActionMenu = (work: VideoTask) => ({
    items: [
      {
        key: 'preview',
        icon: <EyeOutlined />,
        label: 'Preview',
        onClick: () => handlePreview(work),
      },
      {
        key: 'download',
        icon: <DownloadOutlined />,
        label: 'Download',
        onClick: () => handleDownload(work),
      },
      {
        type: 'divider' as const,
      },
      {
        key: 'delete',
        icon: <DeleteOutlined />,
        label: 'Delete',
        danger: true,
        onClick: () => handleDelete(work),
      },
    ],
  });

  const getPlanTheme = (planName: string) => {
    const themes: Record<string, { color: string; bgColor: string; borderColor: string; name: string }> = {
      'Free': { color: '#8c8c8c', bgColor: 'rgba(140, 140, 140, 0.1)', borderColor: '#8c8c8c', name: 'Free Plan' },
      'Standard': { color: '#1890ff', bgColor: 'rgba(24, 144, 255, 0.1)', borderColor: '#1890ff', name: 'Standard Plan' },
      'Pro': { color: '#FF8C00', bgColor: 'rgba(255, 140, 0, 0.1)', borderColor: '#FF8C00', name: 'Professional Plan' },
      'Ultimate': { color: '#722ed1', bgColor: 'rgba(114, 46, 209, 0.1)', borderColor: '#722ed1', name: 'Ultimate Plan' }
    };
    return themes[planName] || themes['Free'];
  };

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string; icon: any }> = {
      'Active': { color: 'success', text: 'Active', icon: <CheckCircleOutlined /> },
      'Cancelled': { color: 'warning', text: 'Cancelled', icon: <ExclamationCircleOutlined /> },
      'Expired': { color: 'error', text: 'Expired', icon: <ClockCircleOutlined /> },
      'Suspended': { color: 'default', text: 'Suspended', icon: <ExclamationCircleOutlined /> },
      'Trial': { color: 'processing', text: 'Trial', icon: <StarOutlined /> }
    };
    const statusInfo = statusMap[status] || statusMap['Active'];
    return (
      <Tag color={statusInfo.color} icon={statusInfo.icon}>
        {statusInfo.text}
      </Tag>
    );
  };

  const getUsageProgress = () => {
    if (!subscriptionInfo) return { percent: 0, status: 'normal' as const };
    
    const { remaining_credits, total_credits, plan_name } = subscriptionInfo;
    
    if (plan_name === 'Free') {
      const usedCount = total_credits - remaining_credits;
      const percent = (usedCount / total_credits) * 100;
      return { percent, status: 'normal' as const };
    } else {
      const percent = ((total_credits - remaining_credits) / total_credits) * 100;
      return { 
        percent, 
        status: percent > 80 ? 'exception' as const : 'normal' as const 
      };
    }
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="profile-page">
          <div className="profile-loading">
            <Spin size="large" />
          </div>
        </div>
      </PageLayout>
    );
  }

  const planTheme = subscriptionInfo ? getPlanTheme(subscriptionInfo.plan_name) : getPlanTheme('Free');
  const usageProgress = getUsageProgress();

  // 基本信息标签页内容
  const ProfileTabContent = () => (
    <div className="profile-tab-content">
      <Card className="user-profile-card">
        <Row gutter={[24, 24]}>
          <Col xs={24} lg={8}>
            <div className="user-avatar-section">
              <Avatar
                size={120}
                icon={<UserOutlined />}
                style={{ 
                  backgroundColor: '#FF8C00',
                  marginBottom: 20 
                }}
              />
              <Title level={3} style={{ color: 'white', margin: '0 0 8px 0' }}>
                {authState.user?.fullName || 'User'}
              </Title>
              <Text style={{ color: '#cccccc', fontSize: 16 }}>
                {authState.user?.email || 'user@example.com'}
              </Text>
              <div style={{ marginTop: 16 }}>
                <Button icon={<EditOutlined />} style={{ borderColor: '#FF8C00', color: '#FF8C00' }}>
                  Edit Profile
                </Button>
              </div>
            </div>
          </Col>
          
          <Col xs={24} lg={16}>
            <div className="user-info-details">
              <Title level={4} style={{ color: 'white', marginBottom: 20 }}>
                Account Information
              </Title>
              
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12}>
                  <div className="info-item">
                    <MailOutlined style={{ color: '#FF8C00', marginRight: 8 }} />
                    <div>
                      <Text style={{ color: '#cccccc' }}>Email Address</Text>
                      <div>
                        <Text style={{ color: 'white', fontWeight: 'bold' }}>
                          {authState.user?.email || 'user@example.com'}
                        </Text>
                      </div>
                    </div>
                  </div>
                </Col>
                
                <Col xs={24} sm={12}>
                  <div className="info-item">
                    <CalendarOutlined style={{ color: '#FF8C00', marginRight: 8 }} />
                    <div>
                      <Text style={{ color: '#cccccc' }}>Registration Date</Text>
                      <div>
                        <Text style={{ color: 'white', fontWeight: 'bold' }}>
                          {(authState.user as any)?.createdAt ? 
                            new Date((authState.user as any).createdAt).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'long' 
                            }) : 
                            'January 2024'
                          }
                        </Text>
                      </div>
                    </div>
                  </div>
                </Col>
                
                <Col xs={24} sm={12}>
                  <div className="info-item">
                    <VideoCameraOutlined style={{ color: '#FF8C00', marginRight: 8 }} />
                    <div>
                      <Text style={{ color: '#cccccc' }}>Created Videos</Text>
                      <div>
                        <Text style={{ color: 'white', fontWeight: 'bold' }}>{videoWorks.length} videos</Text>
                      </div>
                    </div>
                  </div>
                </Col>
                
                <Col xs={24} sm={12}>
                  <div className="info-item">
                    <CrownOutlined style={{ color: '#FF8C00', marginRight: 8 }} />
                    <div>
                      <Text style={{ color: '#cccccc' }}>Current Plan</Text>
                      <div>
                        <Text style={{ color: 'white', fontWeight: 'bold' }}>
                          {subscriptionInfo?.plan_name || 'Free'}
                        </Text>
                      </div>
                    </div>
                  </div>
                </Col>
              </Row>
            </div>
          </Col>
        </Row>
      </Card>
    </div>
  );

  // 订阅管理标签页内容
  const SubscriptionTabContent = () => (
    <div className="subscription-tab-content">
      {/* 当前套餐卡片 */}
      <Card className="current-plan-card">
        <Row gutter={[32, 24]} align="middle">
          <Col xs={24} lg={16}>
            <div className="plan-info">
              <div className="plan-header">
                <div className="plan-badge" style={{ backgroundColor: planTheme.bgColor, borderColor: planTheme.color }}>
                  <CrownOutlined style={{ color: planTheme.color }} />
                  <span style={{ color: planTheme.color }}>{planTheme.name}</span>
                </div>
                {getStatusTag(subscriptionInfo?.status || 'Active')}
              </div>
              
              <Title level={3} className="plan-title">
                {subscriptionInfo?.plan_name || 'Free'} Plan
              </Title>
              
              <div className="plan-details">
                <Row gutter={[24, 12]}>
                  <Col xs={24} sm={12}>
                    <div className="detail-item">
                      <CalendarOutlined className="detail-icon" />
                      <div>
                        <Text className="detail-label">Subscription Date</Text>
                        <Text className="detail-value">{subscriptionInfo?.created_at || '2024-01-01'}</Text>
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} sm={12}>
                    <div className="detail-item">
                      <ClockCircleOutlined className="detail-icon" />
                      <div>
                        <Text className="detail-label">下次计费</Text>
                        <Text className="detail-value">
                          {subscriptionInfo?.next_billing_date || '无'}
                        </Text>
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>
            </div>
          </Col>
          
          <Col xs={24} lg={8}>
            <div className="usage-overview">
              <div className="usage-header">
                <ThunderboltOutlined className="usage-icon" />
                <Text className="usage-title">
                  {subscriptionInfo?.plan_name === 'Free' ? 'Usage Count' : 'Credits Usage'}
                </Text>
              </div>
              
              <div className="usage-stats">
                <div className="credits-display">
                  <span className="credits-value" style={{ color: planTheme.color }}>
                    {subscriptionInfo?.remaining_credits || 0}
                  </span>
                  <span className="credits-total">
                    / {subscriptionInfo?.total_credits || 0}
                  </span>
                </div>
                <Text className="credits-label">
                  {subscriptionInfo?.plan_name === 'Free' ? 'Remaining Uses' : 'Remaining Credits'}
                </Text>
              </div>
              
              <Progress
                percent={usageProgress.percent}
                status={usageProgress.status}
                strokeColor={planTheme.color}
                trailColor="rgba(255, 255, 255, 0.1)"
                showInfo={false}
                className="usage-progress"
              />
              
              <div className="usage-summary">
                <Text className="summary-text">
                  Used this month {subscriptionInfo?.used_credits || 0} 
                  {subscriptionInfo?.plan_name === 'Free' ? ' times' : ' credits'}
                </Text>
              </div>
            </div>
          </Col>
        </Row>
        
        <div className="plan-actions">
          <Space size="middle">
            <Button 
              type="primary" 
              icon={<UpOutlined />}
              onClick={() => {
                const pricingSection = document.getElementById('pricing-section');
                if (pricingSection) {
                  window.scrollTo(0, 0);
                  navigate('/#pricing-section');
                } else {
                  navigate('/');
                }
              }}
              className="upgrade-btn"
            >
              Upgrade Plan
            </Button>
            <Button 
              icon={<CreditCardOutlined />}
              onClick={() => navigate('/billing')}
              className="billing-btn"
            >
              View Billing
            </Button>
            <Button 
              icon={<SettingOutlined />}
              onClick={() => setCancelModalVisible(true)}
              className="manage-btn"
              danger={subscriptionInfo?.status === 'Active'}
            >
              {subscriptionInfo?.status === 'Active' ? 'Cancel Subscription' : 'Manage Subscription'}
            </Button>
          </Space>
        </div>
      </Card>

      {/* 使用统计卡片 */}
      <Row gutter={[24, 24]} className="stats-section">
        <Col xs={24} sm={8}>
          <Card className="usage-card">
            <Statistic
              title="Videos Generated This Month"
              value={Math.floor((subscriptionInfo?.used_credits || 0) / 30)}
              prefix={<TrophyOutlined />}
              valueStyle={{ color: '#FF8C00' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="usage-card">
            <Statistic
              title="Total Credits Used"
              value={subscriptionInfo?.monthly_usage || 0}
              prefix={<ThunderboltOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="usage-card">
            <Statistic
              title="Subscription Days"
              value={Math.floor((Date.now() - new Date(subscriptionInfo?.created_at || '2024-01-01').getTime()) / (1000 * 60 * 60 * 24))}
              prefix={<CalendarOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 状态提醒 */}
      {subscriptionInfo?.status === 'Cancelled' && (
        <Alert
          type="warning"
          showIcon
          icon={<ExclamationCircleOutlined />}
          message="Subscription Cancelled"
          description={`Your subscription will expire on ${subscriptionInfo.expires_at}, after which it will revert to the free version.`}
          action={
            <Button 
              size="small" 
              type="primary" 
              onClick={() => {
                const pricingSection = document.getElementById('pricing-section');
                if (pricingSection) {
                  window.scrollTo(0, 0);
                  navigate('/#pricing-section');
                } else {
                  navigate('/');
                }
              }}
            >
              Resubscribe
            </Button>
          }
          className="status-alert"
        />
      )}

      {subscriptionInfo?.status === 'Expired' && (
        <Alert
          type="error"
          showIcon
          icon={<ClockCircleOutlined />}
          message="Subscription Expired"
          description="Your subscription has expired. Please renew to continue using premium features."
          action={
            <Button 
              size="small" 
              type="primary" 
              onClick={() => {
                const pricingSection = document.getElementById('pricing-section');
                if (pricingSection) {
                  window.scrollTo(0, 0);
                  navigate('/#pricing-section');
                } else {
                  navigate('/');
                }
              }}
            >
              Renew Now
            </Button>
          }
          className="status-alert"
        />
      )}

      {subscriptionInfo?.plan_name !== 'Ultimate' && usageProgress.percent > 70 && (
        <Card className="upgrade-suggestion">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} md={16}>
              <div className="upgrade-content">
                <Title level={4} className="upgrade-title">
                  💡 Upgrade Suggestion
                </Title>
                <Paragraph className="upgrade-description">
                  Your credit usage is high. Upgrading to a higher-tier plan will give you more credits and priority processing privileges.
                </Paragraph>
              </div>
            </Col>
            <Col xs={24} md={8}>
              <Button 
                type="primary" 
                block
                icon={<UpOutlined />}
                onClick={() => {
                  const pricingSection = document.getElementById('pricing-section');
                  if (pricingSection) {
                    window.scrollTo(0, 0);
                    navigate('/#pricing-section');
                  } else {
                    navigate('/');
                  }
                }}
                className="upgrade-cta-btn"
              >
                View Upgrade Options
              </Button>
            </Col>
          </Row>
        </Card>
      )}
    </div>
  );

  // 我的作品标签页内容
  const WorksTabContent = () => (
    <div className="works-tab-content">
      <div className="works-header">
        <div className="works-title">
          <TrophyOutlined style={{ color: '#FF8C00', marginRight: 8, fontSize: 20 }} />
          <Title level={3} style={{ color: 'white', margin: 0 }}>
            My Works
          </Title>
          <Text style={{ color: '#cccccc', marginLeft: 16 }}>
            {totalWorks} works total
          </Text>
        </div>
        <Button 
          type="primary"
          style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
          onClick={() => navigate('/workspace')}
        >
          Create New Work
        </Button>
      </div>

      <div className="works-gallery">
        {worksLoading ? (
          <div className="works-loading">
            <Spin size="large" />
          </div>
        ) : videoWorks.length > 0 ? (
          <>
            <Row gutter={[16, 16]}>
              {videoWorks.map((work) => (
                <Col xs={24} sm={12} md={8} lg={6} key={work.id}>
                  <Card
                    className="work-card"
                    hoverable
                    cover={
                      <div className="work-cover">
                        {work.thumbnail_url ? (
                          <Image
                            src={work.thumbnail_url}
                            alt={work.prompt ? work.prompt.substring(0, 50) : 'Video thumbnail'}
                            preview={false}
                            style={{ 
                              width: '100%', 
                              height: 160, 
                              objectFit: 'cover' 
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '100%',
                            height: 160,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#404040',
                          }}>
                            <VideoCameraOutlined style={{ fontSize: 32, color: '#8c8c8c' }} />
                          </div>
                        )}
                        
                        <div className="work-overlay" onClick={() => handlePreview(work)}>
                          <Button
                            type="primary"
                            icon={<PlayCircleOutlined />}
                            size="large"
                            style={{ 
                              backgroundColor: 'rgba(255, 140, 0, 0.9)',
                              borderColor: '#FF8C00'
                            }}
                          >
                            Preview
                          </Button>
                        </div>
                        
                        <div className="work-duration">
                          {formatDuration(work.video_duration || work.duration || 0)}
                        </div>
                      </div>
                    }
                    actions={[
                      <Button
                        key="preview"
                        type="text"
                        icon={<EyeOutlined />}
                        onClick={() => handlePreview(work)}
                        style={{ color: '#FF8C00' }}
                      >
                        预览
                      </Button>,
                      <Button
                        key="download"
                        type="text"
                        icon={<DownloadOutlined />}
                        onClick={() => handleDownload(work)}
                        style={{ color: '#1890ff' }}
                      >
                        Download
                      </Button>,
                      <Dropdown
                        key="more"
                        menu={getActionMenu(work)}
                        trigger={['click']}
                        placement="bottomRight"
                      >
                        <Button
                          type="text"
                          icon={<MoreOutlined />}
                          style={{ color: '#8c8c8c' }}
                          loading={deletingId === work.id}
                        />
                      </Dropdown>
                    ]}
                  >
                    <Card.Meta
                      title={
                        <Text 
                          ellipsis={{ tooltip: work.prompt }} 
                          style={{ color: 'white' }}
                        >
                          {work.prompt ? work.prompt.substring(0, 30) + '...' : 'Untitled'}
                        </Text>
                      }
                      description={
                        <div style={{ color: '#cccccc' }}>
                          <div>
                            <Text style={{ color: '#cccccc', fontSize: 12 }}>
                              {work.resolution} • {work.model}
                            </Text>
                          </div>
                          <div>
                            <Text style={{ color: '#8c8c8c', fontSize: 12 }}>
                              {new Date(work.created_at).toLocaleDateString()} • {formatFileSize(work.file_size || 0)}
                            </Text>
                          </div>
                        </div>
                      }
                    />
                  </Card>
                </Col>
              ))}
            </Row>
            
            {totalWorks > pageSize && (
              <div style={{ textAlign: 'center', marginTop: 32 }}>
                <Pagination
                  current={currentPage}
                  total={totalWorks}
                  pageSize={pageSize}
                  onChange={setCurrentPage}
                  showSizeChanger={false}
                  showQuickJumper
                  showTotal={(total, range) => 
                    `${range[0]}-${range[1]} of ${total} items`
                  }
                  style={{ color: '#cccccc' }}
                />
              </div>
            )}
          </>
        ) : (
          <Empty
            image={<VideoCameraOutlined style={{ fontSize: 64, color: '#404040' }} />}
            description={
              <div>
                <Title level={4} style={{ color: '#8c8c8c' }}>
                  No Works Yet
                </Title>
                <Text style={{ color: '#666666' }}>
                  Start creating your first AI video
                </Text>
              </div>
            }
          >
            <Button 
              type="primary" 
              onClick={() => navigate('/workspace')}
              style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
            >
              Start Creating
            </Button>
          </Empty>
        )}
      </div>
    </div>
  );

  return (
    <PageLayout>
      <div className="profile-page">
        <div className="profile-container">
          <Row gutter={32} style={{ height: '100%' }}>
            {/* 左侧面板 */}
            <Col xs={24} lg={8} style={{ marginBottom: 24 }}>
              <Space direction="vertical" size="large" style={{ width: '100%' }}>
                {/* 个人信息面板 */}
                <Card className="info-panel user-info-panel">
                  <div className="panel-header">
                    <UserOutlined className="panel-icon" />
                    <Title level={4} style={{ color: 'white', margin: 0 }}>Personal Info</Title>
                  </div>
                  <div className="user-profile-section">
                    <Avatar
                      size={80}
                      icon={<UserOutlined />}
                      style={{ 
                        backgroundColor: '#FF8C00',
                        marginBottom: 16 
                      }}
                    />
                    <Title level={4} style={{ color: 'white', margin: '0 0 8px 0' }}>
                      {authState.user?.fullName || 'User'}
                </Title>
                    <Text style={{ color: '#cccccc', fontSize: 14 }}>
                      {authState.user?.email || 'user@example.com'}
                </Text>
                    <div style={{ marginTop: 16 }}>
                      <Row gutter={[12, 12]}>
                        <Col span={12}>
                          <div className="stat-item">
                            <Text style={{ color: '#8c8c8c', fontSize: 12 }}>注册时间</Text>
                            <Text style={{ color: 'white', fontSize: 13, fontWeight: 'bold' }}>
                              {(authState.user as any)?.createdAt ? 
                                new Date((authState.user as any).createdAt).toLocaleDateString('zh-CN', { 
                                  year: 'numeric', 
                                  month: 'long' 
                                }) : 
                                '2024年1月'
                              }
                            </Text>
              </div>
                        </Col>
                        <Col span={12}>
                          <div className="stat-item">
                            <Text style={{ color: '#8c8c8c', fontSize: 12 }}>Created Videos</Text>
                            <Text style={{ color: 'white', fontSize: 13, fontWeight: 'bold' }}>{videoWorks.length} videos</Text>
            </div>
                        </Col>
                      </Row>
          </div>
                  </div>
                </Card>

                {/* 订阅信息面板 */}
                <Card className="info-panel subscription-info-panel">
                  <div className="panel-header">
                    <CrownOutlined className="panel-icon" />
                    <Title level={4} style={{ color: 'white', margin: 0 }}>Subscription Info</Title>
                  </div>
                  <div className="subscription-content">
                    <div className="plan-info-compact">
                      <div className="plan-badge-compact" style={{ backgroundColor: planTheme.bgColor, borderColor: planTheme.color }}>
                        <span style={{ color: planTheme.color, fontWeight: 'bold' }}>{planTheme.name}</span>
                      </div>
                      {getStatusTag(subscriptionInfo?.status || 'Active')}
                    </div>
                    
                    <div className="usage-overview-compact">
                      <div className="usage-header-compact">
                        <ThunderboltOutlined style={{ color: '#FF8C00' }} />
                        <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
                          {subscriptionInfo?.remaining_credits || 0}
                        </Text>
                        <Text style={{ color: '#8c8c8c', fontSize: 12 }}>Credits Balance</Text>
                      </div>
                      
                      <Progress
                        percent={usageProgress.percent}
                        status={usageProgress.status}
                        strokeColor="#FF8C00"
                        trailColor="rgba(255, 255, 255, 0.1)"
                        size="small"
                        style={{ marginTop: 8 }}
                      />
                      
                      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                        <Text style={{ color: '#8c8c8c', fontSize: 12 }}>
                          已用: {subscriptionInfo?.used_credits || 0}
                        </Text>
                        <Text style={{ color: '#8c8c8c', fontSize: 12 }}>
                          总共: {subscriptionInfo?.total_credits || 0}
                        </Text>
                      </div>
                    </div>

                    <div className="subscription-actions">
                      <Button 
                        type="primary" 
                        icon={<UpOutlined />}
                        block
                        onClick={() => navigate('/#pricing-section')}
                        style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00', marginBottom: 8 }}
                      >
                        Upgrade Plan
                      </Button>
                      <Button 
                        icon={<SettingOutlined />}
                        block
                        onClick={() => setCancelModalVisible(true)}
                        danger={subscriptionInfo?.status === 'Active'}
                      >
                        {subscriptionInfo?.status === 'Active' ? 'Cancel Subscription' : 'Manage Subscription'}
                      </Button>
                    </div>
                  </div>
                </Card>


              </Space>
            </Col>

            {/* 右侧作品展示区 */}
            <Col xs={24} lg={16}>
              <Card className="works-gallery-container">
                <div className="works-header-simple">
                  <div className="works-title-simple">
                    <TrophyOutlined style={{ color: '#FF8C00', marginRight: 8, fontSize: 18 }} />
                    <Title level={3} style={{ color: 'white', margin: 0 }}>
                      My Works
                    </Title>
                                          <Text style={{ color: '#8c8c8c', marginLeft: 12, fontSize: 14 }}>
                        {totalWorks} works total
                      </Text>
                  </div>
                  <Button 
                    type="primary"
                    icon={<VideoCameraOutlined />}
                    onClick={() => navigate('/workspace')}
                    style={{ 
                      backgroundColor: '#FF8C00', 
                      borderColor: '#FF8C00',
                      fontWeight: 'bold'
                    }}
                  >
                    Create New Video
                  </Button>
                </div>

                <div className="works-gallery-content">
                  {worksLoading ? (
                    <div className="works-loading" style={{ textAlign: 'center', padding: '60px 0' }}>
                      <Spin size="large" />
                    </div>
                  ) : videoWorks.length > 0 ? (
                    <>
                      <div className="works-masonry-grid">
                        {videoWorks.map((work) => (
                          <Card
                            key={work.id}
                            className="work-card-compact"
                            hoverable
                            cover={
                              <div className="work-cover-compact">
                                {work.thumbnail_url ? (
                                  <Image
                                    src={work.thumbnail_url}
                                    alt={work.prompt ? work.prompt.substring(0, 50) : 'Video thumbnail'}
                                    preview={false}
                                    style={{ 
                                      width: '100%', 
                                      height: 'auto',
                                      aspectRatio: '16/9',
                                      objectFit: 'cover' 
                                    }}
                                  />
                                ) : (
                                  <div style={{
                                    width: '100%',
                                    aspectRatio: '16/9',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: '#404040',
                                  }}>
                                    <VideoCameraOutlined style={{ fontSize: 28, color: '#8c8c8c' }} />
                                  </div>
                                )}
                                
                                <div className="work-overlay-compact" onClick={() => handlePreview(work)}>
                                  <Button
                                    type="primary"
                                    icon={<PlayCircleOutlined />}
                                    style={{ 
                                      backgroundColor: 'rgba(255, 140, 0, 0.9)',
                                      borderColor: '#FF8C00'
                                    }}
                                  >
                                    Preview
                                  </Button>
                                </div>
                                
                                <div className="work-duration-compact">
                                  {formatDuration(work.video_duration || work.duration || 0)}
                                </div>
                              </div>
                            }
                            actions={[
                              <Button
                                key="preview"
                                type="text"
                                icon={<EyeOutlined />}
                                onClick={() => handlePreview(work)}
                                style={{ color: '#FF8C00' }}
                              >
                                Preview
                              </Button>,
                              <Button
                                key="download"
                                type="text"
                                icon={<DownloadOutlined />}
                                onClick={() => handleDownload(work)}
                                style={{ color: '#1890ff' }}
                              >
                                Download
                              </Button>,
                              <Dropdown
                                key="more"
                                menu={getActionMenu(work)}
                                trigger={['click']}
                                placement="bottomRight"
                              >
                                <Button
                                  type="text"
                                  icon={<MoreOutlined />}
                                  style={{ color: '#8c8c8c' }}
                                  loading={deletingId === work.id}
                                />
                              </Dropdown>
                            ]}
                          >
                            <Card.Meta
                              title={
                                <Text 
                                  ellipsis={{ tooltip: work.prompt }} 
                                  style={{ color: 'white', fontSize: 14 }}
                                >
                                  {work.prompt ? work.prompt.substring(0, 25) + '...' : 'Untitled'}
                                </Text>
                              }
                              description={
                                <div style={{ color: '#cccccc' }}>
                                  <div>
                                    <Text style={{ color: '#cccccc', fontSize: 11 }}>
                                      {work.resolution} • {work.model}
                                    </Text>
                                  </div>
                                  <div>
                                    <Text style={{ color: '#8c8c8c', fontSize: 11 }}>
                                      {new Date(work.created_at).toLocaleDateString()}
                                    </Text>
                                  </div>
                                </div>
                              }
                            />
                          </Card>
                        ))}
                      </div>
                      
                      {totalWorks > pageSize && (
                        <div style={{ textAlign: 'center', marginTop: 24 }}>
                          <Pagination
                            current={currentPage}
                            total={totalWorks}
                            pageSize={pageSize}
                            onChange={setCurrentPage}
                            showSizeChanger={false}
                            showQuickJumper
                            showTotal={(total, range) => 
                              `${range[0]}-${range[1]} of ${total} items`
                            }
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <Empty
                      image={<VideoCameraOutlined style={{ fontSize: 48, color: '#404040' }} />}
                      description={
                        <div>
                          <Title level={4} style={{ color: '#8c8c8c' }}>
                            No Works Yet
                          </Title>
                          <Text style={{ color: '#666666' }}>
                            Start creating your first AI video
                          </Text>
                        </div>
                      }
                    >
                      <Button 
                        type="primary" 
                        icon={<VideoCameraOutlined />}
                        onClick={() => navigate('/workspace')}
                        style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
                      >
                        Start Creating
                      </Button>
                    </Empty>
                  )}
                </div>
              </Card>
            </Col>
          </Row>

          {/* 视频预览Modal */}
          <Modal
            title="Video Preview"
            open={previewModal}
            onCancel={() => setPreviewModal(false)}
            footer={[
              <Button key="download" icon={<DownloadOutlined />} onClick={() => selectedWork && handleDownload(selectedWork)}>
                Download
              </Button>,
              <Button key="close" onClick={() => setPreviewModal(false)}>
                Close
              </Button>
            ]}
            width={800}
            style={{ top: 20 }}
          >
            {selectedWork && (
              <div>
                <VideoPlayer
                  src={selectedWork.video_url || ''}
                  poster={selectedWork.thumbnail_url}
                  autoPlay={false}
                />
                <div style={{ marginTop: 16, padding: '16px 0', borderTop: '1px solid #404040' }}>
                  <Text strong style={{ color: 'white', fontSize: 16 }}>
                    {selectedWork.prompt}
                  </Text>
                  <div style={{ marginTop: 8 }}>
                    <Space split={<Divider type="vertical" />}>
                      <Text style={{ color: '#cccccc' }}>
                        Resolution: {selectedWork.resolution}
                      </Text>
                      <Text style={{ color: '#cccccc' }}>
                        Duration: {formatDuration(selectedWork.video_duration || selectedWork.duration || 0)}
                      </Text>
                      <Text style={{ color: '#cccccc' }}>
                        大小: {formatFileSize(selectedWork.file_size || 0)}
                      </Text>
                    </Space>
                  </div>
                  {selectedWork.camera_movements && selectedWork.camera_movements.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <Text style={{ color: '#cccccc' }}>Camera Movements: </Text>
                      {selectedWork.camera_movements.map((movement, index) => (
                        <Tag key={index} style={{ marginLeft: 4 }}>{movement}</Tag>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Modal>

          {/* 取消订阅Modal */}
          <Modal
            title="Confirm Subscription Cancellation"
            open={cancelModalVisible}
            onCancel={() => setCancelModalVisible(false)}
            onOk={handleCancelSubscription}
            okText="Confirm Cancellation"
            cancelText="Keep Subscription"
            okType="danger"
            className="cancel-modal"
          >
            <div className="cancel-warning">
              <ExclamationCircleOutlined className="warning-icon" />
              <div>
                <Paragraph>
                  <strong>The following changes will occur after cancelling your subscription:</strong>
                </Paragraph>
                <ul>
                  <li>You will lose access to premium features after the current billing cycle ends</li>
                  <li>Credit balance will be cleared and cannot be refunded</li>
                  <li>Downloaded videos will contain watermarks</li>
                  <li>You will lose priority queue processing privileges</li>
                </ul>
                <Paragraph style={{ marginTop: 16 }}>
                  Are you sure you want to cancel your subscription?
                </Paragraph>
              </div>
            </div>
          </Modal>
        </div>
      </div>
    </PageLayout>
  );
};

export default ProfilePage;
