import React, { useState } from 'react';
import { Button, Tag, Typography, Tooltip, Popover } from 'antd';
import { 
  PlayCircleOutlined, 
  DownloadOutlined, 
  InfoCircleOutlined,
  FullscreenOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LoadingOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { VideoTask } from '../../types/video';
import { VideoService } from '../../services/videoService';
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
  const [isHovering, setIsHovering] = useState(false);

  // 获取状态信息
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'Success':
        return { 
          color: 'success', 
          icon: <CheckCircleOutlined />, 
          text: t('Completed')
        };
      case 'Processing':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('Generating')
        };
      case 'DOWNLOADING':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('Downloading')
        };
      case 'Queueing':
        return { 
          color: 'default', 
          icon: <ClockCircleOutlined />, 
          text: t('Queued')
        };
      case 'Preparing':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('Preparing')
        };
      case 'Fail':
        return { 
          color: 'error', 
          icon: <ExclamationCircleOutlined />, 
          text: t('Failed')
        };
      default:
        return { 
          color: 'default', 
          icon: <ClockCircleOutlined />, 
          text: t('Unknown')
        };
    }
  };

  const statusInfo = getStatusInfo(task.status);
  const isCompleted = task.status === 'Success';
  const isFailed = task.status === 'Fail';
  const isProcessing = ['Preparing', 'Queueing', 'Processing', 'DOWNLOADING'].includes(task.status);

  // 格式化时间
  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleString();
  };

  // 格式化运镜方式
  const formatCameraMovements = (movements: string[] | null) => {
    if (!movements || movements.length === 0) return t('None');
    return movements.slice(0, 3).join(', ') + (movements.length > 3 ? '...' : '');
  };

  // 详细信息内容
  const infoContent = (
    <div style={{ maxWidth: '300px', padding: '8px 0' }}>
      <div style={{ marginBottom: '12px' }}>
        <Text strong style={{ color: '#FF8C00', fontSize: '14px' }}>
          {t('Task Details')}
        </Text>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
        <div>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Created')}</Text>
          <div style={{ color: '#fff', fontSize: '12px' }}>{formatTime(task.created_at)}</div>
        </div>
        <div>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Model')}</Text>
          <div style={{ color: '#fff', fontSize: '12px' }}>{task.model}</div>
        </div>
        <div>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Duration')}</Text>
          <div style={{ color: '#fff', fontSize: '12px' }}>{task.duration}s</div>
        </div>
        <div>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Resolution')}</Text>
          <div style={{ color: '#fff', fontSize: '12px' }}>{task.resolution}</div>
        </div>
      </div>

      {task.prompt && (
        <div style={{ marginBottom: '12px' }}>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Prompt')}</Text>
          <Paragraph 
            ellipsis={{ rows: 3, expandable: false }}
            style={{ margin: 0, color: '#fff', fontSize: '12px', lineHeight: '16px' }}
          >
            {task.prompt}
          </Paragraph>
        </div>
      )}

      {task.camera_movements && task.camera_movements.length > 0 && (
        <div style={{ marginBottom: '12px' }}>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Camera Movements')}</Text>
          <div style={{ color: '#fff', fontSize: '12px' }}>
            {formatCameraMovements(task.camera_movements)}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Text style={{ color: '#888', fontSize: '12px' }}>{t('Credits')}: </Text>
          <Text style={{ color: '#FF8C00', fontSize: '12px', fontWeight: 'bold' }}>
            {task.credits_consumed}
          </Text>
        </div>
        <Tag 
          color={statusInfo.color} 
          icon={statusInfo.icon}
          style={{ fontSize: '11px', margin: 0 }}
        >
          {statusInfo.text}
        </Tag>
      </div>

      {isFailed && task.error_message && (
        <div style={{ marginTop: '8px', padding: '8px', background: 'rgba(255, 77, 79, 0.1)', borderRadius: '4px' }}>
          <Text style={{ color: '#ff4d4f', fontSize: '12px' }}>
            {t('Error')}: {task.error_message}
          </Text>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`video-task-card-container ${className || ''}`}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      style={{
        position: 'relative',
        borderRadius: '12px',
        overflow: 'hidden',
        marginBottom: '16px',
        background: 'rgba(255, 255, 255, 0.05)',
        border: '1px solid rgba(255, 140, 0, 0.2)',
        transition: 'all 0.3s ease'
      }}
    >
      {/* 首帧图 */}
      <div style={{ 
        position: 'relative', 
        aspectRatio: '16/9',
        background: task.thumbnail_url 
          ? `url(${VideoService.processThumbnailUrl(task.thumbnail_url)}) center/cover` 
          : 'linear-gradient(135deg, #1a1a1a, #333)',
        borderRadius: '12px',
        overflow: 'hidden'
      }}>
        {/* 处理中的状态覆盖层 */}
        {isProcessing && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <LoadingOutlined style={{ fontSize: '32px', color: '#FF8C00' }} />
            <Text style={{ color: '#fff', fontSize: '14px' }}>{statusInfo.text}</Text>
          </div>
        )}

        {/* 失败状态覆盖层 */}
        {isFailed && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(255, 77, 79, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <ExclamationCircleOutlined style={{ fontSize: '32px', color: '#ff4d4f' }} />
            <Text style={{ color: '#ff4d4f', fontSize: '14px' }}>{statusInfo.text}</Text>
          </div>
        )}

        {/* 播放按钮（仅成功状态显示） */}
        {isCompleted && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            opacity: isHovering ? 1 : 0.8,
            transition: 'all 0.3s ease'
          }}>
            <Button
              type="primary"
              shape="circle"
              size="large"
              icon={<PlayCircleOutlined />}
              onClick={() => onPlay?.(task)}
              style={{
                width: '60px',
                height: '60px',
                fontSize: '24px',
                backgroundColor: 'rgba(255, 140, 0, 0.9)',
                borderColor: '#FF8C00',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
              }}
            />
          </div>
        )}

        {/* 播放控件（hover时显示） */}
        {isCompleted && isHovering && (
          <div style={{
            position: 'absolute',
            bottom: '8px',
            right: '8px',
            display: 'flex',
            gap: '8px',
            opacity: isHovering ? 1 : 0,
            transition: 'opacity 0.3s ease'
          }}>
            <Tooltip title={t('Fullscreen')}>
              <Button
                type="text"
                size="small"
                icon={<FullscreenOutlined />}
                onClick={() => onPlay?.(task)}
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                  color: 'white',
                  border: 'none'
                }}
              />
            </Tooltip>
            <Tooltip title={t('Download')}>
              <Button
                type="text"
                size="small"
                icon={<DownloadOutlined />}
                onClick={() => onDownload?.(task)}
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                  color: 'white',
                  border: 'none'
                }}
              />
            </Tooltip>
          </div>
        )}

        {/* 信息icon（右上角） */}
        <Popover 
          content={infoContent}
          title={null}
          trigger="hover"
          placement="left"
          overlayStyle={{
            backgroundColor: 'rgba(26, 26, 26, 0.95)',
            backdropFilter: 'blur(10px)'
          }}
          overlayInnerStyle={{
            backgroundColor: 'rgba(26, 26, 26, 0.95)',
            color: 'white'
          }}
        >
          <Button
            type="text"
            size="small"
            icon={<InfoCircleOutlined />}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              backgroundColor: 'rgba(0, 0, 0, 0.6)',
              color: 'white',
              border: 'none',
              opacity: isHovering ? 1 : 0.7,
              transition: 'opacity 0.3s ease'
            }}
          />
        </Popover>
      </div>
    </div>
  );
};

export default VideoTaskCard;
