/**
 * 博客详情页
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Button, Spin } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import Header from '../../components/layout/Header';

const { Title, Paragraph, Text } = Typography;

const BlogDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const isZh = i18n.language === 'zh';
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [isContentLoaded, setIsContentLoaded] = useState(false);

  // 博客文章元数据
  const blogPosts = {
    '1_optimized': {
      id: 1,
      title: 'AI视频生成的力量：变革内容创作',
      titleEn: 'The Power of AI Video Generation: Transforming Content Creation',
      date: '2024-01-15',
      author: 'Orange.ai Team'
    },
    '2_optimized': {
      id: 2,
      title: 'AI视频生成：内容创作者的终极工具',
      titleEn: 'AI Video Generation: The Ultimate Tool for Content Creators',
      date: '2024-01-10',
      author: 'Orange.ai Team'
    },
    '3_optimized': {
      id: 3,
      title: '探索AI视频生成：无限创意可能性',
      titleEn: 'Exploring AI Video Generation: Unlimited Creative Possibilities',
      date: '2024-01-05',
      author: 'Orange.ai Team'
    }
  };

  const currentPost = slug ? blogPosts[slug as keyof typeof blogPosts] : null;

  // 加载文章内容
  useEffect(() => {
    const loadContent = async () => {
      if (!slug) {
        setError('文章不存在');
        setLoading(false);
        return;
      }

      // 检查是否是有效的文章slug
      if (!['1_optimized', '2_optimized', '3_optimized'].includes(slug)) {
        setError('文章不存在');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');
        setIsContentLoaded(false);

        // 根据语言状态选择文件
        const fileName = isZh ? `${slug}_zh.txt` : `${slug}.txt`;
        const response = await fetch(`/blogs/${fileName}`);

        if (!response.ok) {
          // 如果中文文件不存在，尝试加载英文文件
          if (isZh) {
            const fallbackResponse = await fetch(`/blogs/${slug}.txt`);
            if (!fallbackResponse.ok) {
              throw new Error('文章内容加载失败');
            }
            const text = await fallbackResponse.text();
            setTimeout(() => {
              setContent(text);
              setIsContentLoaded(true);
              setError('');
              setLoading(false);
            }, 100);
            return;
          }
          throw new Error('文章内容加载失败');
        }

        const text = await response.text();

        // 添加小延迟确保内容稳定显示
        setTimeout(() => {
          setContent(text);
          setIsContentLoaded(true);
          setError('');
          setLoading(false);
        }, 100);

      } catch (err) {
        console.error('加载文章内容失败:', err);
        setError('文章内容加载失败');
        setContent('');
        setIsContentLoaded(false);
        setLoading(false);
      }
    };

    loadContent();
  }, [slug, isZh]); // 依赖slug和语言状态

  const handleBack = () => {
    navigate('/blog');
  };

  // 加载状态 - 只有在真正加载中且内容未加载时才显示loading
  if (loading && !isContentLoaded) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a' }}>
        <Header />
        <div style={{
          maxWidth: 800,
          margin: '0 auto',
          padding: '40px 20px',
          color: '#ffffff',
          textAlign: 'center'
        }}>
          <Spin size="large" />
          <div style={{ marginTop: 16, color: '#ffffff' }}>
            {isZh ? '加载中...' : 'Loading...'}
          </div>
        </div>
      </div>
    );
  }

  // 错误状态或文章不存在
  if (error) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a' }}>
        <Header />
        <div style={{
          maxWidth: 800,
          margin: '0 auto',
          padding: '40px 20px',
          color: '#ffffff',
          textAlign: 'center'
        }}>
          <Title level={2} style={{ color: '#ffffff', marginBottom: 24 }}>
            {error}
          </Title>
          <Button
            type="primary"
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
          >
            {isZh ? '返回博客列表' : 'Back to Blog List'}
          </Button>
        </div>
      </div>
    );
  }

  // 如果没有找到对应的文章元数据，但没有错误，说明slug无效
  if (!currentPost) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a' }}>
        <Header />
        <div style={{
          maxWidth: 800,
          margin: '0 auto',
          padding: '40px 20px',
          color: '#ffffff',
          textAlign: 'center'
        }}>
          <Title level={2} style={{ color: '#ffffff', marginBottom: 24 }}>
            {isZh ? '文章不存在' : 'Article Not Found'}
          </Title>
          <Button
            type="primary"
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
            style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
          >
            {isZh ? '返回博客列表' : 'Back to Blog List'}
          </Button>
        </div>
      </div>
    );
  }

  const title = isZh ? currentPost.title : currentPost.titleEn;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a' }}>
      <Header />

      <div style={{
        maxWidth: 800,
        margin: '0 auto',
        padding: '40px 20px',
        color: '#ffffff'
      }}>
        {/* 返回按钮 */}
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          style={{
            color: '#FF8C00',
            marginBottom: 32,
            fontSize: 16
          }}
        >
          {isZh ? '返回博客列表' : 'Back to Blog List'}
        </Button>

        {/* 文章头部 */}
        <div style={{ marginBottom: 48, textAlign: 'left' }}>
          <Title level={1} style={{
            color: '#ffffff',
            fontSize: 42,
            marginBottom: 24,
            lineHeight: '52px',
            fontWeight: 'bold',
            textAlign: 'left'
          }}>
            {title}
          </Title>

          {/* 文章元信息 */}
          <div style={{
            display: 'flex',
            gap: 32,
            alignItems: 'center',
            fontSize: 16,
            color: '#999999',
            marginBottom: 32,
            paddingBottom: 24,
            borderBottom: '1px solid #333333'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#FF8C00' }}>✍️</span>
              <Text style={{ color: '#cccccc', fontSize: 16 }}>{currentPost.author}</Text>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ color: '#FF8C00' }}>📅</span>
              <Text style={{ color: '#cccccc', fontSize: 16 }}>{currentPost.date}</Text>
            </div>
          </div>
        </div>

        {/* 文章内容 */}
        <div style={{
          color: '#ffffff',
          fontSize: 18,
          lineHeight: '32px',
          textAlign: 'left'
        }}>
          {content.split('\n').map((line, index) => {
            if (line.trim() === '') {
              return <div key={index} style={{ height: '20px' }} />;
            }

            // 检测标题（以##开头）
            if (line.startsWith('## ')) {
              return (
                <Title key={index} level={2} style={{
                  color: '#FF8C00',
                  marginTop: 48,
                  marginBottom: 24,
                  fontSize: 32,
                  fontWeight: 'bold',
                  textAlign: 'left'
                }}>
                  {line.replace('## ', '')}
                </Title>
              );
            }

            // 检测子标题（以###开头）
            if (line.startsWith('### ')) {
              return (
                <Title key={index} level={3} style={{
                  color: '#ffffff',
                  marginTop: 36,
                  marginBottom: 18,
                  fontSize: 24,
                  fontWeight: 'bold',
                  textAlign: 'left'
                }}>
                  {line.replace('### ', '')}
                </Title>
              );
            }

            // 普通段落
            return (
              <Paragraph key={index} style={{
                color: '#e0e0e0',
                fontSize: 18,
                lineHeight: '32px',
                marginBottom: 24,
                textAlign: 'left'
              }}>
                {line}
              </Paragraph>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BlogDetailPage;
