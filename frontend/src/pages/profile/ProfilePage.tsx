import React, { useState, useEffect } from 'react';
import { Card, Typography, Avatar, Space, Divider, Row, Col, Button, Progress, Tag, Empty, Spin, Image, Modal, message, Dropdown, Pagination, Tabs, Statistic, Alert } from 'antd';
import { UserOutlined, CrownOutlined, PlayCircleOutlined, DownloadOutlined, VideoCameraOutlined, CalendarOutlined, TrophyOutlined, EyeOutlined, DeleteOutlined, MoreOutlined, ThunderboltOutlined, StarOutlined, ExclamationCircleOutlined, ClockCircleOutlined, UpOutlined, SettingOutlined, CreditCardOutlined, CheckCircleOutlined, EditOutlined, MailOutlined } from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import VideoPlayer from '../../components/video/VideoPlayer';
import { VideoService } from '../../services/videoService';
import { VideoTask, TaskStatus } from '../../types/video';
import api from '../../services/api';
import { useNavigate, useLocation } from 'react-router-dom';
import { updateSubscription } from '../../store/subscriptionSlice';
import { SubscriptionTier, SubscriptionStatus } from '../../types/subscription';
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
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
  
  const pageSize = 8;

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
      
      // 🔥 同步更新Redux状态
      dispatch(updateSubscription({
        currentTier: backendData.current_tier as SubscriptionTier || SubscriptionTier.FREE,
        status: backendData.current_status as SubscriptionStatus || SubscriptionStatus.ACTIVE,
        remainingCredits: backendData.remaining_credits || 0,
        totalCredits: backendData.total_credits || 0,
        loading: false
      }));
      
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
    console.log('🎬 开始获取视频作品列表...');
    console.log('📋 认证状态:', authState);
    console.log('🔑 Token:', localStorage.getItem('accessToken'));
    
    setWorksLoading(true);
    try {
      // 🔥 修改为使用与工作台页面相同的API端点
      const page = currentPage;
      const per_page = pageSize;
      console.log('📊 请求参数:', { page, per_page, status_filter: 'Success' });
      
      const response = await api.get('/videos/tasks', {
        params: { 
          page, 
          per_page,
          status_filter: 'Success'  // 🔥 修复状态参数：使用正确的枚举值"Success"
        }
      });
      
      console.log('✅ API响应成功:', response);
      console.log('📊 响应数据结构:', response.data);
      
      // 🔥 使用与工作台页面相同的数据结构处理
      if (response.data && response.data.tasks) {
        console.log('📝 任务列表长度:', response.data.tasks.length);
        setVideoWorks(response.data.tasks);
        setTotalWorks(response.data.total || response.data.tasks.length);
      } else {
        console.warn('⚠️ 未找到tasks字段:', response.data);
        setVideoWorks([]);
        setTotalWorks(0);
      }
    } catch (error: any) {
      console.error('❌ 获取作品列表失败:', error);
      console.error('❌ 错误详情:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        headers: error.response?.headers
      });
      
      // 显示具体的错误信息给用户
      if (error.response?.status === 401) {
        console.error('🔓 认证失败，可能token已过期');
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

  // 页面初始化
  useEffect(() => {
    const initializePage = async () => {
      setLoading(true);
      try {
        // 🔥 并行获取订阅信息和视频作品列表
        await Promise.all([
          fetchSubscriptionInfo(),
          fetchVideoWorks()
        ]);
      } catch (error) {
        console.error('页面初始化失败:', error);
      } finally {
        setLoading(false);
      }
    };

    initializePage();
  }, []);

  // 分页变化时重新获取视频列表
  useEffect(() => {
    if (currentPage > 1) {
      fetchVideoWorks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // 作品操作函数
  const handlePreview = (work: VideoTask) => {
    setSelectedWork(work);
    setPreviewModal(true);
  };

  const handleDownload = async (work: VideoTask) => {
    if (!work.video_url) {
      message.error(t('profile.downloadError'));
      return;
    }

    try {
      message.loading(t('profile.downloadPreparing'), 0.5);

      // 🔥 直接使用video_url下载，不再调用API，并处理@符号
      const processedUrl = VideoService.processVideoUrl(work.video_url);
      const link = document.createElement('a');
      link.href = processedUrl;
      link.download = `orange-ai-video-${work.id}-${work.prompt?.substring(0, 20) || 'generated'}.mp4`;
      link.target = '_blank'; // 在新窗口打开，支持跨域下载
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      message.success(t('profile.downloadSuccess'));
    } catch (error: any) {
      console.error('下载失败:', error);
      message.error(error.message || t('profile.downloadError'));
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
          message.success(t('profile.deleteSuccess'));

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
            message.error(error.response?.data?.detail || error.message || t('profile.deleteError'));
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
        title: t('profile.cancelSuccess'),
        content: t('profile.cancelSuccessContent'),
      });
    } catch (error) {
      Modal.error({
        title: 'Cancellation Failed',
        content: t('profile.cancelError'),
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
      'Free': { color: '#8c8c8c', bgColor: 'rgba(140, 140, 140, 0.1)', borderColor: '#8c8c8c', name: t('profile.freePlan') },
      'Standard': { color: '#1890ff', bgColor: 'rgba(24, 144, 255, 0.1)', borderColor: '#1890ff', name: t('profile.standardPlan') },
      'Pro': { color: '#FF8C00', bgColor: 'rgba(255, 140, 0, 0.1)', borderColor: '#FF8C00', name: t('profile.professionalPlan') },
      'Ultimate': { color: '#722ed1', bgColor: 'rgba(114, 46, 209, 0.1)', borderColor: '#722ed1', name: t('profile.ultimatePlan') }
    };
    return themes[planName] || themes['Free'];
  };

  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string; icon: any }> = {
      'Active': { color: 'success', text: t('profile.active'), icon: <CheckCircleOutlined /> },
      'Cancelled': { color: 'warning', text: t('profile.cancelled'), icon: <ExclamationCircleOutlined /> },
      'Expired': { color: 'error', text: t('profile.expired'), icon: <ClockCircleOutlined /> },
      'Suspended': { color: 'default', text: t('profile.suspended'), icon: <ExclamationCircleOutlined /> },
      'Trial': { color: 'processing', text: t('profile.trial'), icon: <StarOutlined /> }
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
                    <Title level={4} style={{ color: 'white', margin: 0 }}>{t('profile.personalInfo')}</Title>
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
                            <Text style={{ color: '#8c8c8c', fontSize: 12 }}>{t('profile.memberSince')}</Text>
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
                            <Text style={{ color: '#8c8c8c', fontSize: 12 }}>{t('profile.createdVideos')}</Text>
                            <Text style={{ color: 'white', fontSize: 13, fontWeight: 'bold' }}>{videoWorks.length} {t('profile.videos')}</Text>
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
                    <Title level={4} style={{ color: 'white', margin: 0 }}>{t('profile.subscriptionInfo')}</Title>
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
                        <Text style={{ color: '#8c8c8c', fontSize: 12 }}>{t('profile.creditsRemaining')}</Text>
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
                          {t('profile.creditsUsed')}: {subscriptionInfo?.used_credits || 0}
                        </Text>
                        <Text style={{ color: '#8c8c8c', fontSize: 12 }}>
                          {t('profile.total')}: {subscriptionInfo?.total_credits || 0}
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
                        {t('profile.upgradePlan')}
                      </Button>
                      <Button
                        icon={<SettingOutlined />}
                        block
                        onClick={() => setCancelModalVisible(true)}
                        danger={subscriptionInfo?.status === 'Active'}
                      >
                        {subscriptionInfo?.status === 'Active' ? t('profile.cancelSubscription') : t('profile.managePlan')}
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
                      {t('profile.myVideos')}
                    </Title>
                                          <Text style={{ color: '#8c8c8c', marginLeft: 12, fontSize: 14 }}>
                        {totalWorks} {t('profile.totalVideos')}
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
                    {t('profile.createVideo')}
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
                                    src={VideoService.processThumbnailUrl(work.thumbnail_url)}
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
                              t('profile.paginationTotal', { start: range[0], end: range[1], total })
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
                            {t('profile.noVideos')}
                          </Title>
                          <Text style={{ color: '#666666' }}>
                            {t('profile.startCreating')}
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
                        {t('profile.createVideo')}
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
                  src={VideoService.processVideoUrl(selectedWork.video_url)}
                  poster={VideoService.processThumbnailUrl(selectedWork.thumbnail_url)}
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
            title={t('profile.cancelConfirmTitle')}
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
                  {t('profile.cancelConfirmContent')}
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
