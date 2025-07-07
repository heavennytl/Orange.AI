import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Typography, Button, message, Modal, Empty, Divider } from 'antd';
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
      message.error(t('Page loading failed, please refresh and try again'));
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
    
    // 智能自动刷新任务状态
    let interval: ReturnType<typeof setInterval>;
    if (autoRefresh) {
      // 根据是否有处理中的任务调整刷新频率
      const hasProcessingTasks = tasks.some(task => 
        ['Preparing', 'Queueing', 'Processing'].includes(task.status)
      );
      
      // 有处理中任务时5秒刷新，否则30秒刷新
      const refreshInterval = hasProcessingTasks ? 5000 : 30000;
      
      interval = setInterval(() => {
        refreshTaskList();
      }, refreshInterval);
    }
    
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoRefresh, initializePage, refreshTaskList, tasks]);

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
        first_frame_image: formData.first_frame_image
      });
      
      console.log('任务创建成功:', response.data);
      
      message.success(t('Task created successfully, generating video...'));
      
      // 刷新任务列表和用户积分
      await refreshTaskList();
      
      // 设置自动刷新
      setAutoRefresh(true);
      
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
      
      // 调用真实的下载API
      const response = await api.get(`/videos/download/${task.id}`, {
        responseType: 'blob'
      });
      
      // 创建下载链接
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `video_${task.id}_${task.prompt?.substring(0, 20) || 'generated'}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      message.success(t('Video download started'));
    } catch (error: any) {
      console.error('下载视频失败:', error);
      if (error.response?.status === 404) {
        message.error(t('Video file does not exist, may have been deleted'));
      } else if (error.response?.status === 403) {
        message.error(t('No permission to download this video'));
      } else {
        message.error(error.response?.data?.detail || error.message || t('Video download failed, please try again'));
      }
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

  // 获取处理中的任务数量
  const getProcessingTasksCount = () => {
    return tasks.filter(task => 
      ['Preparing', 'Queueing', 'Processing'].includes(task.status)
    ).length;
  };

  return (
    <PageLayout>
      <div className="workspace-page">
        {/* 主要内容区域 */}
        <div className="workspace-content">
          <Row gutter={24} style={{ height: '100%' }}>
            {/* 左侧输入区 - 45% */}
            <Col span={11} className="input-section">
              <Card 
                className="input-area-card"
                style={{
                  height: '100%',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 140, 0, 0.2)',
                  borderRadius: '16px'
                }}
                bodyStyle={{
                  padding: '24px',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column'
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

            {/* 右侧任务队列 - 55% */}
            <Col span={13} className="output-section">
              <Card 
                className="queue-card"
                title={
                  <div className="queue-header">
                    <div className="queue-title">
                      <VideoCameraOutlined className="card-icon" />
                      <div>
                        <span className="queue-title-text">{t('Task Queue')}</span>
                        <div className="queue-stats">
                          <Text className="queue-stat">
                            {t('Total')}: <span className="stat-number">{tasks.length}</span>
                          </Text>
                          <Divider type="vertical" />
                          <Text className="queue-stat">
                            {t('Processing')}: <span className="stat-number processing">{getProcessingTasksCount()}</span>
                          </Text>
                        </div>
                      </div>
                    </div>
                    
                    {queueInfo && (
                      <div className="queue-info">
                        <div className="queue-info-item">
                          <Text className="queue-info-label">{t('Queue Length')}: </Text>
                          <Text className="queue-info-value">{queueInfo.current_queue_length}</Text>
                        </div>
                        <div className="queue-info-item">
                          <Text className="queue-info-label">{t('Estimated Wait')}: </Text>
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