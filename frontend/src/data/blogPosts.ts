/**
 * 博客文章配置数据
 */
export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  titleEn: string;
  excerpt: string;
  excerptEn: string;
  author: string;
  publishDate: string;
  readingTime: number;
  filePath: string;
  tags: string[];
  tagsEn: string[];
}

export const blogPosts: BlogPost[] = [
  {
    id: 1,
    slug: 'ai-video-generation-guide',
    title: 'AI视频生成完全指南',
    titleEn: 'Complete Guide to AI Video Generation',
    excerpt: '学习如何使用AI技术创建令人惊叹的视频内容，从基础概念到高级技巧的完整指南。',
    excerptEn: 'Learn how to create stunning video content with AI technology, from basic concepts to advanced techniques.',
    author: 'Orange.ai Team',
    publishDate: '2024-01-15',
    readingTime: 5,
    filePath: '/blogs/1_optimized.txt',
    tags: ['AI视频', '教程', '入门指南'],
    tagsEn: ['AI Video', 'Tutorial', 'Beginner Guide']
  },
  {
    id: 2,
    slug: 'video-prompts-optimization',
    title: '视频提示词优化技巧',
    titleEn: 'Video Prompt Optimization Tips',
    excerpt: '掌握编写有效提示词的艺术，让AI生成更符合你期望的视频内容。',
    excerptEn: 'Master the art of writing effective prompts to make AI generate video content that meets your expectations.',
    author: 'Orange.ai Team',
    publishDate: '2024-01-20',
    readingTime: 3,
    filePath: '/blogs/2_optimized.txt',
    tags: ['提示词', '优化技巧', '实用指南'],
    tagsEn: ['Prompts', 'Optimization', 'Practical Guide']
  },
  {
    id: 3,
    slug: 'ai-video-trends-2024',
    title: '2024年AI视频生成趋势',
    titleEn: 'AI Video Generation Trends 2024',
    excerpt: '探索AI视频生成技术的最新发展趋势，了解行业前沿动态和未来发展方向。',
    excerptEn: 'Explore the latest trends in AI video generation technology and understand industry developments.',
    author: 'Orange.ai Team',
    publishDate: '2024-01-25',
    readingTime: 4,
    filePath: '/blogs/3_optimized.txt',
    tags: ['行业趋势', '技术发展', '未来展望'],
    tagsEn: ['Industry Trends', 'Technology', 'Future Outlook']
  }
];

/**
 * 根据slug获取文章
 */
export const getBlogPostBySlug = (slug: string): BlogPost | undefined => {
  return blogPosts.find(post => post.slug === slug);
};

/**
 * 获取所有文章
 */
export const getAllBlogPosts = (): BlogPost[] => {
  return blogPosts.sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());
};

/**
 * 搜索文章
 */
export const searchBlogPosts = (query: string, language: string = 'en'): BlogPost[] => {
  if (!query.trim()) return getAllBlogPosts();
  
  const searchTerm = query.toLowerCase();
  return blogPosts.filter(post => {
    const title = language === 'zh' ? post.title : post.titleEn;
    const excerpt = language === 'zh' ? post.excerpt : post.excerptEn;
    const tags = language === 'zh' ? post.tags : post.tagsEn;
    
    return (
      title.toLowerCase().includes(searchTerm) ||
      excerpt.toLowerCase().includes(searchTerm) ||
      tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
      post.author.toLowerCase().includes(searchTerm)
    );
  });
};

/**
 * 格式化发布日期
 */
export const formatPublishDate = (dateString: string, language: string = 'en'): string => {
  const date = new Date(dateString);
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  };
  
  const locale = language === 'zh' ? 'zh-CN' : 'en-US';
  return date.toLocaleDateString(locale, options);
};
