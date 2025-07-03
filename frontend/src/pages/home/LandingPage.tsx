import React from 'react';
import { Button, Row, Col, Typography, Card, Statistic } from 'antd';
import {
  PlayCircleOutlined,
  RocketOutlined,
  StarOutlined,
  CameraOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  GlobalOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../../components/layout/PageLayout';
import './LandingPage.css';

const { Title, Paragraph, Text } = Typography;

interface LandingPageProps {}

export const LandingPage: React.FC<LandingPageProps> = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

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
      title: t('AI Video Generation'),
      description: t('Based on MiniMax latest AI model, supports text-to-video and image-to-video'),
      highlight: 'AI Powered'
    },
    {
      icon: <CameraOutlined className="feature-icon" />,
      title: t('15 Camera Movements'),
      description: t('Professional-grade camera control: push-pull zoom, left-right pan, up-down tilt'),
      highlight: 'Pro Cinematography'
    },
    {
      icon: <ThunderboltOutlined className="feature-icon" />,
      title: t('HD Output'),
      description: t('Supports 1080P HD video output, up to 10 seconds of amazing content'),
      highlight: '1080P'
    },
    {
      icon: <GlobalOutlined className="feature-icon" />,
      title: t('Multi-language Support'),
      description: t('English/Chinese interface switch, accessible for global users'),
      highlight: 'Global'
    },
  ];

  const stats = [
    { title: 'Total Users', value: '10K+' },
    { title: 'Videos Generated', value: '50K+' },
    { title: 'Customer Satisfaction', value: '99%' },
    { title: 'Service Availability', value: '99.9%' },
  ];

  const plans = [
    {
      name: 'Free',
      title: t('Free Trial'),
      price: '$0',
      period: t('Forever'),
      credits: '2 Generations',
      description: 'Experience AI video generation',
      popular: false,
      features: [
        t('2 lifetime generation credits'),
        t('Support all AI models'),
        t('720P video output'),
        t('Download with watermark'),
      ],
      buttonText: t('Get Started Free'),
      buttonType: 'default' as const,
      color: '#8c8c8c',
      bgColor: 'rgba(140, 140, 140, 0.1)',
    },
    {
      name: 'Standard',
      title: t('Standard'),
      price: '$12.99',
      originalPrice: '$14.99',
      period: t('/month'),
      credits: '1000 Credits',
      description: 'Perfect for individual creators',
      popular: false,
      features: [
        t('1000 credits/month (~33 videos)'),
        t('Support all AI models'),
        t('1080P HD output'),
        t('Watermark-free download'),
        t('Priority queue processing'),
      ],
      buttonText: t('Subscribe Now'),
      buttonType: 'primary' as const,
      color: '#1890ff',
      bgColor: 'rgba(24, 144, 255, 0.1)',
    },
    {
      name: 'Pro',
      title: t('Professional'),
      price: '$44.99',
      originalPrice: '$54.99',
      period: t('/month'),
      credits: '4500 Credits',
      description: 'Recommended for professional teams',
      popular: true,
      features: [
        t('4500 credits/month (150 videos)'),
        t('Support all AI models'),
        t('1080P HD output'),
        t('Watermark-free download'),
        t('Priority queue processing'),
      ],
      buttonText: t('Choose Pro'),
      buttonType: 'primary' as const,
      color: '#FF8C00',
      bgColor: 'rgba(255, 140, 0, 0.1)',
    },
    {
      name: 'Ultimate',
      title: t('Ultimate'),
      price: '$129.99',
      originalPrice: '$149.99',
      period: t('/month'),
      credits: '15000 Credits',
      description: 'Enterprise-grade solution',
      popular: false,
      features: [
        t('15000 credits/month (500 videos)'),
        t('Support all AI models'),
        t('1080P HD output'),
        t('Watermark-free download'),
        t('Priority queue processing'),
      ],
      buttonText: t('Choose Ultimate'),
      buttonType: 'primary' as const,
      color: '#722ed1',
      bgColor: 'rgba(114, 46, 209, 0.1)',
    },
  ];

  const handleGetStarted = () => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      navigate('/workspace');
    } else {
      navigate('/auth/register');
    }
  };

  const handleSubscribe = (planName: string) => {
    if (planName === 'Free') {
      navigate('/auth/register');
    } else {
              // 滚动到当前页面的pricing区域
        const pricingSection = document.getElementById('pricing-section');
        if (pricingSection) {
          pricingSection.scrollIntoView({ behavior: 'smooth' });
        }
    }
  };

  return (
    <PageLayout showFooter={true}>
      <div className="landing-page">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-container">
            <div className="hero-content">
              
              <Title level={2} className="hero-subtitle">
                {t('Professional AI Video Generation Platform')}
              </Title>
              
              <Paragraph className="hero-description">
                {t('Based on MiniMax latest AI model, supports text-to-video and image-to-video with 15 professional camera movements, providing professional AI video creation services for global users')}
              </Paragraph>
              
              <div className="hero-actions">
                <Button 
                  type="primary" 
                  size="large"
                  icon={<RocketOutlined />}
                  onClick={handleGetStarted}
                  className="primary-cta-btn"
                >
                  {t('Start Creating')}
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
            
            <div className="hero-visual">
              <div className="visual-container">
                <div className="video-preview">
                  <PlayCircleOutlined className="play-icon" />
                  <div className="preview-overlay">
                    <span>Experience AI Video Generation</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="features-section">
          <div className="section-container">
            <div className="section-header">
              <Title level={2} className="section-title">
                {t('Why Choose Orange.ai')}
              </Title>
              <Paragraph className="section-description">
                {t('Professional AI technology with simple interface to empower your creativity')}
              </Paragraph>
            </div>
            
            <Row gutter={[32, 32]} className="features-grid">
              {features.map((feature, index) => (
                <Col key={index} xs={24} sm={12} lg={6}>
                  <Card className="feature-card" bordered={false}>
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
                {t('Flexible Subscription Plans')}
              </Title>
              <Paragraph className="section-description">
                {t('From free trial to professional creation, there\'s always a plan that suits you')}
              </Paragraph>
            </div>
            
            <Row gutter={[24, 24]} justify="center" className="pricing-grid">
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
                        <span>{t('Most Popular')}</span>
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
                      size="large"
                      block
                      onClick={() => handleSubscribe(plan.name)}
                      className="plan-cta-btn"
                      style={{
                        ...(plan.popular ? {
                          background: `linear-gradient(135deg, ${plan.color}, #ff7a00)`,
                          borderColor: plan.color
                        } : {})
                      }}
                    >
                      {plan.buttonText}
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
                {t('Start Your AI Video Creation Journey')}
              </Title>
              
              <Paragraph className="cta-description">
                {t('Register for free to get 2 generation opportunities, no credit card required, experience professional AI video generation instantly')}
              </Paragraph>
              
              <div className="cta-actions">
                <Button 
                  type="primary"
                  size="large"
                  icon={<RocketOutlined />}
                  onClick={handleGetStarted}
                  className="cta-primary-btn"
                >
                  {t('Start Creating')}
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
