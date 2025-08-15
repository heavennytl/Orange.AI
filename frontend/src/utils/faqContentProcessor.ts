/**
 * FAQ内容处理工具
 * 将FAQ答案内容转换为结构化HTML，提升显示效果
 */

export interface ProcessedFAQContent {
  html: string;
  plainText: string;
  wordCount: number;
  readingTime: number;
}

/**
 * 处理FAQ答案内容，将纯文本转换为结构化HTML
 */
export const processFAQContent = (content: string): ProcessedFAQContent => {
  const lines = content.split('\n');
  let htmlContent = '';
  let plainTextContent = '';
  
  lines.forEach((line) => {
    const trimmedLine = line.trim();
    
    // 空行处理
    if (trimmedLine === '') {
      htmlContent += '<br />';
      return;
    }
    
    // 数字列表处理 (1. 2. 3. 等)
    if (/^\d+\.\s/.test(trimmedLine)) {
      const processedLine = processInlineFormatting(trimmedLine);
      htmlContent += `<p class="faq-list-item">${processedLine}</p>`;
      plainTextContent += trimmedLine + ' ';
    }
    // 分号分隔的列表处理
    else if (trimmedLine.includes('；') || trimmedLine.includes(';')) {
      const items = trimmedLine.split(/[；;]/).filter(item => item.trim());
      if (items.length > 1) {
        htmlContent += '<ul class="faq-bullet-list">';
        items.forEach(item => {
          const processedItem = processInlineFormatting(item.trim());
          htmlContent += `<li>${processedItem}</li>`;
        });
        htmlContent += '</ul>';
        plainTextContent += trimmedLine + ' ';
      } else {
        const processedLine = processInlineFormatting(trimmedLine);
        htmlContent += `<p>${processedLine}</p>`;
        plainTextContent += trimmedLine + ' ';
      }
    }
    // 普通段落处理
    else {
      const processedLine = processInlineFormatting(trimmedLine);
      htmlContent += `<p>${processedLine}</p>`;
      plainTextContent += trimmedLine + ' ';
    }
  });
  
  const wordCount = countWords(plainTextContent);
  const readingTime = calculateReadingTime(wordCount);
  
  return {
    html: htmlContent,
    plainText: plainTextContent.trim(),
    wordCount,
    readingTime
  };
};

/**
 * 转义HTML字符
 */
const escapeHtml = (text: string): string => {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
};

/**
 * 处理行内格式（粗体、斜体等）
 */
const processInlineFormatting = (text: string): string => {
  let processed = escapeHtml(text);
  
  // 粗体处理 **text**
  processed = processed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // 斜体处理 *text*
  processed = processed.replace(/\*(.*?)\*/g, '<em>$1</em>');
  
  // 代码处理 `code`
  processed = processed.replace(/`(.*?)`/g, '<code class="faq-code">$1</code>');
  
  // 链接处理 [text](url)
  processed = processed.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="faq-link">$1</a>');
  
  // 高亮重要信息（使用特殊标记）
  processed = processed.replace(/【(.*?)】/g, '<span class="faq-highlight">$1</span>');
  
  return processed;
};

/**
 * 统计字数（中英文混合）
 */
const countWords = (text: string): number => {
  // 移除HTML标签
  const plainText = text.replace(/<[^>]*>/g, '');
  
  // 中文字符数
  const chineseChars = (plainText.match(/[\u4e00-\u9fa5]/g) || []).length;
  
  // 英文单词数
  const englishWords = plainText
    .replace(/[\u4e00-\u9fa5]/g, '') // 移除中文字符
    .trim()
    .split(/\s+/)
    .filter(word => word.length > 0).length;
  
  // 中文字符按1个字计算，英文单词按1个词计算
  return chineseChars + englishWords;
};

/**
 * 计算阅读时间（分钟）
 */
const calculateReadingTime = (wordCount: number): number => {
  // 假设中文阅读速度为300字/分钟，英文为200词/分钟
  // 这里简化处理，统一按250字/分钟计算
  const wordsPerMinute = 250;
  const readingTime = Math.ceil(wordCount / wordsPerMinute);
  return Math.max(1, readingTime); // 最少1分钟
};

/**
 * 生成FAQ结构化数据（JSON-LD）
 */
export const generateFAQStructuredData = (
  question: string,
  answer: string,
  url: string
): string => {
  const structuredData = {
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
      "url": window.location.origin
    }
  };
  
  return JSON.stringify(structuredData);
};

/**
 * 生成FAQ列表结构化数据
 */
export const generateFAQListStructuredData = (
  faqs: Array<{ question: string; answer: string; url: string }>
): string => {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    })),
    "publisher": {
      "@type": "Organization",
      "name": "Orange.ai",
      "url": window.location.origin
    }
  };
  
  return JSON.stringify(structuredData);
};

/**
 * 高亮搜索关键词
 */
export const highlightSearchTerm = (text: string, searchTerm: string): string => {
  if (!searchTerm.trim()) return text;
  
  const regex = new RegExp(`(${escapeRegExp(searchTerm)})`, 'gi');
  return text.replace(regex, '<mark class="faq-search-highlight">$1</mark>');
};

/**
 * 转义正则表达式特殊字符
 */
const escapeRegExp = (string: string): string => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
