import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Typography, Space, Button, message, Modal, Empty } from 'antd';
import { ReloadOutlined, SettingOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import VideoGenerationForm, { VideoGenerationFormData } from '../../components/forms/VideoGenerationForm';
import VideoTaskCard from '../../components/video/VideoTaskCard';
import VideoPlayer from '../../components/video/VideoPlayer';
import { VideoTask } from '../../types/video';

const { Title, Text } = Typography;

const WorkspacePage: React.FC = () => {
  const { t } = useTranslation();
  
  // 组件状态
  const [formLoading, setFormLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<VideoTask[]>([]);
  const [availableModels, setAvailableModels] = useState<any[]>([]);
  const [userCredits, setUserCredits] = useState(100); // Mock数据
  const [queueInfo, setQueueInfo] = useState<any>(null);
  const [videoPlayerVisible, setVideoPlayerVisible] = useState(false);
  const [currentVideo, setCurrentVideo] = useState<VideoTask | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // 页面初始化
  useEffect(() => {
    initializePage();
    
    // 自动刷新任务状态
    let interval: NodeJS.Timeout;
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
  }, [autoRefresh]);

  // 初始化页面数据
  const initializePage = async () => {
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
  };

  // 获取可用模型
  const fetchAvailableModels = async () => {
    try {
      const response = await fetch('/api/v1/videos/models');
      const models = await response.json();
      setAvailableModels(models);
    } catch (error) {
      console.error('获取模型列表失败:', error);
    }
  };

  // 获取用户积分
  const fetchUserCredits = async () => {
    try {
      const response = await fetch('/api/v1/subscriptions/quota', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const data = await response.json();
      setUserCredits(data.remaining_credits || 0);
    } catch (error) {
      console.error('获取用户积分失败:', error);
    }
  };

  // 获取任务列表
  const fetchTaskList = async () => {
    try {
      const response = await fetch('/api/v1/videos/tasks?per_page=20&page=1', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const data = await response.json();
      setTasks(data.tasks || []);
    } catch (error) {
      console.error('获取任务列表失败:', error);
    }
  };

  // 获取队列信息
  const fetchQueueInfo = async () => {
    try {
      const response = await fetch('/api/v1/videos/queue', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        }
      });
      const info = await response.json();
      setQueueInfo(info);
    } catch (error) {
      console.error('获取队列信息失败:', error);
    }
  };

  // 刷新任务列表
  const refreshTaskList = async () => {
    try {
      await fetchTaskList();
      await fetchQueueInfo();
      await fetchUserCredits();
    } catch (error) {
      console.error('刷新任务列表失败:', error);
    }
  };

  // 提交视频生成任务
  const handleVideoGeneration = async (formData: VideoGenerationFormData) => {
    setFormLoading(true);
    
    try {
      const response = await fetch('/api/v1/videos/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`
        },
        body: JSON.stringify({
          task_type: formData.task_type,
          model: formData.model,
          prompt: formData.prompt,
          duration: formData.duration,
          resolution: formData.resolution,
          camera_movements: formData.camera_movements,
          prompt_optimizer: formData.prompt_optimizer,
          first_frame_image: formData.first_frame_image
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || '任务创建失败');
      }
      
      const taskData = await response.json();
      console.log('任务创建成功:', taskData);
      
      message.success(t('任务创建成功，正在生成视频...'));
      
      // 刷新任务列表和用户积分
      await refreshTaskList();
      
      // 设置自动刷新
      setAutoRefresh(true);
      
    } catch (error: any) {
      console.error('创建任务失败:', error);
      message.error(error.message || t('任务创建失败，请重试'));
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
          console.log('删除任务:', task.id);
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
    <div style={{ 
      padding: '24px', 
      height: '100vh', 
      overflow: 'hidden',
      backgroundColor: '#f5f5f5' 
    }}>
      {/* 页面头部 */}
      <div style={{ 
        marginBottom: '24px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center' 
      }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>
            {t('视频工作台')}
          </Title>
          <Text type="secondary">
            {t('在这里创建和管理您的视频生成任务')}
          </Text>
        </div>
        
        <Space>
          <Button 
            icon={<ReloadOutlined />} 
            onClick={refreshTaskList}
            loading={loading}
          >
            {t('刷新')}
          </Button>
          <Button 
            icon={<SettingOutlined />}
            onClick={() => setAutoRefresh(!autoRefresh)}
            type={autoRefresh ? 'primary' : 'default'}
          >
            {autoRefresh ? t('自动刷新: 开') : t('自动刷新: 关')}
          </Button>
        </Space>
      </div>

      {/* 主要内容区域 */}
      <Row gutter={24} style={{ height: 'calc(100vh - 120px)' }}>
        {/* 左侧输入区 - 45% */}
        <Col span={11} style={{ height: '100%' }}>
          <div style={{ 
            height: '100%', 
            overflowY: 'auto',
            paddingRight: '8px'
          }}>
            <VideoGenerationForm
              onSubmit={handleVideoGeneration}
              loading={formLoading}
              availableModels={availableModels}
              userCredits={userCredits}
              creditCost={30}
            />
          </div>
        </Col>

        {/* 右侧任务队列 - 55% */}
        <Col span={13} style={{ height: '100%' }}>
          <Card 
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    {t('任务队列')}
                  </Title>
                  <Text type="secondary" style={{ fontSize: '12px' }}>
                    {t('总计')}: {tasks.length} | {t('处理中')}: {getProcessingTasksCount()}
                  </Text>
                </div>
                
                {queueInfo && (
                  <div style={{ textAlign: 'right', fontSize: '12px' }}>
                    <div>
                      <Text type="secondary">{t('队列长度')}: </Text>
                      <Text>{queueInfo.current_queue_length}</Text>
                    </div>
                    <div>
                      <Text type="secondary">{t('预计等待')}: </Text>
                      <Text>{queueInfo.estimated_wait_time}min</Text>
                    </div>
                  </div>
                )}
              </div>
            }
            style={{ height: '100%' }}
            bodyStyle={{ 
              height: 'calc(100% - 80px)', 
              overflowY: 'auto',
              padding: '16px'
            }}
          >
            {tasks.length > 0 ? (
              <div>
                {tasks.map(task => (
                  <VideoTaskCard
                    key={task.id}
                    task={task}
                    onPlay={handlePlayVideo}
                    onDownload={handleDownloadVideo}
                    onDelete={handleDeleteTask}
                    onRefresh={handleRefreshTask}
                    onPreview={handlePreviewVideo}
                    loading={loading}
                  />
                ))}
              </div>
            ) : (
              <Empty
                description={t('暂无任务')}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justifyContent: 'center', 
                  alignItems: 'center',
                  height: '100%'
                }}
              >
                <Button type="primary" onClick={() => window.location.reload()}>
                  {t('创建第一个视频')}
                </Button>
              </Empty>
            )}
          </Card>
        </Col>
      </Row>

      {/* 视频播放器模态框 */}
      <Modal
        title={t('视频播放')}
        open={videoPlayerVisible}
        onCancel={() => setVideoPlayerVisible(false)}
        footer={null}
        width={800}
        centered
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
  );
};

export default WorkspacePage; 