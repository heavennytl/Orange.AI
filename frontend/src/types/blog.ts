/**
 * 博客相关类型定义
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

export interface BlogSEOProps {
  post?: BlogPost;
  isListPage?: boolean;
  language?: string;
}

export interface BlogListPageProps {
  // 博客列表页面属性
}

export interface BlogDetailPageProps {
  // 博客详情页面属性
}
