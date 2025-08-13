import React, { useState } from 'react';
import { Button, Row, Col, Typography, Card, Statistic, message } from 'antd';
import {
  PlayCircleOutlined,
  RocketOutlined,
  StarOutlined,
  CameraOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  GlobalOutlined,
  LoadingOutlined,
  CreditCardOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import { subscriptionService } from '../../services/subscriptionService';
import { SubscriptionTier } from '../../types/subscription';
import { usePageSEO } from '../../hooks/useSEO';
import { useResponsive } from '../../hooks/useResponsive';
import StructuredData from '../../components/seo/StructuredData';
import './LandingPage.css';

const { Title, Paragraph, Text } = Typography;

interface LandingPageProps {}

export const LandingPage: React.FC<LandingPageProps> = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const authState = useSelector((state: RootState) => state.auth);
  const { isMobile } = useResponsive();

  // SEO设置
  usePageSEO('home');

  // 支付加载状态
  const [paymentLoading, setPaymentLoading] = useState<string | null>(null);

  // 处理URL参数，自动滚动到指定区域
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const section = urlParams.get('section');
    
    if (section === 'pricing') {
      setTimeout(() => {
        const pricingSection = document.getElementById('pricing-section');
        if (pricingSection) {
          pricingSection.scrollIntoView({ behavior: 'smooth' });
        }
      }, 500);
    }
  }, []);

  const features = [
    {
      icon: <PlayCircleOutlined className="feature-icon" />,
      title: t('home.aiVideoGeneration'),
      description: t('home.aiVideoDescription'),
      highlight: t('home.aiPowered')
    },
    {
      icon: <CameraOutlined className="feature-icon" />,
      title: t('home.cameraMovements'),
      description: t('home.cameraDescription'),
      highlight: t('home.proCinematography')
    },
    {
      icon: <ThunderboltOutlined className="feature-icon" />,
      title: t('home.hdOutput'),
      description: t('home.hdDescription'),
      highlight: t('home.hd1080p')
    },
    {
      icon: <GlobalOutlined className="feature-icon" />,
      title: t('home.multiLanguage'),
      description: t('home.multiLanguageDescription'),
      highlight: t('home.global')
    },
  ];

  const stats = [
    { title: t('home.totalUsers'), value: '10K+' },
    { title: t('home.videosGenerated'), value: '50K+' },
    { title: t('home.customerSatisfaction'), value: '99%' },
    { title: t('home.serviceAvailability'), value: '99.9%' },
  ];

  const plans = [
    {
      name: 'Free',
      title: t('home.freeTrial'),
      price: '$0',
      period: t('home.forever'),
      credits: t('home.twoGenerations'),
      description: t('home.experienceAI'),
      popular: false,
      features: [
        t('home.lifetimeCredits'),
        t('home.supportAllModels'),
        t('home.video720p'),
        t('home.downloadWithWatermark'),
      ],
      buttonText: t('home.getStartedFree'),
      buttonType: 'default' as const,
      color: '#8c8c8c',
      bgColor: 'rgba(140, 140, 140, 0.1)',
    },
    {
      name: 'Standard',
      title: t('home.standard'),
      price: '$12.99',
      originalPrice: '$14.99',
      period: t('home.month'),
      credits: t('home.thousandCredits'),
      description: t('home.perfectForCreators'),
      popular: false,
      features: [
        t('home.credits1000'),
        t('home.supportAllModels'),
        t('home.video1080p'),
        t('home.watermarkFree'),
        t('home.priorityQueue'),
      ],
      buttonText: t('home.subscribeNow'),
      buttonType: 'primary' as const,
      color: '#1890ff',
      bgColor: 'rgba(24, 144, 255, 0.1)',
    },
    {
      name: 'Pro',
      title: t('home.professional'),
      price: '$44.99',
      originalPrice: '$54.99',
      period: t('home.month'),
      credits: t('home.fourThousandFiveHundredCredits'),
      description: t('home.recommendedForTeams'),
      popular: true,
      features: [
        t('home.credits4500'),
        t('home.supportAllModels'),
        t('home.video1080p'),
        t('home.watermarkFree'),
        t('home.priorityQueue'),
      ],
      buttonText: t('home.choosePro'),
      buttonType: 'primary' as const,
      color: '#FF8C00',
      bgColor: 'rgba(255, 140, 0, 0.1)',
    },
    {
      name: 'Ultimate',
      title: t('home.ultimate'),
      price: '$129.99',
      originalPrice: '$149.99',
      period: t('home.month'),
      credits: t('home.fifteenThousandCredits'),
      description: t('home.enterpriseGrade'),
      popular: false,
      features: [
        t('home.credits15000'),
        t('home.supportAllModels'),
        t('home.video1080p'),
        t('home.watermarkFree'),
        t('home.priorityQueue'),
      ],
      buttonText: t('home.chooseUltimate'),
      buttonType: 'primary' as const,
      color: '#722ed1',
      bgColor: 'rgba(114, 46, 209, 0.1)',
    },
  ];

  const handleGetStarted = () => {
    // 检查用户是否已登录，如果已登录跳转到工作台，否则跳转到登录页面
    if (authState.isAuthenticated) {
      navigate('/workspace');
    } else {
      navigate('/auth/login');
    }
  };

  const handleSubscribe = async (planName: string) => {
    if (planName === 'Free') {
      navigate('/auth/register');
      return;
    }

    // 检查用户是否已登录
    if (!authState.isAuthenticated) {
      message.warning(t('payment.loginRequired'));
      navigate('/auth/login');
      return;
    }

    // 套餐映射
    const tierMap = {
      'Standard': SubscriptionTier.STANDARD,
      'Pro': SubscriptionTier.PRO,
      'Ultimate': SubscriptionTier.ULTIMATE
    };

    const tier = tierMap[planName as keyof typeof tierMap];
    if (!tier) {
      message.error('无效的套餐选择');
      return;
    }

    // 开始支付流程
    setPaymentLoading(planName);

    try {
      console.log('🚀 开始PayPal支付流程...', { tier });

      // 调用后端创建PayPal订阅
      const response = await subscriptionService.upgradeSubscription({
        new_tier: tier,
        billing_cycle: "monthly"
      });

      console.log('✅ PayPal订阅创建成功:', response);

      if (response.approval_url) {
        // 重定向到PayPal支付页面
        // PayPal成功回调: /payment/success
        // PayPal取消回调: /#pricing-section (直接回到定价区域)
        window.location.href = response.approval_url;
      } else {
        console.error('❌ 后端返回数据结构:', response);
        throw new Error(t('payment.noPaymentLink'));
      }

    } catch (error: any) {
      console.error('❌ PayPal支付创建失败:', error);
      message.error(error.response?.data?.detail || error.message || t('payment.paymentFailed'));
    } finally {
      setPaymentLoading(null);
    }
  };

  return (
    <PageLayout showFooter={true}>
      {/* SEO结构化数据 */}
      <StructuredData type="website" />
      <StructuredData type="organization" />
      <StructuredData type="product" />

      <div className="landing-page">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-container">
            <div className="hero-content">
              
              <Title level={2} className="hero-subtitle">
                {t('home.heroTitle')}
              </Title>
              
              <Paragraph className="hero-description">
                {t('home.heroDescription')}
              </Paragraph>
              
              <div className="hero-actions">
                <Button
                  type="primary"
                  size={isMobile ? "middle" : "large"}
                  icon={<RocketOutlined />}
                  onClick={handleGetStarted}
                  className="primary-cta-btn"
                  style={isMobile ? {
                    height: 52,
                    fontSize: 18,
                    fontWeight: 600,
                    padding: '0 24px',
                    width: '100%',
                    maxWidth: 280,
                    borderRadius: 26
                  } : {}}
                >
                  {t('home.startCreating')}
                </Button>
              </div>
              
              <div className="hero-stats">
                {stats.map((stat, index) => (
                  <div key={index} className="stat-item">
                    <Statistic 
                      value={stat.value} 
                      title={stat.title}
                      valueStyle={{ color: '#FF8C00', fontSize: '18px', fontWeight: 'bold' }}
                      prefix={null}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="features-section">
          <div className="section-container">
            <div className="section-header">
              <Title level={2} className="section-title">
                {t('home.whyChooseTitle')}
              </Title>
              <Paragraph className="section-description">
                {t('home.whyChooseSubtitle')}
              </Paragraph>
            </div>
            
            <Row gutter={isMobile ? [12, 12] : [32, 32]} className="features-grid">
              {features.map((feature, index) => (
                <Col key={index} xs={12} sm={12} lg={6}>
                  <Card className="feature-card" variant="outlined"
                        styles={{ body: { border: 'none' } }}>
                    <div className="feature-content">
                      <div className="feature-icon-wrapper">
                        {feature.icon}
                        <div className="feature-highlight">
                          {feature.highlight}
                        </div>
                      </div>
                      <Title level={4} className="feature-title">
                        {feature.title}
                      </Title>
                      <Paragraph className="feature-description">
                        {feature.description}
                      </Paragraph>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing-section" className="pricing-section">
          <div className="section-container">
            <div className="section-header">
              <Title level={2} className="section-title">
                {t('home.pricingTitle')}
              </Title>
            </div>
            
            <Row gutter={isMobile ? [16, 16] : [24, 24]} justify="center" className="pricing-grid">
              {plans.map((plan, index) => (
                <Col key={index} xs={24} sm={12} lg={6}>
                  <Card 
                    className={`pricing-card ${plan.popular ? 'popular' : ''}`}
                    style={{ 
                      borderColor: plan.color,
                      background: plan.bgColor
                    }}
                  >
                    {plan.popular && (
                      <div className="popular-badge">
                        <StarOutlined />
                        <span>{t('home.mostPopular')}</span>
                      </div>
                    )}
                    
                    <div className="pricing-header">
                      <Title level={4} className="plan-title">
                        {plan.title}
                      </Title>
                      
                      <div className="price-container">
                        <div className="price-main">
                          <span className="price-value" style={{ color: plan.color }}>
                            {plan.price}
                          </span>
                          <span className="price-period">
                            {plan.period}
                          </span>
                          {plan.originalPrice && (
                            <span className="price-original">
                              <Text delete style={{ color: '#8c8c8c', fontSize: '14px', marginLeft: '8px' }}>
                                {plan.originalPrice}
                              </Text>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="features-list">
                      {plan.features.map((feature, featureIndex) => (
                        <div key={featureIndex} className="feature-item">
                          <CheckCircleOutlined className="check-icon" />
                          <Text className="feature-text">
                            {feature}
                          </Text>
                        </div>
                      ))}
                    </div>
                    
                    <Button
                      type={plan.buttonType}
                      size={isMobile ? "middle" : "large"}
                      block
                      loading={paymentLoading === plan.name}
                      onClick={() => handleSubscribe(plan.name)}
                      className="plan-cta-btn"
                      icon={paymentLoading === plan.name ? <LoadingOutlined /> : (plan.name !== 'Free' ? <CreditCardOutlined /> : undefined)}
                      style={{
                        ...(isMobile ? {
                          height: 52,
                          fontSize: 18,
                          fontWeight: 600,
                          borderRadius: 26
                        } : {}),
                        ...(plan.popular ? {
                          background: `linear-gradient(135deg, ${plan.color}, #ff7a00)`,
                          borderColor: plan.color
                        } : {})
                      }}
                    >
                      {paymentLoading === plan.name ? t('payment.creating') : plan.buttonText}
                    </Button>
                  </Card>
                </Col>
              ))}
            </Row>
          </div>
        </section>

        {/* CTA Section */}
        <section className="cta-section">
          <div className="cta-container">
            <div className="cta-content">
              <Title level={2} className="cta-title">
                {t('home.ctaTitle')}
              </Title>
              
              <Paragraph className="cta-description">
                {t('home.ctaDescription')}
              </Paragraph>
              
              <div className="cta-actions">
                <Button
                  type="primary"
                  size={isMobile ? "middle" : "large"}
                  icon={<RocketOutlined />}
                  onClick={handleGetStarted}
                  className="cta-primary-btn"
                  style={isMobile ? {
                    height: 52,
                    fontSize: 18,
                    fontWeight: 600,
                    padding: '0 24px',
                    width: '100%',
                    maxWidth: 280,
                    borderRadius: 26,
                    background: 'white',
                    color: '#ff8c00',
                    border: 'none',
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
                  } : {}}
                >
                  {t('home.startCreating')}
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
