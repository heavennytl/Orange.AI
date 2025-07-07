import React from 'react';
import { Card, Button, Progress, Tag, Typography, Space, Image, Tooltip, Divider } from 'antd';
import { 
  PlayCircleOutlined, 
  DownloadOutlined, 
  ReloadOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LoadingOutlined,
  EyeOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { VideoTask } from '../../types/video';
import './VideoTaskCard.css';

const { Text, Paragraph } = Typography;

interface VideoTaskCardProps {
  task: VideoTask;
  onPlay?: (task: VideoTask) => void;
  onDownload?: (task: VideoTask) => void;
  onRefresh?: (task: VideoTask) => void;
  onPreview?: (task: VideoTask) => void;
  loading?: boolean;
  className?: string;
}

const VideoTaskCard: React.FC<VideoTaskCardProps> = ({
  task,
  onPlay,
  onDownload,
  onRefresh,
  onPreview,
  loading = false,
  className
}) => {
  const { t } = useTranslation();

  // 获取状态颜色和图标
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'Success':
        return { 
          color: 'success', 
          icon: <CheckCircleOutlined />, 
          text: t('Completed'), 
          progress: 100 
        };
      case 'Processing':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('Generating'), 
          progress: 75  // 生成中显示75%
        };
      case 'Queueing':
        return { 
          color: 'default', 
          icon: <ClockCircleOutlined />, 
          text: t('Queued'), 
          progress: 30   // 排队中显示30%
        };
      case 'Preparing':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('Preparing'), 
          progress: 15   // 准备中显示15%
        };
      case 'Fail':
        return { 
          color: 'error', 
          icon: <ExclamationCircleOutlined />, 
          text: t('Failed'), 
          progress: 0 
        };
      default:
        return { 
          color: 'default', 
          icon: <ClockCircleOutlined />, 
          text: t('Unknown'), 
          progress: 0 
        };
    }
  };

  const statusInfo = getStatusInfo(task.status);
  const isCompleted = task.status === 'Success';
  const isFailed = task.status === 'Fail';
  const isProcessing = ['Preparing', 'Queueing', 'Processing'].includes(task.status);

  // 格式化创建时间
  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleString();
  };

  // 格式化运镜方式
  const formatCameraMovements = (movements: string[] | null) => {
    if (!movements || movements.length === 0) return t('None');
    return movements.slice(0, 3).join(', ') + (movements.length > 3 ? '...' : '');
  };

  // 获取状态对应的CSS类名
  const getStatusClassName = (status: string) => {
    const statusMap: Record<string, string> = {
      'Success': 'status-success',
      'Processing': 'status-processing',
      'Queueing': 'status-queuing',
      'Preparing': 'status-processing',
      'Fail': 'status-failed'
    };
    return statusMap[status] || '';
  };

  return (
    <Card
      className={`video-task-card ${getStatusClassName(task.status)} ${loading ? 'loading' : ''} ${className || ''}`}
      size="small"
      loading={loading}
      hoverable
      actions={[
        // 预览按钮
        <Tooltip title={t('Preview')} key="preview">
          <Button 
            type="text" 
            icon={<EyeOutlined />}
            onClick={() => onPreview?.(task)}
            disabled={!isCompleted || !task.thumbnail_url}
          />
        </Tooltip>,
        
        // 播放按钮
        <Tooltip title={t('Play')} key="play">
          <Button 
            type="text" 
            icon={<PlayCircleOutlined />}
            onClick={() => onPlay?.(task)}
            disabled={!isCompleted || !task.video_url}
          />
        </Tooltip>,
        
        // 下载按钮
        <Tooltip title={t('Download')} key="download">
          <Button 
            type="text" 
            icon={<DownloadOutlined />}
            onClick={() => onDownload?.(task)}
            disabled={!isCompleted || !task.video_url}
          />
        </Tooltip>,
        
        // 刷新按钮（处理中状态）
        isProcessing && (
          <Tooltip title={t('Refresh Status')} key="refresh">
            <Button 
              type="text" 
              icon={<ReloadOutlined />}
              onClick={() => onRefresh?.(task)}
            />
          </Tooltip>
        ),
        
      ].filter(Boolean)}
    >
      {/* 头部信息 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Tag color={statusInfo.color} icon={statusInfo.icon} className="task-status-tag">
              {statusInfo.text}
            </Tag>
            <Text className="task-id-text">
              ID: {task.id}
            </Text>
          </div>
          <Text className="task-time-text">
            {formatTime(task.created_at)}
          </Text>
        </div>
        
        {/* 缩略图 */}
        {task.thumbnail_url && (
          <div className="thumbnail-container">
            <Image
              src={task.thumbnail_url}
              alt="Video thumbnail"
              style={{ 
                width: '60px', 
                height: '40px', 
                objectFit: 'cover'
              }}
              preview={false}
            />
          </div>
        )}
      </div>

      {/* 进度条 */}
      {isProcessing && (
        <div style={{ marginBottom: '12px' }}>
          <Progress 
            percent={statusInfo.progress} 
            size="small" 
            strokeColor={{
              '0%': '#FF8C00',
              '100%': '#ff7a00',
            }}
            trailColor="rgba(255, 255, 255, 0.1)"
            format={(percent) => `${statusInfo.text} ${percent}%`}
          />
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            marginTop: '4px',
            fontSize: '11px',
            color: 'rgba(255, 255, 255, 0.6)'
          }}>
            <span>{statusInfo.text}</span>
            <span>
              {task.status === 'Processing' && 'Est. 2-3 min remaining'}
              {task.status === 'Queueing' && 'Waiting in queue...'}
              {task.status === 'Preparing' && 'Starting generation...'}
            </span>
          </div>
        </div>
      )}

      {/* 提示词 */}
      <div style={{ marginBottom: '12px' }}>
        <div className="prompt-title">
          {t('Prompt')}:
        </div>
        <Paragraph 
          ellipsis={{ rows: 2, expandable: true }}
          style={{ margin: 0 }}
        >
          {task.prompt || t('No prompt')}
        </Paragraph>
      </div>

      <Divider />

      {/* 参数信息 */}
      <div className="task-params-grid">
        <div className="param-item">
          <span className="param-label">{t('Model')}</span>
          <span className="param-value">{task.model}</span>
        </div>
        <div className="param-item">
          <span className="param-label">{t('Duration')}</span>
          <span className="param-value">{task.duration}s</span>
        </div>
        <div className="param-item">
          <span className="param-label">{t('Resolution')}</span>
          <span className="param-value">{task.resolution}</span>
        </div>
        <div className="param-item">
          <span className="param-label">{t('Type')}</span>
          <span className="param-value">{task.task_type === 'text_to_video' ? t('Text to Video') : t('Image to Video')}</span>
        </div>
      </div>

      {/* 运镜信息 */}
      {task.camera_movements && task.camera_movements.length > 0 && (
        <div className="camera-movements-info">
          <span className="camera-movements-label">
            {t('Camera')}: 
          </span>
          <span className="camera-movements-value">
            {formatCameraMovements(task.camera_movements)}
          </span>
        </div>
      )}

      {/* 积分信息 */}
      <div className="credits-info">
        <Space size="small">
          <span className="credits-label">
            {t('Credits Used')}: 
          </span>
          <span className="credits-consumed">
            {task.credits_consumed}
          </span>
          {task.credits_refunded > 0 && (
            <>
              <span className="credits-label">
                {t('Refunded')}: 
              </span>
              <span className="credits-refunded">
                {task.credits_refunded}
              </span>
            </>
          )}
        </Space>
      </div>

      {/* 错误信息 */}
      {isFailed && task.error_message && (
        <div className="error-info">
          <span className="error-text">
            {t('Error')}: {task.error_message}
          </span>
        </div>
      )}
    </Card>
  );
};

export default VideoTaskCard;
