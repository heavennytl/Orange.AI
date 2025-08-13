import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Typography, Button, message, Modal, Empty } from 'antd';
import { VideoCameraOutlined, RocketOutlined, LoadingOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import VideoGenerationForm, { VideoGenerationFormData } from '../../components/forms/VideoGenerationForm';
import VideoTaskCard from '../../components/video/VideoTaskCard';
import VideoPlayer from '../../components/video/VideoPlayer';
import PageLayout from '../../components/layout/PageLayout';
import { VideoTask } from '../../types/video';
import { VideoService } from '../../services/videoService';
import { useWorkspaceWebSocket } from '../../hooks/useWebSocket';
import api from '../../services/api';
import './WorkspacePage.css';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { usePageSEO } from '../../hooks/useSEO';
import { useResponsive } from '../../hooks/useResponsive';

const { Title, Text, Paragraph } = Typography;

const WorkspacePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isMobile } = useResponsive();

  // SEO设置
  usePageSEO('workspace');

  // 从Redux获取认证状态
  const { isAuthenticated, loading: authLoading } = useSelector((state: RootState) => state.auth);
  
  // 认证检查：只有在认证状态加载完成且确认未登录时才跳转
  useEffect(() => {
    // 🔥 关键修复：只有当认证状态检查完成(authLoading=false)且确认未认证时才跳转
    // 避免在初始加载时因默认的isAuthenticated=false而误跳转
    if (!authLoading && !isAuthenticated) {
      console.log('🔐 用户未登录，跳转到登录页面');
      navigate('/auth/login');
      return;
    }
  }, [isAuthenticated, authLoading, navigate]);
  
  // WebSocket连接
  const { isConnected } = useWorkspaceWebSocket();
  
  // 组件状态
  const [formLoading, setFormLoading] = useState(false);
  const [tasks, setTasks] = useState<VideoTask[]>([]);
  const [availableModels, setAvailableModels] = useState<any[]>([]);
  const [userCredits, setUserCredits] = useState(100); // Mock数据
  const [queueInfo, setQueueInfo] = useState<any>(null);
  const [videoPlayerVisible, setVideoPlayerVisible] = useState(false);
  const [currentVideo, setCurrentVideo] = useState<VideoTask | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // 初始化页面数据
  const initializePage = useCallback(async () => {
    console.log('🚀 开始初始化工作台页面...');

    // 🔥 分别处理每个API调用，避免单个失败影响整体
    const results = await Promise.allSettled([
      fetchAvailableModels(),
      fetchUserCredits(),
      fetchTaskList(),
      fetchQueueInfo()
    ]);

    // 检查哪些API调用失败了
    results.forEach((result, index) => {
      const apiNames = ['模型列表', '用户积分', '任务列表', '队列信息'];
      if (result.status === 'rejected') {
        console.error(`❌ ${apiNames[index]}获取失败:`, result.reason);
      } else {
        console.log(`✅ ${apiNames[index]}获取成功`);
      }
    });

    // 只有当所有API都失败时才显示错误消息
    const failedCount = results.filter(r => r.status === 'rejected').length;
    if (failedCount === results.length) {
      console.error('❌ 所有API调用都失败了');
      message.error(t('Page loading failed, please refresh and try again'));
    } else if (failedCount > 0) {
      console.warn(`⚠️ ${failedCount}个API调用失败，但页面仍可使用`);
    }
  }, [t]);

  // 获取可用模型
  const fetchAvailableModels = async () => {
    try {
      console.log('📡 请求模型列表...');
      const response = await api.get('/videos/models');
      console.log('✅ 模型列表获取成功:', response.data);
      setAvailableModels(response.data);
    } catch (error: any) {
      console.error('❌ 获取模型列表失败:', error);
      if (error.response?.status === 401) {
        console.error('🔐 模型列表API认证失败');
      }
      // 设置默认模型以防API失败
      setAvailableModels([]);
    }
  };

  // 获取用户积分
  const fetchUserCredits = async () => {
    try {
      console.log('📡 请求用户积分...');
      const response = await api.get('/subscriptions/stats');
      console.log('✅ 用户积分获取成功:', response.data);
      setUserCredits(response.data.remaining_credits || 0);
    } catch (error: any) {
      console.error('❌ 获取用户积分失败:', error);
      if (error.response?.status === 401) {
        console.error('🔐 积分API认证失败');
      }
      // 设置默认积分
      setUserCredits(0);
    }
  };

  // 获取任务列表
  const fetchTaskList = async () => {
    try {
      console.log('📡 请求任务列表...');
      const response = await api.get('/videos/tasks', {
        params: { per_page: 20, page: 1 }
      });
      console.log('✅ 任务列表获取成功:', response.data);
      setTasks(response.data.tasks || []);
    } catch (error: any) {
      console.error('❌ 获取任务列表失败:', error);
      if (error.response?.status === 401) {
        console.error('🔐 任务列表API认证失败');
      }
      // 设置空任务列表
      setTasks([]);
    }
  };

  // 获取队列信息
  const fetchQueueInfo = async () => {
    try {
      console.log('📡 请求队列信息...');
      const response = await api.get('/videos/queue');
      console.log('✅ 队列信息获取成功:', response.data);
      setQueueInfo(response.data);
    } catch (error: any) {
      console.error('❌ 获取队列信息失败:', error);
      if (error.response?.status === 401) {
        console.error('🔐 队列信息API认证失败');
      }
      // 设置默认队列信息
      setQueueInfo({ global_queue: 0, user_queue_position: null });
    }
  };

  // 错误计数器
  const [errorCount, setErrorCount] = useState(0);
  const MAX_ERRORS = 2; // 最大连续错误次数

  // 刷新任务列表
  const refreshTaskList = useCallback(async () => {
    try {
      await Promise.all([
        fetchTaskList(),
        fetchQueueInfo(),
        fetchUserCredits()
      ]);
      // 成功时重置错误计数
      setErrorCount(0);
    } catch (error) {
      console.error('刷新任务列表失败:', error);
      setErrorCount(prev => prev + 1);
      
      // 连续失败超过阈值时暂停自动刷新
      if (errorCount >= MAX_ERRORS) {
        setAutoRefresh(false);
        message.warning('连续获取数据失败，已暂停自动刷新。请检查网络连接或刷新页面重试。');
      }
    }
  }, [errorCount]);

  // 页面初始化
  useEffect(() => {
    initializePage();
  }, [initializePage]);

  // 智能轮询策略 - 根据WebSocket连接状态调整
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    if (autoRefresh && errorCount < MAX_ERRORS) {
      // 🔥 智能轮询间隔策略
      let pollInterval: number;
      
      if (isConnected) {
        // WebSocket连接正常时，降低轮询频率作为备份
        pollInterval = 60000; // 1分钟
        console.log('🔄 WebSocket已连接，使用低频轮询 (60秒)');
      } else {
        // WebSocket未连接时，使用更频繁的轮询
        const hasProcessingTasks = tasks.some(task => 
          ['Preparing', 'Queueing', 'Processing'].includes(task.status)
        );
        
        if (hasProcessingTasks) {
          pollInterval = 10000; // 10秒 - 有进行中任务时
          console.log('🔄 有进行中任务，使用高频轮询 (10秒)');
        } else {
          pollInterval = 30000; // 30秒 - 无进行中任务时
          console.log('🔄 无进行中任务，使用中频轮询 (30秒)');
        }
      }
      
      interval = setInterval(() => {
        refreshTaskList();
      }, pollInterval);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoRefresh, refreshTaskList, errorCount, MAX_ERRORS, isConnected, tasks]);

  // 提交视频生成任务
  const handleVideoGeneration = async (formData: VideoGenerationFormData) => {
    setFormLoading(true);
    
    try {
      // 将运镜方式数组转换为字符串数组
      const cameraMovements = formData.camera_movements?.map(movement => movement.toString()) || [];
      
      const response = await api.post('/videos/generate', {
        task_type: formData.task_type,
        model: formData.model,
        prompt: formData.prompt,
        duration: formData.duration,
        resolution: formData.resolution,
        camera_movements: cameraMovements.length > 0 ? cameraMovements : undefined,
        prompt_optimizer: formData.prompt_optimizer,
        first_frame_image_url: formData.first_frame_image_url
      });
      
      console.log('任务创建成功:', response.data);
      
      message.success(t('Task created successfully, generating video...'));
      
      // 刷新任务列表和用户积分
      await refreshTaskList();
      
      // 设置自动刷新
      setAutoRefresh(true);
      
      // 🔥 任务提交成功后，确保WebSocket连接正常
      if (!isConnected) {
        console.log('🔄 任务提交成功，尝试连接WebSocket获取实时更新');
        // WebSocket会自动尝试连接，这里只是记录日志
      } else {
        console.log('✅ WebSocket已连接，将接收实时任务更新');
      }
      
    } catch (error: any) {
      console.error('创建任务失败:', error);
      message.error(error.response?.data?.detail || error.message || t('Task creation failed, please try again'));
    } finally {
      setFormLoading(false);
    }
  };

  // 播放视频
  const handlePlayVideo = (task: VideoTask) => {
    if (task.video_url) {
      setCurrentVideo(task);
      setVideoPlayerVisible(true);
    }
  };

  // 下载视频
  const handleDownloadVideo = async (task: VideoTask) => {
    if (!task.video_url) {
      message.error(t('Video file does not exist, cannot download'));
      return;
    }

    try {
      message.loading(t('Preparing download...'), 0.5);

      // 🔥 修复：调用后端下载API，支持水印处理
      const downloadUrl = VideoService.getDownloadUrl(task.id);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `video_${task.id}_${task.prompt?.substring(0, 20) || 'generated'}.mp4`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      message.success(t('Video download started'));
    } catch (error: any) {
      console.error('下载视频失败:', error);
      message.error(error.message || t('Video download failed, please try again'));
    }
  };



  // 刷新单个任务状态
  const handleRefreshTask = async (task: VideoTask) => {
    try {
      // Mock刷新功能
      console.log('刷新任务状态:', task.id);
      await refreshTaskList();
      message.success(t('Task status updated'));
    } catch (error: any) {
      console.error('刷新任务状态失败:', error);
      message.error(error.message || t('Failed to refresh status'));
    }
  };

  // 预览视频
  const handlePreviewVideo = (task: VideoTask) => {
    if (task.thumbnail_url) {
      // 可以显示缩略图预览或者简单的视频信息
      Modal.info({
        title: t('Video Preview'),
        content: (
          <div style={{ textAlign: 'center' }}>
            <img 
              src={task.thumbnail_url} 
              alt="Video Thumbnail" 
              style={{ 
                maxWidth: '100%', 
                maxHeight: '300px',
                objectFit: 'contain' 
              }} 
            />
            <div style={{ marginTop: '16px' }}>
              <Text strong>{task.prompt}</Text>
            </div>
          </div>
        ),
        width: 600
      });
    }
  };


  // 如果正在加载认证状态，显示加载页面
  if (authLoading) {
    return (
      <PageLayout>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 'calc(100vh - 64px)',
          flexDirection: 'column'
        }}>
          <LoadingOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
          <Text style={{ color: '#ffffff', fontSize: 16 }}>
            {t('Loading...')}
          </Text>
        </div>
      </PageLayout>
    );
  }

  // 如果未认证，返回null（将会跳转到登录页）
  if (!isAuthenticated) {
    return null;
  }

  return (
    <PageLayout>
      <div className="workspace-page">
        {/* 主要内容区域 */}
        <div className="workspace-content">
          <Row gutter={isMobile ? [0, 16] : 24} style={{ height: '100%' }}>
            {/* 左侧输入区 - 移动端全宽，桌面端45% */}
            <Col span={isMobile ? 24 : 11} className="input-section">
              <Card
                className="input-area-card"
                style={{
                  height: isMobile ? 'auto' : '100%',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 140, 0, 0.2)',
                  borderRadius: '16px',
                  marginBottom: isMobile ? 16 : 0
                }}
                styles={{
                  body: {
                    padding: isMobile ? '16px' : '24px',
                    height: isMobile ? 'auto' : '100%',
                    display: 'flex',
                    flexDirection: 'column'
                  }
                }}
              >
                <VideoGenerationForm
                  onSubmit={handleVideoGeneration}
                  loading={formLoading}
                  userCredits={userCredits}
                  creditCost={30}
                />
              </Card>
            </Col>

            {/* 右侧任务队列 - 移动端全宽，桌面端55% */}
            <Col span={isMobile ? 24 : 13} className="output-section">
              <Card 
                className="queue-card"
                title={
                  <div className="queue-header">
                    <div className="queue-title">
                      <VideoCameraOutlined className="card-icon" />
                      <span className="queue-title-text">{t('workspace.taskQueue')}</span>
                    </div>
                    <div className="queue-status">
                      {(() => {
                        // 计算进行中的任务数量
                        const processingCount = tasks.filter(task => 
                          ['Preparing', 'Queueing', 'Processing'].includes(task.status)
                        ).length;
                        
                        if (processingCount > 0) {
                          return (
                            <div className="status-indicator processing">
                              <LoadingOutlined spin style={{ color: '#1890ff', marginRight: '6px' }} />
                              <span>{processingCount} 个任务生成中</span>
                            </div>
                          );
                        } else {
                          // 没有进行中的任务时，不显示状态信息
                          return null;
                        }
                      })()}
                    </div>
                  </div>
                }
                styles={{
                  body: {
                    height: isMobile ? 'auto' : 'calc(100% - 80px)',
                    overflowY: isMobile ? 'visible' : 'auto',
                    padding: '16px',
                    minHeight: isMobile ? '300px' : 'auto'
                  }
                }}
              >
                {tasks.length > 0 ? (
                  <div className="task-list">
                    {tasks.map(task => (
                      <VideoTaskCard
                        key={task.id}
                        task={task}
                        onPlay={handlePlayVideo}
                        onDownload={handleDownloadVideo}
                        onRefresh={handleRefreshTask}
                        onPreview={handlePreviewVideo}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <Empty
                      image={<VideoCameraOutlined className="empty-icon" />}
                      description={
                        <div className="empty-description">
                          <Title level={4} className="empty-title">
                            {t('No video tasks yet')}
                          </Title>
                          <Paragraph className="empty-text">
                            {t('Start creating your first AI video!')}
                          </Paragraph>
                        </div>
                      }
                    >
                      <Button 
                        type="primary" 
                        icon={<RocketOutlined />}
                        className="create-first-btn"
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      >
                        {t('Create First Video')}
                      </Button>
                    </Empty>
                  </div>
                )}
              </Card>
            </Col>
          </Row>
        </div>

        {/* 视频播放器模态框 */}
        <Modal
          title={t('Video Player')}
          open={videoPlayerVisible}
          onCancel={() => setVideoPlayerVisible(false)}
          footer={null}
          width={isMobile ? '95vw' : 800}
          centered
          className="video-player-modal"
          styles={isMobile ? {
            body: { padding: '8px' }
          } : undefined}
        >
          {currentVideo && currentVideo.video_url && (
            <VideoPlayer
              src={VideoService.processVideoUrl(currentVideo.video_url)}
              poster={VideoService.processThumbnailUrl(currentVideo.thumbnail_url || '')}
              title={currentVideo.prompt || ''}
              autoPlay={true}
            />
          )}
        </Modal>
      </div>
    </PageLayout>
  );
};

export default WorkspacePage; 