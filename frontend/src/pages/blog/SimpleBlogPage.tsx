/**
 * 简化版博客页面
 */
import React from 'react';
import { Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/layout/Header';

const { Title, Paragraph } = Typography;

const SimpleBlogPage: React.FC = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const isZh = i18n.language === 'zh';

  // 实际博客文章数据
  const blogPosts = [
    {
      id: 1,
      slug: '1_optimized',
      title: 'AI视频生成的力量：变革内容创作',
      titleEn: 'The Power of AI Video Generation: Transforming Content Creation',
      excerpt: '在当今快节奏的数字环境中，内容创作者面临着快速高效制作高质量视频的压力。AI视频生成技术为各行业的创作者提供了前所未有的速度和便利。',
      excerptEn: 'In today\'s fast-paced digital landscape, content creators face increasing pressure to produce high-quality videos quickly and efficiently. This is where AI video generation technology shines.',
      date: '2024-01-15',
      author: 'Orange.ai Team'
    },
    {
      id: 2,
      slug: '2_optimized',
      title: 'AI视频生成：内容创作者的终极工具',
      titleEn: 'AI Video Generation: The Ultimate Tool for Content Creators',
      excerpt: '内容创作领域的竞争从未如此激烈。AI视频生成技术已成为强大的解决方案，帮助内容创作者比传统方法更快、更有效地制作引人入胜的视频。',
      excerptEn: 'The content creation landscape has never been more competitive. AI video generation technology has emerged as a powerful solution for creating engaging videos faster and more effectively.',
      date: '2024-01-10',
      author: 'Orange.ai Team'
    },
    {
      id: 3,
      slug: '3_optimized',
      title: '探索AI视频生成：无限创意可能性',
      titleEn: 'Exploring AI Video Generation: Unlimited Creative Possibilities',
      excerpt: '视频内容已成为数字传播的主导力量。随着人工智能技术的进步，AI视频生成正在重塑我们创建、消费和思考视频内容的方式。',
      excerptEn: 'Video content has become the dominant force in digital communication. As AI technology advances, AI video generation is reshaping how we create and think about video content.',
      date: '2024-01-05',
      author: 'Orange.ai Team'
    }
  ];

  // 处理文章点击
  const handlePostClick = (slug: string) => {
    navigate(`/blog/${slug}`);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0a0a' }}>
      <Header />

      <div style={{
        maxWidth: 800,
        margin: '0 auto',
        padding: '40px 20px',
        color: '#ffffff'
      }}>
        {/* 文章列表 */}
        <div style={{ textAlign: 'left' }}>
          {blogPosts.map((post) => (
            <div
              key={post.id}
              style={{
                backgroundColor: '#1a1a1a',
                border: '1px solid #333333',
                borderRadius: 12,
                marginBottom: 24,
                padding: 32,
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
              }}
              onClick={() => handlePostClick(post.slug)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#FF8C00';
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(255, 140, 0, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#333333';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
              }}
            >
              {/* 文章标题 */}
              <Title level={2} style={{
                color: '#ffffff',
                marginBottom: 16,
                fontSize: 28,
                lineHeight: '36px',
                fontWeight: 'bold',
                textAlign: 'left'
              }}>
                {isZh ? post.title : post.titleEn}
              </Title>

              {/* 文章摘要 */}
              <Paragraph style={{
                color: '#cccccc',
                marginBottom: 20,
                fontSize: 16,
                lineHeight: '26px',
                textAlign: 'left'
              }}>
                {isZh ? post.excerpt : post.excerptEn}
              </Paragraph>

              {/* 文章元信息 */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 14,
                color: '#999999',
                borderTop: '1px solid #333333',
                paddingTop: 16
              }}>
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#FF8C00'
                }}>
                  <span>✍️</span>
                  {post.author}
                </span>
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  <span>📅</span>
                  {post.date}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SimpleBlogPage;
