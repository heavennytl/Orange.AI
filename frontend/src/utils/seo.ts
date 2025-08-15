/**
 * SEO工具函数
 * 用于动态设置页面标题、描述和其他meta标签
 */

interface SEOConfig {
  title?: string;
  description?: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  canonical?: string;
}

/**
 * 设置页面SEO信息
 */
export const setSEO = (config: SEOConfig) => {
  // 设置页面标题
  if (config.title) {
    document.title = config.title;
  }

  // 设置或更新meta标签
  const setMetaTag = (name: string, content: string, property?: boolean) => {
    const attribute = property ? 'property' : 'name';
    let meta = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;
    
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attribute, name);
      document.head.appendChild(meta);
    }
    
    meta.setAttribute('content', content);
  };

  // 基础meta标签
  if (config.description) {
    setMetaTag('description', config.description);
  }

  if (config.keywords) {
    setMetaTag('keywords', config.keywords);
  }

  // Open Graph标签
  if (config.ogTitle) {
    setMetaTag('og:title', config.ogTitle, true);
  }

  if (config.ogDescription) {
    setMetaTag('og:description', config.ogDescription, true);
  }

  if (config.ogImage) {
    setMetaTag('og:image', config.ogImage, true);
  }

  // 设置基础OG标签
  setMetaTag('og:type', 'website', true);
  setMetaTag('og:site_name', 'Orange.ai', true);

  // Twitter Card标签
  if (config.twitterCard) {
    setMetaTag('twitter:card', config.twitterCard);
  }

  if (config.ogTitle) {
    setMetaTag('twitter:title', config.ogTitle);
  }

  if (config.ogDescription) {
    setMetaTag('twitter:description', config.ogDescription);
  }

  if (config.ogImage) {
    setMetaTag('twitter:image', config.ogImage);
  }

  // Canonical URL
  if (config.canonical) {
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = config.canonical;
  }
};

/**
 * 预定义的SEO配置
 */
export const SEO_CONFIGS = {
  home: {
    title: 'Orange.ai - Professional AI Video Generation Platform',
    description: 'Create stunning videos with AI. Professional AI video generation platform with 15 camera movements, text-to-video, and image-to-video capabilities. Start free today!',
    keywords: 'ai video generator, ai video maker, text to video, image to video, video ai, free ai video generator',
    ogTitle: 'Orange.ai - AI Video Generator',
    ogDescription: 'Professional AI video generation platform. Create videos from text and images with advanced AI technology.',
    twitterCard: 'summary_large_image' as const,
  },
  workspace: {
    title: 'Video Workspace - Orange.ai',
    description: 'Create AI videos with professional tools. Generate videos from text prompts and images using advanced AI models.',
    keywords: 'ai video creation, video workspace, ai video tools',
  },
  profile: {
    title: 'My Profile - Orange.ai',
    description: 'Manage your Orange.ai account, subscription, and video creations.',
    keywords: 'user profile, account management, video gallery',
  },
  login: {
    title: 'Login - Orange.ai',
    description: 'Sign in to your Orange.ai account to start creating AI videos.',
    keywords: 'login, sign in, account access',
  },
  register: {
    title: 'Sign Up - Orange.ai',
    description: 'Create your free Orange.ai account and get 2 free video generations.',
    keywords: 'sign up, register, free account, free ai video generator',
  },
  privacy: {
    title: 'Privacy Policy - Orange.ai',
    description: 'Orange.ai privacy policy and data protection information.',
    keywords: 'privacy policy, data protection, user privacy',
  },
  terms: {
    title: 'Terms of Service - Orange.ai',
    description: 'Orange.ai terms of service and user agreement.',
    keywords: 'terms of service, user agreement, legal terms',
  },
  faq: {
    title: 'FAQ - Orange.ai',
    description: 'Frequently asked questions about Orange.ai AI video generation platform. Get answers about features, pricing, and technical support.',
    keywords: 'faq, frequently asked questions, help, support, ai video generation',
    ogTitle: 'Orange.ai FAQ - Get Help & Answers',
    ogDescription: 'Find answers to common questions about Orange.ai AI video generation platform.',
    twitterCard: 'summary' as const,
  },
};

/**
 * 根据当前路径自动设置SEO
 */
export const setAutoSEO = (pathname: string, language: string = 'en') => {
  const baseUrl = 'https://orangeai.me';
  
  // 根据路径确定页面类型
  let pageType: keyof typeof SEO_CONFIGS = 'home';
  
  if (pathname.includes('/workspace')) pageType = 'workspace';
  else if (pathname.includes('/profile')) pageType = 'profile';
  else if (pathname.includes('/faq')) pageType = 'faq';
  else if (pathname.includes('/auth/login')) pageType = 'login';
  else if (pathname.includes('/auth/register')) pageType = 'register';
  else if (pathname.includes('/privacy')) pageType = 'privacy';
  else if (pathname.includes('/terms')) pageType = 'terms';

  const config = SEO_CONFIGS[pageType];
  
  // 设置canonical URL
  const canonical = `${baseUrl}${pathname}`;
  
  setSEO({
    ...config,
    canonical,
    ogImage: `${baseUrl}/og-image.jpg`, // 我们稍后会添加这个图片
  });
};
