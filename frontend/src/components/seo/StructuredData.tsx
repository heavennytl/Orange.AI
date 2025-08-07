import React, { useEffect } from 'react';

interface StructuredDataProps {
  type: 'website' | 'organization' | 'product' | 'service';
  data?: any;
}

/**
 * 结构化数据组件
 * 用于添加JSON-LD结构化数据到页面
 */
const StructuredData: React.FC<StructuredDataProps> = ({ type, data }) => {
  const getStructuredData = () => {
    const baseUrl = 'https://orangeai.me';
    
    switch (type) {
      case 'website':
        return {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "Orange.ai",
          "description": "Professional AI video generation platform with 15 camera movements, text-to-video, and image-to-video capabilities.",
          "url": baseUrl,
          "potentialAction": {
            "@type": "SearchAction",
            "target": {
              "@type": "EntryPoint",
              "urlTemplate": `${baseUrl}/workspace?q={search_term_string}`
            },
            "query-input": "required name=search_term_string"
          },
          "sameAs": [
            "https://x.com/OrangeAI_Official",
            "https://instagram.com/orangeai_official",
            "https://linkedin.com/company/orangeai"
          ]
        };
        
      case 'organization':
        return {
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "Orange.ai",
          "description": "AI video generation platform provider",
          "url": baseUrl,
          "logo": `${baseUrl}/logo192.png`,
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "customer service",
            "availableLanguage": ["English", "Chinese"]
          },
          "sameAs": [
            "https://x.com/OrangeAI_Official",
            "https://instagram.com/orangeai_official",
            "https://linkedin.com/company/orangeai"
          ]
        };
        
      case 'product':
        return {
          "@context": "https://schema.org",
          "@type": "Product",
          "name": "Orange.ai AI Video Generator",
          "description": "Professional AI video generation platform with 15 camera movements, text-to-video, and image-to-video capabilities.",
          "brand": {
            "@type": "Brand",
            "name": "Orange.ai"
          },
          "offers": [
            {
              "@type": "Offer",
              "name": "Free Plan",
              "price": "0",
              "priceCurrency": "USD",
              "description": "2 lifetime video generations"
            },
            {
              "@type": "Offer",
              "name": "Standard Plan",
              "price": "12.99",
              "priceCurrency": "USD",
              "priceSpecification": {
                "@type": "RecurringPaymentFrequency",
                "frequency": "monthly"
              },
              "description": "1000 credits per month"
            },
            {
              "@type": "Offer",
              "name": "Pro Plan",
              "price": "44.99",
              "priceCurrency": "USD",
              "priceSpecification": {
                "@type": "RecurringPaymentFrequency",
                "frequency": "monthly"
              },
              "description": "4500 credits per month"
            },
            {
              "@type": "Offer",
              "name": "Ultimate Plan",
              "price": "129.99",
              "priceCurrency": "USD",
              "priceSpecification": {
                "@type": "RecurringPaymentFrequency",
                "frequency": "monthly"
              },
              "description": "15000 credits per month"
            }
          ],
          "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": "4.8",
            "reviewCount": "1250",
            "bestRating": "5",
            "worstRating": "1"
          }
        };
        
      case 'service':
        return {
          "@context": "https://schema.org",
          "@type": "Service",
          "name": "AI Video Generation Service",
          "description": "Professional AI video generation with text-to-video and image-to-video capabilities",
          "provider": {
            "@type": "Organization",
            "name": "Orange.ai",
            "url": baseUrl
          },
          "serviceType": "AI Video Generation",
          "areaServed": "Worldwide",
          "availableLanguage": ["English", "Chinese"],
          "offers": {
            "@type": "Offer",
            "availability": "https://schema.org/InStock",
            "priceRange": "$0-$129.99"
          }
        };
        
      default:
        return null;
    }
  };

  const structuredData = getStructuredData();

  useEffect(() => {
    if (!structuredData) return;

    // 创建script标签
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(structuredData);
    script.id = `structured-data-${type}`;

    // 移除已存在的相同类型的结构化数据
    const existingScript = document.getElementById(`structured-data-${type}`);
    if (existingScript) {
      existingScript.remove();
    }

    // 添加新的结构化数据
    document.head.appendChild(script);

    // 清理函数
    return () => {
      const scriptToRemove = document.getElementById(`structured-data-${type}`);
      if (scriptToRemove) {
        scriptToRemove.remove();
      }
    };
  }, [type, structuredData]);

  return null;
};

export default StructuredData;
