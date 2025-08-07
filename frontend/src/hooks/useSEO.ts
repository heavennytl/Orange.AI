import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { setSEO, setAutoSEO, SEO_CONFIGS } from '../utils/seo';

interface UseSEOOptions {
  title?: string;
  description?: string;
  keywords?: string;
  autoSet?: boolean;
}

/**
 * SEO Hook - 用于在组件中设置页面SEO信息
 */
export const useSEO = (options: UseSEOOptions = {}) => {
  const location = useLocation();
  const { i18n } = useTranslation();
  
  useEffect(() => {
    if (options.autoSet !== false) {
      // 自动根据路径设置SEO
      setAutoSEO(location.pathname, i18n.language);
    }
    
    // 如果提供了自定义配置，则覆盖默认配置
    if (options.title || options.description || options.keywords) {
      setSEO({
        title: options.title,
        description: options.description,
        keywords: options.keywords,
      });
    }
  }, [location.pathname, i18n.language, options.title, options.description, options.keywords, options.autoSet]);
};

/**
 * 页面级SEO Hook - 用于设置特定页面的SEO信息
 */
export const usePageSEO = (pageType: keyof typeof SEO_CONFIGS) => {
  const location = useLocation();
  const { i18n } = useTranslation();
  
  useEffect(() => {
    const config = SEO_CONFIGS[pageType];
    const baseUrl = 'https://orangeai.me';
    
    setSEO({
      ...config,
      canonical: `${baseUrl}${location.pathname}`,
      ogImage: `${baseUrl}/og-image.jpg`,
    });
  }, [pageType, location.pathname, i18n.language]);
};
