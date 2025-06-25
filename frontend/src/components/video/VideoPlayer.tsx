import React, { useRef, useEffect } from 'react';
import { Typography } from 'antd';

const { Text } = Typography;

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  width?: string | number;
  height?: string | number;
  autoPlay?: boolean;
  controls?: boolean;
  loop?: boolean;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  poster,
  title,
  width = '100%',
  height = 'auto',
  autoPlay = false,
  controls = true,
  loop = false
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && autoPlay) {
      videoRef.current.play().catch(error => {
        console.warn('视频自动播放失败:', error);
      });
    }
  }, [autoPlay, src]);

  if (!src) {
    return (
      <div style={{ 
        textAlign: 'center', 
        padding: '40px',
        backgroundColor: '#f5f5f5',
        borderRadius: '8px'
      }}>
        <Text type="secondary">暂无视频内容</Text>
      </div>
    );
  }

  return (
    <div style={{ textAlign: 'center' }}>
      {title && (
        <div style={{ marginBottom: '16px' }}>
          <Text strong>{title}</Text>
        </div>
      )}
      
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        width={width}
        height={height}
        controls={controls}
        loop={loop}
        style={{
          maxWidth: '100%',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}
        onError={(e) => {
          console.error('视频加载失败:', e);
        }}
      >
        您的浏览器不支持视频播放
      </video>
    </div>
  );
};

export default VideoPlayer;
