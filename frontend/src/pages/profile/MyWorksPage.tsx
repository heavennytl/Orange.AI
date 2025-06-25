import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Button,
  Image,
  Modal,
  message,
  Spin,
  Typography,
  Tag,
  Space,
  Dropdown,
  Empty,
  Pagination,
} from 'antd';
import {
  PlayCircleOutlined,
  DownloadOutlined,
  DeleteOutlined,
  EyeOutlined,
  MoreOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import VideoPlayer from '../../components/video/VideoPlayer';
import { VideoService } from '../../services/videoService';
import { VideoTask } from '../../types/video';

const { Title, Text, Paragraph } = Typography;

interface MyWorksPageProps {}

export const MyWorksPage: React.FC<MyWorksPageProps> = () => {
  const { t } = useTranslation();
  const [works, setWorks] = useState<VideoTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [previewModal, setPreviewModal] = useState(false);
  const [selectedWork, setSelectedWork] = useState<VideoTask | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  
  const pageSize = 12; // 每页显示12个作品 (3x4网格)

  useEffect(() => {
    loadWorks();
  }, [currentPage]);

  const loadWorks = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * pageSize;
      const response = await VideoService.getMyWorks({
        limit: pageSize,
        offset,
        status_filter: 'SUCCESS', // 只显示成功的作品
      });
      
      setWorks(response);
      // 这里假设后端会返回总数，如果没有可以通过另一个API获取
      // setTotal(response.total);
      setTotal(response.length < pageSize ? offset + response.length : offset + pageSize + 1);
    } catch (error) {
      console.error('加载作品失败:', error);
      message.error(t('加载作品失败'));
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = (work: VideoTask) => {
    setSelectedWork(work);
    setPreviewModal(true);
  };

  const handleDownload = async (work: VideoTask) => {
    try {
      message.loading(t('准备下载...'));
      const downloadUrl = await VideoService.getDownloadLink(work.id);
      
      // 创建隐藏的下载链接
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `orange-ai-video-${work.id}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      message.success(t('下载开始'));
    } catch (error) {
      console.error('下载失败:', error);
      message.error(t('下载失败'));
    }
  };

  const handleDelete = async (work: VideoTask) => {
    Modal.confirm({
      title: t('确认删除'),
      content: t('确定要删除这个视频作品吗？此操作不可恢复。'),
      okText: t('删除'),
      cancelText: t('取消'),
      okType: 'danger',
      onOk: async () => {
        setDeletingId(work.id);
        try {
          await VideoService.deleteTaskById(work.id);
          message.success(t('删除成功'));
          loadWorks(); // 重新加载列表
        } catch (error) {
          console.error('删除失败:', error);
          message.error(t('删除失败'));
        } finally {
          setDeletingId(null);
        }
      },
    });
  };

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
        label: t('预览'),
        onClick: () => handlePreview(work),
      },
      {
        key: 'download',
        icon: <DownloadOutlined />,
        label: t('下载'),
        onClick: () => handleDownload(work),
      },
      {
        type: 'divider' as const,
      },
      {
        key: 'delete',
        icon: <DeleteOutlined />,
        label: t('删除'),
        danger: true,
        onClick: () => handleDelete(work),
      },
    ],
  });

  if (loading && works.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>
          <Text>{t('加载中...')}</Text>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>
          <VideoCameraOutlined style={{ marginRight: 8 }} />
          {t('我的作品')}
        </Title>
        <Text type="secondary">
          {t('管理您创建的所有视频作品，最多显示20个最新作品')}
        </Text>
      </div>

      {/* 作品网格 */}
      {works.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={t('还没有作品')}
          style={{ marginTop: 60 }}
        >
          <Button type="primary" href="/workspace">
            {t('开始创作')}
          </Button>
        </Empty>
      ) : (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            {works.map((work) => (
              <Col xs={24} sm={12} md={8} lg={6} key={work.id}>
                <Card
                  hoverable
                  loading={loading}
                  cover={
                    <div 
                      style={{ 
                        position: 'relative', 
                        paddingTop: '56.25%', // 16:9 aspect ratio
                        backgroundColor: '#f5f5f5',
                        overflow: 'hidden',
                      }}
                    >
                      {work.thumbnail_url ? (
                        <Image
                          src={work.thumbnail_url}
                          alt={work.prompt ? work.prompt.substring(0, 50) : 'Video thumbnail'}
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                          }}
                          preview={false}
                        />
                      ) : (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#f0f0f0',
                          }}
                        >
                          <VideoCameraOutlined 
                            style={{ fontSize: 32, color: '#d9d9d9' }} 
                          />
                        </div>
                      )}
                      
                      {/* 播放按钮悬浮层 */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'rgba(0, 0, 0, 0.3)',
                          opacity: 0,
                          transition: 'opacity 0.3s',
                          cursor: 'pointer',
                        }}
                        className="work-overlay"
                        onMouseEnter={(e) => {
                          e.currentTarget.style.opacity = '1';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        onClick={() => handlePreview(work)}
                      >
                        <PlayCircleOutlined 
                          style={{ 
                            fontSize: 48, 
                            color: 'white',
                            textShadow: '0 2px 4px rgba(0,0,0,0.5)',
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
                      onClick={() => handlePreview(work)}
                    >
                      {t('预览')}
                    </Button>,
                    <Button
                      key="download"
                      type="text"
                      icon={<DownloadOutlined />}
                      onClick={() => handleDownload(work)}
                    >
                      {t('下载')}
                    </Button>,
                    <Dropdown
                      key="more"
                      menu={getActionMenu(work)}
                      trigger={['click']}
                    >
                      <Button
                        type="text"
                        icon={<MoreOutlined />}
                        loading={deletingId === work.id}
                      />
                    </Dropdown>,
                  ]}
                  styles={{
                    cover: {
                      position: 'relative',
                    },
                  }}
                >
                  <Card.Meta
                    title={
                      <Paragraph
                        ellipsis={{ rows: 2 }}
                        style={{ marginBottom: 8, minHeight: 44 }}
                      >
                        {work.prompt}
                      </Paragraph>
                    }
                    description={
                      <Space direction="vertical" size={4} style={{ width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {work.model}
                          </Text>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {work.resolution}
                          </Text>
                        </div>
                        
                        {work.file_size && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {formatFileSize(work.file_size)}
                          </Text>
                        )}
                        
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {new Date(work.created_at).toLocaleDateString()}
                        </Text>
                      </Space>
                    }
                  />
                </Card>
              </Col>
            ))}
          </Row>

          {/* 分页 */}
          {total > pageSize && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <Pagination
                current={currentPage}
                total={total}
                pageSize={pageSize}
                onChange={setCurrentPage}
                showSizeChanger={false}
                showQuickJumper
                showTotal={(total, range) =>
                  t(`第 {{start}}-{{end}} 个，共 {{total}} 个作品`, {
                    start: range[0],
                    end: range[1],
                    total,
                  })
                }
              />
            </div>
          )}
        </>
      )}

      {/* 视频预览弹窗 */}
      <Modal
        title={t('视频预览')}
        open={previewModal}
        onCancel={() => setPreviewModal(false)}
        footer={[
          <Button key="download" type="primary" icon={<DownloadOutlined />} onClick={() => selectedWork && handleDownload(selectedWork)}>
            {t('下载')}
          </Button>,
          <Button key="close" onClick={() => setPreviewModal(false)}>
            {t('关闭')}
          </Button>,
        ]}
        width="80%"
        style={{ maxWidth: 800 }}
      >
        {selectedWork && (
          <div>
            <VideoPlayer
              src={selectedWork.video_url || ''}
              poster={selectedWork.thumbnail_url}
              title={selectedWork.prompt}
              controls
              autoPlay={false}
            />
            
            <div style={{ marginTop: 16 }}>
              <Title level={4}>{t('作品信息')}</Title>
              <Row gutter={16}>
                <Col span={12}>
                  <Text strong>{t('模型')}：</Text>
                  <Text>{selectedWork.model}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>{t('分辨率')}：</Text>
                  <Text>{selectedWork.resolution}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>{t('时长')}：</Text>
                  <Text>{selectedWork.video_duration ? formatDuration(selectedWork.video_duration) : 'N/A'}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>{t('文件大小')}：</Text>
                  <Text>{selectedWork.file_size ? formatFileSize(selectedWork.file_size) : 'N/A'}</Text>
                </Col>
                <Col span={24} style={{ marginTop: 8 }}>
                  <Text strong>{t('提示词')}：</Text>
                  <Paragraph style={{ marginTop: 4 }}>
                    {selectedWork.prompt}
                  </Paragraph>
                </Col>
                {selectedWork.camera_movements && selectedWork.camera_movements.length > 0 && (
                  <Col span={24} style={{ marginTop: 8 }}>
                    <Text strong>{t('运镜方式')}：</Text>
                    <div style={{ marginTop: 4 }}>
                      {selectedWork.camera_movements.map((movement, index) => (
                        <Tag key={index} color="blue">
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
    </div>
  );
};
