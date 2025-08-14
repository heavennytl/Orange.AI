/**
 * 博客SEO组件
 */
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { BlogPost } from '../../types/blog';

interface BlogSEOProps {
  post?: BlogPost;
  isListPage?: boolean;
  language?: string;
}

const BlogSEO: React.FC<BlogSEOProps> = ({ post, isListPage = false, language = 'en' }) => {
  const { t } = useTranslation();

  // 博客列表页SEO
  if (isListPage) {
    const title = language === 'zh' ? 'AI视频生成博客 - Orange.ai' : 'AI Video Generation Blog - Orange.ai';
    const description = language === 'zh' 
      ? '探索AI视频生成的最新技术、教程和技巧。学习如何使用Orange.ai创建令人惊叹的视频内容。'
      : 'Explore the latest AI video generation technology, tutorials, and tips. Learn how to create stunning video content with Orange.ai.';

    return (
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="keywords" content={language === 'zh' ? 'AI视频生成,视频制作,人工智能,Orange.ai' : 'AI video generation,video creation,artificial intelligence,Orange.ai'} />
        
        {/* Open Graph */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${window.location.origin}/blog`} />
        <meta property="og:site_name" content="Orange.ai" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        
        {/* 语言标记 */}
        <meta property="og:locale" content={language === 'zh' ? 'zh_CN' : 'en_US'} />
        <link rel="canonical" href={`${window.location.origin}/blog`} />
        
        {/* 结构化数据 */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Blog",
            "name": title,
            "description": description,
            "url": `${window.location.origin}/blog`,
            "publisher": {
              "@type": "Organization",
              "name": "Orange.ai",
              "url": window.location.origin
            }
          })}
        </script>
      </Helmet>
    );
  }

  // 博客详情页SEO
  if (post) {
    const title = language === 'zh' ? post.title : post.titleEn;
    const description = language === 'zh' ? post.excerpt : post.excerptEn;
    const tags = language === 'zh' ? post.tags : post.tagsEn;
    const url = `${window.location.origin}/blog/${post.slug}`;

    return (
      <Helmet>
        <title>{title} - Orange.ai Blog</title>
        <meta name="description" content={description} />
        <meta name="keywords" content={tags.join(', ')} />
        <meta name="author" content={post.author} />
        <meta name="article:published_time" content={post.publishDate} />
        
        {/* Open Graph */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={url} />
        <meta property="og:site_name" content="Orange.ai" />
        <meta property="article:author" content={post.author} />
        <meta property="article:published_time" content={post.publishDate} />
        <meta property="article:tag" content={tags.join(', ')} />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        
        {/* 语言标记 */}
        <meta property="og:locale" content={language === 'zh' ? 'zh_CN' : 'en_US'} />
        <link rel="canonical" href={url} />
        
        {/* 结构化数据 */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": title,
            "description": description,
            "author": {
              "@type": "Organization",
              "name": post.author
            },
            "publisher": {
              "@type": "Organization",
              "name": "Orange.ai",
              "url": window.location.origin
            },
            "datePublished": post.publishDate,
            "url": url,
            "keywords": tags.join(', '),
            "wordCount": post.readingTime * 200, // 估算字数
            "timeRequired": `PT${post.readingTime}M`
          })}
        </script>
      </Helmet>
    );
  }

  return null;
};

export default BlogSEO;
