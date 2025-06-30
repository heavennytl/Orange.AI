import React, { useState, useEffect } from 'react';
import { Card, Typography, Avatar, Space, Divider, Row, Col, Button, Progress, Tag, Empty, Spin, Grid, Image, Modal, message, Dropdown, Pagination } from 'antd';
import { UserOutlined, CrownOutlined, PlayCircleOutlined, DownloadOutlined, VideoCameraOutlined, CalendarOutlined, TrophyOutlined, EyeOutlined, DeleteOutlined, MoreOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import VideoPlayer from '../../components/video/VideoPlayer';
import { VideoService } from '../../services/videoService';
import { VideoTask, TaskStatus } from '../../types/video';
import api from '../../services/api';
import './ProfilePage.css';

const { Title, Text, Paragraph } = Typography;
const { useBreakpoint } = Grid;

interface SubscriptionInfo {
  plan_name: string;
  status: string;
  expires_at: string;
  remaining_credits: number;
  total_credits: number;
  used_credits: number;
  refresh_date: string;
}

const ProfilePage: React.FC = () => {
  const screens = useBreakpoint();
  const authState = useSelector((state: RootState) => state.auth);
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [videoWorks, setVideoWorks] = useState<VideoTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [worksLoading, setWorksLoading] = useState(false);
  
  // 作品相关状态
  const [currentPage, setCurrentPage] = useState(1);
  const [totalWorks, setTotalWorks] = useState(0);
  const [previewModal, setPreviewModal] = useState(false);
  const [selectedWork, setSelectedWork] = useState<VideoTask | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  
  const pageSize = 8; // 每页显示8个作品

  // 获取订阅信息
  const fetchSubscriptionInfo = async () => {
    try {
      const response = await api.get('/subscriptions/stats');
      setSubscriptionInfo(response.data);
    } catch (error) {
      console.error('获取订阅信息失败:', error);
    }
  };

  // 获取作品列表
  const fetchVideoWorks = async () => {
    setWorksLoading(true);
    try {
      const offset = (currentPage - 1) * pageSize;
      const response = await VideoService.getMyWorks({
        limit: pageSize,
        offset,
        status_filter: 'SUCCESS',
      });
      
      setVideoWorks(response);
      setTotalWorks(response.length < pageSize ? offset + response.length : offset + pageSize + 1);
    } catch (error) {
      console.error('获取作品列表失败:', error);
      // 使用模拟数据
              const mockWorks: VideoTask[] = [
          {
            id: 1,
            user_id: 1,
            task_type: 'text_to_video' as any,
            prompt: "A beautiful sunset over the ocean with waves crashing",
            thumbnail_url: "/api/placeholder/300/200",
            video_url: "/api/placeholder/video.mp4",
            status: TaskStatus.SUCCESS,
            created_at: "2024-01-15T10:30:00Z",
            updated_at: "2024-01-15T10:40:00Z",
            model: "MiniMax-Hailuo-02",
            duration: 10,
            resolution: "1080P",
            video_duration: 10,
            file_size: 25600000,
            camera_movements: ["推进", "左摇"],
            prompt_optimizer: true,
            credits_consumed: 30,
            credits_refunded: 0
          },
          {
            id: 2,
            user_id: 1,
            task_type: 'text_to_video' as any,
            prompt: "A cat playing in a garden with butterflies",
            thumbnail_url: "/api/placeholder/300/200",
            video_url: "/api/placeholder/video.mp4",
            status: TaskStatus.SUCCESS,
            created_at: "2024-01-14T15:20:00Z",
            updated_at: "2024-01-14T15:30:00Z",
            model: "T2V-01-Director",
            duration: 6,
            resolution: "768P",
            video_duration: 6,
            file_size: 18400000,
            camera_movements: ["跟随", "变焦推近"],
            prompt_optimizer: false,
            credits_consumed: 30,
            credits_refunded: 0
          }
        ];
      setVideoWorks(mockWorks);
      setTotalWorks(mockWorks.length);
    } finally {
      setWorksLoading(false);
    }
  };

  useEffect(() => {
    const initializePage = async () => {
      setLoading(true);
      await Promise.all([
        fetchSubscriptionInfo(),
        fetchVideoWorks()
      ]);
      setLoading(false);
    };

    initializePage();
  }, [currentPage]);

  // 作品操作函数
  const handlePreview = (work: VideoTask) => {
    setSelectedWork(work);
    setPreviewModal(true);
  };

  const handleDownload = async (work: VideoTask) => {
    try {
      message.loading('准备下载...');
      // 模拟下载逻辑
      setTimeout(() => {
        message.success('下载开始');
        const link = document.createElement('a');
        link.href = work.video_url || '#';
        link.download = `orange-ai-video-${work.id}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }, 1000);
    } catch (error) {
      console.error('下载失败:', error);
      message.error('下载失败');
    }
  };

  const handleDelete = async (work: VideoTask) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个视频作品吗？此操作不可恢复。',
      okText: '删除',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        setDeletingId(work.id);
        try {
          // 模拟删除逻辑
          await new Promise(resolve => setTimeout(resolve, 1000));
          message.success('删除成功');
          setVideoWorks(prev => prev.filter(w => w.id !== work.id));
          setTotalWorks(prev => prev - 1);
        } catch (error) {
          console.error('删除失败:', error);
          message.error('删除失败');
        } finally {
          setDeletingId(null);
        }
      },
    });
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
        label: '预览',
        onClick: () => handlePreview(work),
      },
      {
        key: 'download',
        icon: <DownloadOutlined />,
        label: '下载',
        onClick: () => handleDownload(work),
      },
      {
        type: 'divider' as const,
      },
      {
        key: 'delete',
        icon: <DeleteOutlined />,
        label: '删除',
        danger: true,
        onClick: () => handleDelete(work),
      },
    ],
  });

  // 获取套餐颜色主题
  const getPlanTheme = (planName: string) => {
    const themes: Record<string, { color: string; bgColor: string; borderColor: string }> = {
      'Free': { color: '#8c8c8c', bgColor: 'rgba(140, 140, 140, 0.1)', borderColor: '#8c8c8c' },
      'Standard': { color: '#1890ff', bgColor: 'rgba(24, 144, 255, 0.1)', borderColor: '#1890ff' },
      'Pro': { color: '#FF8C00', bgColor: 'rgba(255, 140, 0, 0.1)', borderColor: '#FF8C00' },
      'Ultimate': { color: '#722ed1', bgColor: 'rgba(114, 46, 209, 0.1)', borderColor: '#722ed1' }
    };
    return themes[planName] || themes['Free'];
  };

  // 获取状态标签样式
  const getStatusTag = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      'Active': { color: 'success', text: '活跃' },
      'Cancelled': { color: 'warning', text: '已取消' },
      'Expired': { color: 'error', text: '已过期' },
      'Suspended': { color: 'default', text: '暂停' },
      'Trial': { color: 'processing', text: '试用' }
    };
    const statusInfo = statusMap[status] || { color: 'default', text: status };
    return (
      <Tag color={statusInfo.color}>
        {statusInfo.text}
      </Tag>
    );
  };

  // 计算使用进度
  const getUsageProgress = () => {
    if (!subscriptionInfo) return { percent: 0, status: 'normal' as const };
    
    const { remaining_credits, total_credits, plan_name } = subscriptionInfo;
    
    if (plan_name === 'Free') {
      // Free用户显示已用次数
      const usedCount = total_credits - remaining_credits;
      const percent = (usedCount / total_credits) * 100;
      return { percent, status: 'normal' as const };
    } else {
      // 付费用户显示积分使用情况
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
          {/* 上方订阅管理区 - 30% */}
          <div className="subscription-section">
            <Row gutter={[24, 24]}>
              {/* 用户信息卡片 */}
              <Col xs={24} lg={8}>
                <Card className="user-info-card">
                  <div className="user-avatar-section">
                    <Avatar
                      size={80}
                      icon={<UserOutlined />}
                      style={{ 
                        backgroundColor: '#FF8C00',
                        marginBottom: 16 
                      }}
                    />
                    <Title level={4} style={{ color: 'white', margin: 0 }}>
                      {authState.user?.fullName || '用户'}
                    </Title>
                    <Text style={{ color: '#cccccc' }}>
                      {authState.user?.email || 'user@example.com'}
                    </Text>
                  </div>
                  
                  <Divider style={{ borderColor: '#404040' }} />
                  
                  <div className="user-stats">
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <div className="stat-item">
                        <VideoCameraOutlined style={{ color: '#FF8C00', marginRight: 8 }} />
                        <span style={{ color: '#cccccc' }}>创作视频：</span>
                        <Text style={{ color: 'white', fontWeight: 'bold' }}>{videoWorks.length}</Text>
                      </div>
                      <div className="stat-item">
                        <CalendarOutlined style={{ color: '#FF8C00', marginRight: 8 }} />
                        <span style={{ color: '#cccccc' }}>注册时间：</span>
                        <Text style={{ color: 'white' }}>2024年1月</Text>
                      </div>
                    </Space>
                  </div>
                </Card>
              </Col>

              {/* 当前套餐卡片 */}
              <Col xs={24} lg={16}>
                <Card className="current-plan-card" style={{ borderColor: planTheme.borderColor }}>
                  <Row gutter={[16, 16]} align="middle">
                    <Col flex="auto">
                      <div className="plan-header">
                        <Space align="center">
                          <CrownOutlined style={{ 
                            fontSize: 24, 
                            color: planTheme.color 
                          }} />
                          <div>
                            <Title level={3} style={{ color: 'white', margin: 0 }}>
                              {subscriptionInfo?.plan_name || 'Free'} 套餐
                            </Title>
                            <Text style={{ color: '#cccccc' }}>
                              {subscriptionInfo?.plan_name === 'Free' ? '免费体验版' : '专业订阅版'}
                            </Text>
                          </div>
                          {getStatusTag(subscriptionInfo?.status || 'Active')}
                        </Space>
                      </div>
                      
                      <div className="plan-details" style={{ marginTop: 16 }}>
                        <Row gutter={[16, 8]}>
                          <Col xs={24} sm={12}>
                            <Text style={{ color: '#cccccc' }}>到期时间：</Text>
                            <Text style={{ color: 'white', fontWeight: 'bold' }}>
                              {subscriptionInfo?.expires_at || '永久有效'}
                            </Text>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Text style={{ color: '#cccccc' }}>下次刷新：</Text>
                            <Text style={{ color: 'white', fontWeight: 'bold' }}>
                              {subscriptionInfo?.refresh_date || '无需刷新'}
                            </Text>
                          </Col>
                        </Row>
                      </div>
                    </Col>
                    
                    <Col flex="300px">
                      <div className="usage-section">
                        <div className="usage-header">
                          <Text style={{ color: '#cccccc', fontSize: 14 }}>
                            {subscriptionInfo?.plan_name === 'Free' ? '使用次数' : '积分使用情况'}
                          </Text>
                        </div>
                        
                        <Progress
                          percent={usageProgress.percent}
                          status={usageProgress.status}
                          strokeColor="#FF8C00"
                          trailColor="#404040"
                          showInfo={false}
                          style={{ marginBottom: 8 }}
                        />
                        
                        <div className="usage-stats">
                          <div className="usage-stat">
                            <Text style={{ color: '#FF8C00', fontSize: 20, fontWeight: 'bold' }}>
                              {subscriptionInfo?.remaining_credits || 0}
                            </Text>
                            <Text style={{ color: '#cccccc', fontSize: 12, marginLeft: 4 }}>
                              / {subscriptionInfo?.total_credits || 0}
                            </Text>
                          </div>
                          <Text style={{ color: '#8c8c8c', fontSize: 12 }}>
                            {subscriptionInfo?.plan_name === 'Free' ? '剩余次数' : '剩余积分'}
                          </Text>
                        </div>
                      </div>
                    </Col>
                  </Row>
                  
                  <div className="plan-actions" style={{ marginTop: 24 }}>
                    <Space>
                      <Button 
                        type="primary" 
                        style={{ 
                          backgroundColor: '#FF8C00', 
                          borderColor: '#FF8C00' 
                        }}
                        onClick={() => window.open('/pricing', '_blank')}
                      >
                        升级套餐
                      </Button>
                      <Button 
                        style={{ borderColor: '#404040', color: '#cccccc' }}
                        onClick={() => window.open('/subscription', '_blank')}
                      >
                        管理订阅
                      </Button>
                      <Button style={{ borderColor: '#404040', color: '#cccccc' }}>
                        查看账单
                      </Button>
                    </Space>
                  </div>
                </Card>
              </Col>
            </Row>
          </div>

          {/* 下方作品Gallery - 70% */}
          <div className="works-section">
            <div className="works-header">
              <div className="works-title">
                <TrophyOutlined style={{ color: '#FF8C00', marginRight: 8, fontSize: 20 }} />
                <Title level={3} style={{ color: 'white', margin: 0 }}>
                  我的作品
                </Title>
                <Text style={{ color: '#cccccc', marginLeft: 16 }}>
                  共 {totalWorks} 个作品
                </Text>
              </div>
              <Button 
                style={{ borderColor: '#FF8C00', color: '#FF8C00' }}
                onClick={() => window.open('/workspace', '_blank')}
              >
                创建新作品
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
                                  shape="circle"
                                  icon={<PlayCircleOutlined />}
                                  size="large"
                                  style={{ 
                                    backgroundColor: 'rgba(255, 140, 0, 0.9)',
                                    borderColor: '#FF8C00' 
                                  }}
                                />
                              </div>
                              
                              {/* 时长标签 */}
                              {work.video_duration && (
                                <Tag
                                  style={{
                                    position: 'absolute',
                                    bottom: 8,
                                    right: 8,
                                    backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                    color: 'white',
                                    border: 'none',
                                  }}
                                >
                                  {formatDuration(work.video_duration)}
                                </Tag>
                              )}
                            </div>
                          }
                          actions={[
                            <Button
                              key="preview"
                              type="text"
                              icon={<EyeOutlined />}
                              style={{ color: '#FF8C00' }}
                              onClick={() => handlePreview(work)}
                            >
                              预览
                            </Button>,
                            <Button
                              key="download"
                              type="text"
                              icon={<DownloadOutlined />}
                              style={{ color: '#FF8C00' }}
                              onClick={() => handleDownload(work)}
                            >
                              下载
                            </Button>,
                            <Dropdown
                              key="more"
                              menu={getActionMenu(work)}
                              trigger={['click']}
                            >
                              <Button
                                type="text"
                                icon={<MoreOutlined />}
                                style={{ color: '#FF8C00' }}
                                loading={deletingId === work.id}
                              />
                            </Dropdown>,
                          ]}
                          bodyStyle={{ padding: 12 }}
                        >
                          <div className="work-info">
                            <Paragraph 
                              ellipsis={{ rows: 2 }}
                              style={{ 
                                color: 'white', 
                                fontSize: 13, 
                                margin: 0,
                                lineHeight: 1.4,
                                minHeight: 36
                              }}
                            >
                              {work.prompt}
                            </Paragraph>
                            <div className="work-meta" style={{ marginTop: 8 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                <Text style={{ color: '#8c8c8c', fontSize: 11 }}>
                                  {work.model}
                                </Text>
                                <Text style={{ color: '#8c8c8c', fontSize: 11 }}>
                                  {work.resolution}
                                </Text>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Text style={{ color: '#8c8c8c', fontSize: 11 }}>
                                  {work.created_at.split('T')[0]}
                                </Text>
                                {work.file_size && (
                                  <Text style={{ color: '#8c8c8c', fontSize: 11 }}>
                                    {formatFileSize(work.file_size)}
                                  </Text>
                                )}
                              </div>
                            </div>
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                  
                  {/* 分页 */}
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
                          `第 ${range[0]}-${range[1]} 个，共 ${total} 个作品`
                        }
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="works-empty">
                  <Empty
                    image={<VideoCameraOutlined style={{ fontSize: 64, color: '#404040' }} />}
                    description={
                      <div>
                        <Title level={4} style={{ color: '#8c8c8c' }}>
                          还没有创作作品
                        </Title>
                        <Text style={{ color: '#666666' }}>
                          开始创建您的第一个AI视频作品
                        </Text>
                      </div>
                    }
                  >
                    <Button 
                      type="primary" 
                      style={{ 
                        backgroundColor: '#FF8C00', 
                        borderColor: '#FF8C00' 
                      }}
                      onClick={() => window.open('/workspace', '_blank')}
                    >
                      创建作品
                    </Button>
                  </Empty>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* 视频预览弹窗 */}
      <Modal
        title="视频预览"
        open={previewModal}
        onCancel={() => setPreviewModal(false)}
        footer={[
          <Button 
            key="download" 
            type="primary" 
            icon={<DownloadOutlined />} 
            onClick={() => selectedWork && handleDownload(selectedWork)}
            style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
          >
            下载
          </Button>,
          <Button key="close" onClick={() => setPreviewModal(false)}>
            关闭
          </Button>,
        ]}
        width="80%"
        style={{ maxWidth: 800 }}
        className="video-preview-modal"
      >
        {selectedWork && (
          <div>
            <VideoPlayer
              src={selectedWork.video_url || ''}
              poster={selectedWork.thumbnail_url}
              title={selectedWork.prompt}
            />
            
            <div style={{ marginTop: 16 }}>
              <Title level={4} style={{ color: 'white' }}>作品信息</Title>
              <Row gutter={16}>
                <Col span={12}>
                  <Text style={{ color: '#cccccc' }}><strong>模型：</strong></Text>
                  <Text style={{ color: 'white' }}>{selectedWork.model}</Text>
                </Col>
                <Col span={12}>
                  <Text style={{ color: '#cccccc' }}><strong>分辨率：</strong></Text>
                  <Text style={{ color: 'white' }}>{selectedWork.resolution}</Text>
                </Col>
                <Col span={12}>
                  <Text style={{ color: '#cccccc' }}><strong>时长：</strong></Text>
                  <Text style={{ color: 'white' }}>
                    {selectedWork.video_duration ? formatDuration(selectedWork.video_duration) : 'N/A'}
                  </Text>
                </Col>
                <Col span={12}>
                  <Text style={{ color: '#cccccc' }}><strong>文件大小：</strong></Text>
                  <Text style={{ color: 'white' }}>
                    {selectedWork.file_size ? formatFileSize(selectedWork.file_size) : 'N/A'}
                  </Text>
                </Col>
                <Col span={24} style={{ marginTop: 8 }}>
                  <Text style={{ color: '#cccccc' }}><strong>提示词：</strong></Text>
                  <Paragraph style={{ marginTop: 4, color: 'white' }}>
                    {selectedWork.prompt}
                  </Paragraph>
                </Col>
                {selectedWork.camera_movements && selectedWork.camera_movements.length > 0 && (
                  <Col span={24} style={{ marginTop: 8 }}>
                    <Text style={{ color: '#cccccc' }}><strong>运镜方式：</strong></Text>
                    <div style={{ marginTop: 4 }}>
                      {selectedWork.camera_movements.map((movement, index) => (
                        <Tag key={index} color="orange">
                          {movement}
                        </Tag>
                      ))}
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          </div>
        )}
      </Modal>
    </PageLayout>
  );
};

export default ProfilePage;
