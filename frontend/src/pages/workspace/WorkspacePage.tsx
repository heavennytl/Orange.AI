import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Typography, Space, Button, message, Modal, Empty, Divider } from 'antd';
import { ReloadOutlined, ThunderboltOutlined, VideoCameraOutlined, RocketOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import VideoGenerationForm, { VideoGenerationFormData } from '../../components/forms/VideoGenerationForm';
import VideoTaskCard from '../../components/video/VideoTaskCard';
import VideoPlayer from '../../components/video/VideoPlayer';
import PageLayout from '../../components/layout/PageLayout';
import { VideoTask } from '../../types/video';
import api from '../../services/api';
import './WorkspacePage.css';

const { Title, Text, Paragraph } = Typography;

const WorkspacePage: React.FC = () => {
  const { t } = useTranslation();
  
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
    try {
      await Promise.all([
        fetchAvailableModels(),
        fetchUserCredits(),
        fetchTaskList(),
        fetchQueueInfo()
      ]);
    } catch (error) {
      console.error('页面初始化失败:', error);
      message.error(t('页面加载失败，请刷新重试'));
    }
  }, [t]);

  // 获取可用模型
  const fetchAvailableModels = async () => {
    try {
      const response = await api.get('/videos/models');
      setAvailableModels(response.data);
    } catch (error) {
      console.error('获取模型列表失败:', error);
    }
  };

  // 获取用户积分
  const fetchUserCredits = async () => {
    try {
      const response = await api.get('/subscriptions/stats');
      setUserCredits(response.data.remaining_credits || 0);
    } catch (error) {
      console.error('获取用户积分失败:', error);
    }
  };

  // 获取任务列表
  const fetchTaskList = async () => {
    try {
      const response = await api.get('/videos/tasks', {
        params: { per_page: 20, page: 1 }
      });
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('获取任务列表失败:', error);
    }
  };

  // 获取队列信息
  const fetchQueueInfo = async () => {
    try {
      const response = await api.get('/videos/queue');
      setQueueInfo(response.data);
    } catch (error) {
      console.error('获取队列信息失败:', error);
    }
  };

  // 刷新任务列表
  const refreshTaskList = useCallback(async () => {
    try {
      await fetchTaskList();
      await fetchQueueInfo();
      await fetchUserCredits();
    } catch (error) {
      console.error('刷新任务列表失败:', error);
    }
  }, []);

  // 页面初始化
  useEffect(() => {
    initializePage();
    
    // 自动刷新任务状态
    let interval: ReturnType<typeof setInterval>;
    if (autoRefresh) {
      interval = setInterval(() => {
        refreshTaskList();
      }, 10000); // 每10秒刷新一次
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoRefresh, initializePage, refreshTaskList]);

  // 提交视频生成任务
  const handleVideoGeneration = async (formData: VideoGenerationFormData) => {
    setFormLoading(true);
    
    try {
      const response = await api.post('/videos/generate', {
        task_type: formData.task_type,
        model: formData.model,
        prompt: formData.prompt,
        duration: formData.duration,
        resolution: formData.resolution,
        camera_movements: formData.camera_movements,
        prompt_optimizer: formData.prompt_optimizer,
        first_frame_image: formData.first_frame_image
      });
      
      console.log('任务创建成功:', response.data);
      
      message.success(t('任务创建成功，正在生成视频...'));
      
      // 刷新任务列表和用户积分
      await refreshTaskList();
      
      // 设置自动刷新
      setAutoRefresh(true);
      
    } catch (error: any) {
      console.error('创建任务失败:', error);
      message.error(error.response?.data?.detail || error.message || t('任务创建失败，请重试'));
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
    try {
      // Mock下载功能
      message.success(t('视频下载已开始'));
    } catch (error: any) {
      console.error('下载视频失败:', error);
      message.error(error.message || t('视频下载失败'));
    }
  };

  // 删除任务
  const handleDeleteTask = async (task: VideoTask) => {
    Modal.confirm({
      title: t('确认删除'),
      content: t('确定要删除这个视频任务吗？此操作无法撤销。'),
      okText: t('删除'),
      cancelText: t('取消'),
      okType: 'danger',
      onOk: async () => {
        try {
          // Mock删除功能
          message.success(t('任务删除成功'));
          await refreshTaskList();
        } catch (error: any) {
          console.error('删除任务失败:', error);
          message.error(error.message || t('删除任务失败'));
        }
      }
    });
  };

  // 刷新单个任务状态
  const handleRefreshTask = async (task: VideoTask) => {
    try {
      // Mock刷新功能
      console.log('刷新任务状态:', task.id);
      await refreshTaskList();
      message.success(t('任务状态已更新'));
    } catch (error: any) {
      console.error('刷新任务状态失败:', error);
      message.error(error.message || t('刷新状态失败'));
    }
  };

  // 预览视频
  const handlePreviewVideo = (task: VideoTask) => {
    if (task.thumbnail_url) {
      // 可以显示缩略图预览或者简单的视频信息
      Modal.info({
        title: t('视频预览'),
        content: (
          <div style={{ textAlign: 'center' }}>
            <img 
              src={task.thumbnail_url} 
              alt="视频缩略图" 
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

  // 获取处理中的任务数量
  const getProcessingTasksCount = () => {
    return tasks.filter(task => 
      ['Preparing', 'Queueing', 'Processing'].includes(task.status)
    ).length;
  };

  return (
    <PageLayout>
      <div className="workspace-page">
        {/* 页面头部 */}
        <div className="workspace-header">
          <div className="header-content">
            <div className="header-title">
              <RocketOutlined className="header-icon" />
              <div>
                <Title level={2} className="page-title">
                  {t('AI视频工作台')}
                </Title>
                <Text className="page-subtitle">
                  {t('文本转视频 • 图片转视频 • 15种运镜效果')}
                </Text>
              </div>
            </div>
            
            <div className="header-actions">
              <div className="credits-info">
                <ThunderboltOutlined style={{ color: '#FF8C00', marginRight: 4 }} />
                <Text style={{ color: '#FF8C00', fontWeight: 'bold' }}>
                  {userCredits} 积分
                </Text>
              </div>
              <Button 
                icon={<ReloadOutlined />} 
                onClick={refreshTaskList}
                className="refresh-btn"
              >
                {t('刷新')}
              </Button>
              <Button 
                type={autoRefresh ? 'primary' : 'default'}
                onClick={() => setAutoRefresh(!autoRefresh)}
                className="auto-refresh-btn"
              >
                {autoRefresh ? t('自动刷新: 开') : t('自动刷新: 关')}
              </Button>
            </div>
          </div>
        </div>

        {/* 主要内容区域 */}
        <div className="workspace-content">
          <Row gutter={24} style={{ height: '100%' }}>
            {/* 左侧输入区 - 45% */}
            <Col span={11} className="input-section">
              <Card className="input-card" title={
                <div className="card-header">
                  <VideoCameraOutlined className="card-icon" />
                  <span>视频生成设置</span>
                </div>
              }>
                <VideoGenerationForm
                  onSubmit={handleVideoGeneration}
                  loading={formLoading}
                  availableModels={availableModels}
                  userCredits={userCredits}
                  creditCost={30}
                />
              </Card>
            </Col>

            {/* 右侧任务队列 - 55% */}
            <Col span={13} className="output-section">
              <Card 
                className="queue-card"
                title={
                  <div className="queue-header">
                    <div className="queue-title">
                      <VideoCameraOutlined className="card-icon" />
                      <div>
                        <span className="queue-title-text">{t('任务队列')}</span>
                        <div className="queue-stats">
                          <Text className="queue-stat">
                            {t('总计')}: <span className="stat-number">{tasks.length}</span>
                          </Text>
                          <Divider type="vertical" />
                          <Text className="queue-stat">
                            {t('处理中')}: <span className="stat-number processing">{getProcessingTasksCount()}</span>
                          </Text>
                        </div>
                      </div>
                    </div>
                    
                    {queueInfo && (
                      <div className="queue-info">
                        <div className="queue-info-item">
                          <Text className="queue-info-label">{t('队列长度')}: </Text>
                          <Text className="queue-info-value">{queueInfo.current_queue_length}</Text>
                        </div>
                        <div className="queue-info-item">
                          <Text className="queue-info-label">{t('预计等待')}: </Text>
                          <Text className="queue-info-value">{queueInfo.estimated_wait_time}min</Text>
                        </div>
                      </div>
                    )}
                  </div>
                }
                bodyStyle={{ 
                  height: 'calc(100% - 80px)', 
                  overflowY: 'auto',
                  padding: '16px'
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
                        onDelete={handleDeleteTask}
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
                            {t('还没有视频任务')}
                          </Title>
                          <Paragraph className="empty-text">
                            {t('开始创建您的第一个AI视频吧！')}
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
                        {t('创建第一个视频')}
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
          title={t('视频播放')}
          open={videoPlayerVisible}
          onCancel={() => setVideoPlayerVisible(false)}
          footer={null}
          width={800}
          centered
          className="video-player-modal"
        >
          {currentVideo && (
            <VideoPlayer
              src={currentVideo.video_url || ''}
              poster={currentVideo.thumbnail_url}
              title={currentVideo.prompt}
            />
          )}
        </Modal>
      </div>
    </PageLayout>
  );
};

export default WorkspacePage; 