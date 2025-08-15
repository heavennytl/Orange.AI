/**
 * FAQ页面SEO组件
 */
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { FAQItem } from '../../types/faq';

interface FAQSEOProps {
  faq?: FAQItem;
  isListPage?: boolean;
  language?: string;
}

const FAQSEO: React.FC<FAQSEOProps> = ({ faq, isListPage = false, language = 'zh' }) => {
  // FAQ列表页SEO
  if (isListPage) {
    const title = language === 'zh' 
      ? 'Orange.ai 常见问题 - AI视频生成平台FAQ' 
      : 'Orange.ai FAQ - AI Video Generation Platform';
    
    const description = language === 'zh'
      ? '查找Orange.ai常见问题解答，了解AI视频生成、订阅套餐、技术支持等相关问题的详细答案。'
      : 'Find answers to frequently asked questions about Orange.ai, including AI video generation, subscription plans, technical support, and more.';

    return (
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="keywords" content={language === 'zh' ? 'Orange.ai FAQ,常见问题,AI视频生成,技术支持,订阅套餐' : 'Orange.ai FAQ,frequently asked questions,AI video generation,technical support,subscription plans'} />
        
        {/* Open Graph */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${window.location.origin}/faq`} />
        <meta property="og:site_name" content="Orange.ai" />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        
        {/* 语言标记 */}
        <meta property="og:locale" content={language === 'zh' ? 'zh_CN' : 'en_US'} />
        <link rel="canonical" href={`${window.location.origin}/faq`} />
        
        {/* 结构化数据 */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "name": title,
            "description": description,
            "url": `${window.location.origin}/faq`,
            "publisher": {
              "@type": "Organization",
              "name": "Orange.ai",
              "url": window.location.origin,
              "logo": {
                "@type": "ImageObject",
                "url": `${window.location.origin}/logo.png`
              }
            }
          })}
        </script>
      </Helmet>
    );
  }

  // FAQ详情页SEO
  if (faq) {
    const question = language === 'zh' ? faq.questionZh : faq.question;
    const answer = language === 'zh' ? faq.answerZh : faq.answer;
    const category = language === 'zh' ? faq.categoryZh : faq.category;
    const tags = language === 'zh' ? faq.tagsZh : faq.tags;
    const url = `${window.location.origin}/faq/${faq.slug}`;
    
    const title = `${question} - Orange.ai FAQ`;
    const description = answer.length > 160 ? answer.substring(0, 157) + '...' : answer;

    return (
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="keywords" content={tags.join(', ')} />
        <meta name="article:section" content={category} />
        <meta name="article:modified_time" content={faq.lastUpdated} />
        
        {/* Open Graph */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={url} />
        <meta property="og:site_name" content="Orange.ai" />
        <meta property="article:section" content={category} />
        <meta property="article:tag" content={tags.join(', ')} />
        
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        
        {/* 语言标记 */}
        <meta property="og:locale" content={language === 'zh' ? 'zh_CN' : 'en_US'} />
        <link rel="canonical" href={url} />
        
        {/* 结构化数据 */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": {
              "@type": "Question",
              "name": question,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": answer
              }
            },
            "url": url,
            "publisher": {
              "@type": "Organization",
              "name": "Orange.ai",
              "url": window.location.origin,
              "logo": {
                "@type": "ImageObject",
                "url": `${window.location.origin}/logo.png`
              }
            },
            "dateModified": faq.lastUpdated,
            "keywords": tags.join(', '),
            "about": {
              "@type": "Thing",
              "name": category
            }
          })}
        </script>
      </Helmet>
    );
  }

  return null;
};

export default FAQSEO;
