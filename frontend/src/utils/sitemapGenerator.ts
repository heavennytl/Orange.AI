/**
 * Sitemap生成器
 * 为FAQ页面生成sitemap.xml，提升SEO效果
 */

import { getAllFAQs } from '../data/faqData';

export interface SitemapUrl {
  loc: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

/**
 * 生成sitemap.xml内容
 */
export const generateSitemap = (): string => {
  const baseUrl = window.location.origin;
  const urls: SitemapUrl[] = [];

  // 添加主要页面
  urls.push({
    loc: baseUrl,
    lastmod: new Date().toISOString().split('T')[0],
    changefreq: 'daily',
    priority: 1.0
  });

  urls.push({
    loc: `${baseUrl}/faq`,
    lastmod: new Date().toISOString().split('T')[0],
    changefreq: 'weekly',
    priority: 0.8
  });

  urls.push({
    loc: `${baseUrl}/workspace`,
    lastmod: new Date().toISOString().split('T')[0],
    changefreq: 'monthly',
    priority: 0.9
  });

  urls.push({
    loc: `${baseUrl}/profile`,
    lastmod: new Date().toISOString().split('T')[0],
    changefreq: 'monthly',
    priority: 0.6
  });

  // 添加FAQ页面
  const faqItems = getAllFAQs();
  faqItems.forEach(faq => {
    urls.push({
      loc: `${baseUrl}/faq/${faq.slug}`,
      lastmod: faq.lastUpdated,
      changefreq: 'monthly',
      priority: 0.7
    });
  });

  // 生成XML
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  urls.forEach(url => {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(url.loc)}</loc>\n`;
    xml += `    <lastmod>${url.lastmod}</lastmod>\n`;
    xml += `    <changefreq>${url.changefreq}</changefreq>\n`;
    xml += `    <priority>${url.priority}</priority>\n`;
    xml += '  </url>\n';
  });

  xml += '</urlset>';

  return xml;
};

/**
 * 生成robots.txt内容
 */
export const generateRobotsTxt = (): string => {
  const baseUrl = window.location.origin;
  
  return `User-agent: *
Allow: /

# Sitemap
Sitemap: ${baseUrl}/sitemap.xml

# 禁止访问的路径
Disallow: /admin/
Disallow: /api/
Disallow: /_next/
Disallow: /static/

# 允许访问的重要页面
Allow: /faq/
Allow: /workspace
Allow: /profile
Allow: /privacy
Allow: /terms`;
};

/**
 * 转义XML特殊字符
 */
const escapeXml = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * 下载sitemap文件
 */
export const downloadSitemap = (): void => {
  const sitemapContent = generateSitemap();
  const blob = new Blob([sitemapContent], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sitemap.xml';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
};

/**
 * 下载robots.txt文件
 */
export const downloadRobotsTxt = (): void => {
  const robotsContent = generateRobotsTxt();
  const blob = new Blob([robotsContent], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = 'robots.txt';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
};

/**
 * 生成面包屑导航结构化数据
 */
export const generateBreadcrumbStructuredData = (breadcrumbs: Array<{ name: string; url: string }>): string => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url
    }))
  };

  return JSON.stringify(structuredData);
};

/**
 * 生成网站结构化数据
 */
export const generateWebsiteStructuredData = (): string => {
  const baseUrl = window.location.origin;
  
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Orange.ai",
    "description": "AI视频生成平台，让创意无限可能",
    "url": baseUrl,
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${baseUrl}/faq?search={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Orange.ai",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/logo.png`
      }
    }
  };

  return JSON.stringify(structuredData);
};

/**
 * 生成组织结构化数据
 */
export const generateOrganizationStructuredData = (): string => {
  const baseUrl = window.location.origin;
  
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Orange.ai",
    "description": "领先的AI视频生成平台",
    "url": baseUrl,
    "logo": {
      "@type": "ImageObject",
      "url": `${baseUrl}/logo.png`
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer service",
      "availableLanguage": ["Chinese", "English"]
    },
    "sameAs": [
      // 可以添加社交媒体链接
    ]
  };

  return JSON.stringify(structuredData);
};

/**
 * 检查SEO最佳实践
 */
export const checkSEOBestPractices = (title: string, description: string, content: string): Array<{ type: 'error' | 'warning' | 'success'; message: string }> => {
  const issues: Array<{ type: 'error' | 'warning' | 'success'; message: string }> = [];

  // 检查标题长度
  if (title.length < 30) {
    issues.push({ type: 'warning', message: '标题可能过短，建议30-60个字符' });
  } else if (title.length > 60) {
    issues.push({ type: 'warning', message: '标题可能过长，建议30-60个字符' });
  } else {
    issues.push({ type: 'success', message: '标题长度合适' });
  }

  // 检查描述长度
  if (description.length < 120) {
    issues.push({ type: 'warning', message: '描述可能过短，建议120-160个字符' });
  } else if (description.length > 160) {
    issues.push({ type: 'warning', message: '描述可能过长，建议120-160个字符' });
  } else {
    issues.push({ type: 'success', message: '描述长度合适' });
  }

  // 检查内容长度
  const wordCount = content.replace(/<[^>]*>/g, '').split(/\s+/).length;
  if (wordCount < 300) {
    issues.push({ type: 'warning', message: '内容可能过短，建议至少300字' });
  } else {
    issues.push({ type: 'success', message: '内容长度充足' });
  }

  // 检查标题结构
  const h1Count = (content.match(/<h1[^>]*>/g) || []).length;
  const h2Count = (content.match(/<h2[^>]*>/g) || []).length;
  
  if (h1Count === 0) {
    issues.push({ type: 'error', message: '缺少H1标题' });
  } else if (h1Count > 1) {
    issues.push({ type: 'warning', message: '存在多个H1标题' });
  }
  
  if (h2Count === 0) {
    issues.push({ type: 'warning', message: '建议添加H2副标题来改善内容结构' });
  }

  return issues;
};
