import React from 'react';
import { Card, Button, Progress, Tag, Typography, Space, Image, Tooltip, Divider } from 'antd';
import { 
  PlayCircleOutlined, 
  DownloadOutlined, 
  DeleteOutlined, 
  ReloadOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LoadingOutlined,
  EyeOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { VideoTask } from '../../types/video';

const { Text, Paragraph } = Typography;

interface VideoTaskCardProps {
  task: VideoTask;
  onPlay?: (task: VideoTask) => void;
  onDownload?: (task: VideoTask) => void;
  onDelete?: (task: VideoTask) => void;
  onRefresh?: (task: VideoTask) => void;
  onPreview?: (task: VideoTask) => void;
  loading?: boolean;
  className?: string;
}

const VideoTaskCard: React.FC<VideoTaskCardProps> = ({
  task,
  onPlay,
  onDownload,
  onDelete,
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
          text: t('已完成'), 
          progress: 100 
        };
      case 'Processing':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('生成中'), 
          progress: 60 
        };
      case 'Queueing':
        return { 
          color: 'default', 
          icon: <ClockCircleOutlined />, 
          text: t('排队中'), 
          progress: 20 
        };
      case 'Preparing':
        return { 
          color: 'processing', 
          icon: <LoadingOutlined spin />, 
          text: t('准备中'), 
          progress: 10 
        };
      case 'Fail':
        return { 
          color: 'error', 
          icon: <ExclamationCircleOutlined />, 
          text: t('生成失败'), 
          progress: 0 
        };
      default:
        return { 
          color: 'default', 
          icon: <ClockCircleOutlined />, 
          text: t('未知状态'), 
          progress: 0 
        };
    }
  };

  const statusInfo = getStatusInfo(task.status);
  const isCompleted = task.status === 'Success';
  const isFailed = task.status === 'Fail';
  const isProcessing = ['Processing', 'Queueing', 'Preparing'].includes(task.status);

  // 格式化创建时间
  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleString();
  };

  // 格式化运镜方式
  const formatCameraMovements = (movements: string[] | null) => {
    if (!movements || movements.length === 0) return t('无');
    return movements.slice(0, 3).join(', ') + (movements.length > 3 ? '...' : '');
  };

  return (
    <Card
      className={className}
      size="small"
      loading={loading}
      style={{ 
        marginBottom: '12px', 
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        transition: 'all 0.3s ease'
      }}
      bodyStyle={{ padding: '16px' }}
      hoverable
      actions={[
        // 预览按钮
        <Tooltip title={t('预览')} key="preview">
          <Button 
            type="text" 
            icon={<EyeOutlined />}
            onClick={() => onPreview?.(task)}
            disabled={!isCompleted || !task.thumbnail_url}
          />
        </Tooltip>,
        
        // 播放按钮
        <Tooltip title={t('播放')} key="play">
          <Button 
            type="text" 
            icon={<PlayCircleOutlined />}
            onClick={() => onPlay?.(task)}
            disabled={!isCompleted || !task.video_url}
          />
        </Tooltip>,
        
        // 下载按钮
        <Tooltip title={t('下载')} key="download">
          <Button 
            type="text" 
            icon={<DownloadOutlined />}
            onClick={() => onDownload?.(task)}
            disabled={!isCompleted || !task.video_url}
          />
        </Tooltip>,
        
        // 刷新按钮（处理中状态）
        isProcessing && (
          <Tooltip title={t('刷新状态')} key="refresh">
            <Button 
              type="text" 
              icon={<ReloadOutlined />}
              onClick={() => onRefresh?.(task)}
            />
          </Tooltip>
        ),
        
        // 删除按钮
        <Tooltip title={t('删除')} key="delete">
          <Button 
            type="text" 
            danger 
            icon={<DeleteOutlined />}
            onClick={() => onDelete?.(task)}
          />
        </Tooltip>
      ].filter(Boolean)}
    >
      {/* 头部信息 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Tag color={statusInfo.color} icon={statusInfo.icon}>
              {statusInfo.text}
            </Tag>
            <Text type="secondary" style={{ fontSize: '12px' }}>
              ID: {task.id}
            </Text>
          </div>
          <Text type="secondary" style={{ fontSize: '11px' }}>
            {formatTime(task.created_at)}
          </Text>
        </div>
        
        {/* 缩略图 */}
        {task.thumbnail_url && (
          <Image
            src={task.thumbnail_url}
            alt="视频缩略图"
            style={{ 
              width: '60px', 
              height: '40px', 
              objectFit: 'cover',
              borderRadius: '4px'
            }}
            preview={false}
          />
        )}
      </div>

      {/* 进度条 */}
      {isProcessing && (
        <Progress 
          percent={statusInfo.progress} 
          size="small" 
          strokeColor="#ff6b35"
          style={{ marginBottom: '12px' }}
        />
      )}

      {/* 提示词 */}
      <div style={{ marginBottom: '12px' }}>
        <Text strong style={{ fontSize: '13px', display: 'block', marginBottom: '4px' }}>
          {t('提示词')}:
        </Text>
        <Paragraph 
          ellipsis={{ rows: 2, expandable: true }}
          style={{ 
            margin: 0, 
            fontSize: '12px', 
            color: '#666',
            lineHeight: '1.4'
          }}
        >
          {task.prompt || t('无提示词')}
        </Paragraph>
      </div>

      <Divider style={{ margin: '12px 0' }} />

      {/* 参数信息 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px' }}>
        <div>
          <Text type="secondary">{t('模型')}: </Text>
          <Text>{task.model}</Text>
        </div>
        <div>
          <Text type="secondary">{t('时长')}: </Text>
          <Text>{task.duration}s</Text>
        </div>
        <div>
          <Text type="secondary">{t('分辨率')}: </Text>
          <Text>{task.resolution}</Text>
        </div>
        <div>
          <Text type="secondary">{t('类型')}: </Text>
          <Text>{task.task_type === 'text_to_video' ? t('文生视频') : t('图生视频')}</Text>
        </div>
      </div>

      {/* 运镜信息 */}
      {task.camera_movements && task.camera_movements.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          <Text type="secondary" style={{ fontSize: '11px' }}>
            {t('运镜')}: 
          </Text>
          <Text style={{ fontSize: '11px' }}>
            {formatCameraMovements(task.camera_movements)}
          </Text>
        </div>
      )}

      {/* 积分信息 */}
      <div style={{ 
        marginTop: '12px', 
        padding: '8px', 
        backgroundColor: '#f5f5f5', 
        borderRadius: '4px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Space size="small">
          <Text type="secondary" style={{ fontSize: '11px' }}>
            {t('消耗积分')}: 
          </Text>
          <Text style={{ fontSize: '11px', color: '#ff6b35' }}>
            {task.credits_consumed}
          </Text>
          {task.credits_refunded > 0 && (
            <>
              <Text type="secondary" style={{ fontSize: '11px' }}>
                {t('退还')}: 
              </Text>
              <Text style={{ fontSize: '11px', color: '#52c41a' }}>
                {task.credits_refunded}
              </Text>
            </>
          )}
        </Space>
      </div>

      {/* 错误信息 */}
      {isFailed && task.error_message && (
        <div style={{ 
          marginTop: '8px', 
          padding: '8px', 
          backgroundColor: '#fff2f0', 
          borderRadius: '4px',
          borderLeft: '3px solid #ff4d4f'
        }}>
          <Text type="danger" style={{ fontSize: '11px' }}>
            {t('错误')}: {task.error_message}
          </Text>
        </div>
      )}
    </Card>
  );
};

export default VideoTaskCard;
