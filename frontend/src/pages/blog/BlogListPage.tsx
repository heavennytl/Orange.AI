/**
 * 博客列表页
 */
import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Card, Typography, Tag, Input, Empty } from 'antd';
import { SearchOutlined, ClockCircleOutlined, CalendarOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getAllBlogPosts, searchBlogPosts, formatPublishDate } from '../../data/blogPosts';
import { BlogPost } from '../../types/blog';
import BlogSEO from '../../components/seo/BlogSEO';
import Header from '../../components/layout/Header';
import './BlogListPage.css';

const { Title, Paragraph, Text } = Typography;
const { Search } = Input;

const BlogListPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  
  const language = i18n.language;
  const allPosts = getAllBlogPosts();

  // 搜索过滤
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) {
      return allPosts;
    }
    return searchBlogPosts(searchQuery, language);
  }, [searchQuery, language, allPosts]);

  // 处理搜索
  const handleSearch = (value: string) => {
    setSearchQuery(value);
  };

  // 渲染文章卡片
  const renderPostCard = (post: BlogPost) => {
    const title = language === 'zh' ? post.title : post.titleEn;
    const excerpt = language === 'zh' ? post.excerpt : post.excerptEn;
    const tags = language === 'zh' ? post.tags : post.tagsEn;

    return (
      <Col xs={24} sm={12} lg={8} key={post.id}>
        <Card
          hoverable
          className="blog-post-card"
          cover={
            <div className="blog-post-cover">
              <div className="blog-post-placeholder">
                <Title level={4} style={{ color: '#FF8C00', margin: 0 }}>
                  Orange.ai
                </Title>
              </div>
            </div>
          }
          actions={[
            <Link to={`/blog/${post.slug}`} key="read">
              <Text style={{ color: '#FF8C00' }}>
                {t('blog.readMore', '阅读更多')}
              </Text>
            </Link>
          ]}
        >
          <Card.Meta
            title={
              <Link to={`/blog/${post.slug}`} className="blog-post-title">
                {title}
              </Link>
            }
            description={
              <div className="blog-post-content">
                <Paragraph ellipsis={{ rows: 3 }} className="blog-post-excerpt">
                  {excerpt}
                </Paragraph>
                
                {/* 标签 */}
                <div className="blog-post-tags">
                  {tags.slice(0, 2).map((tag, index) => (
                    <Tag key={index} color="orange">
                      {tag}
                    </Tag>
                  ))}
                </div>
                
                {/* 元信息 */}
                <div className="blog-post-meta">
                  <div className="meta-item">
                    <CalendarOutlined />
                    <Text type="secondary">
                      {formatPublishDate(post.publishDate, language)}
                    </Text>
                  </div>
                  <div className="meta-item">
                    <ClockCircleOutlined />
                    <Text type="secondary">
                      {post.readingTime} {t('blog.minRead', '分钟阅读')}
                    </Text>
                  </div>
                </div>
                
                <div className="blog-post-author">
                  <Text type="secondary">{post.author}</Text>
                </div>
              </div>
            }
          />
        </Card>
      </Col>
    );
  };

  return (
    <div className="blog-list-page">
      <BlogSEO isListPage={true} language={language} />
      <Header />
      
      <div className="blog-container">
        {/* 页面头部 */}
        <div className="blog-header">
          <div className="blog-header-content">
            <Title level={1} className="blog-title">
              {t('blog.title', language === 'zh' ? 'AI视频生成博客' : 'AI Video Generation Blog')}
            </Title>
            <Paragraph className="blog-description">
              {t('blog.description', language === 'zh' 
                ? '探索AI视频生成的最新技术、教程和技巧' 
                : 'Explore the latest AI video generation technology, tutorials, and tips'
              )}
            </Paragraph>
            
            {/* 搜索框 */}
            <div className="blog-search">
              <Search
                placeholder={t('blog.searchPlaceholder', language === 'zh' ? '搜索文章...' : 'Search articles...')}
                allowClear
                enterButton={<SearchOutlined />}
                size="large"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onSearch={handleSearch}
                className="blog-search-input"
              />
            </div>
          </div>
        </div>

        {/* 文章列表 */}
        <div className="blog-content">
          {filteredPosts.length > 0 ? (
            <Row gutter={[24, 24]}>
              {filteredPosts.map(renderPostCard)}
            </Row>
          ) : (
            <Empty
              description={
                searchQuery
                  ? t('blog.noSearchResults', `没有找到包含"${searchQuery}"的文章`)
                  : t('blog.noPosts', '暂无文章')
              }
              className="blog-empty"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default BlogListPage;
