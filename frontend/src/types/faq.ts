/**
 * FAQ相关类型定义
 */

export interface FAQItem {
  id: number;
  slug: string;
  question: string; // 英文问题（主要）
  questionZh: string; // 中文问题
  answer: string; // 英文答案（主要）
  answerZh: string; // 中文答案
  category: string; // 英文分类（主要）
  categoryZh: string; // 中文分类
  tags: string[]; // 英文标签（主要）
  tagsZh: string[]; // 中文标签
  priority: number;
  lastUpdated: string;
}

export interface FAQSEOProps {
  faq?: FAQItem;
  isListPage?: boolean;
  language?: string;
}

export interface FAQListPageProps {
  // FAQ列表页面属性
}

export interface FAQDetailPageProps {
  // FAQ详情页面属性
}

export interface FAQCategory {
  name: string;
  nameEn: string;
  count: number;
}

export interface ProcessedFAQContent {
  html: string;
  plainText: string;
  wordCount: number;
  readingTime: number;
}
