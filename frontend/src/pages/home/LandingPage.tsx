import React from 'react';
import { Button, Row, Col, Typography, Space, Card, Tag, Statistic } from 'antd';
import {
  PlayCircleOutlined,
  RocketOutlined,
  StarOutlined,
  CameraOutlined,
  ThunderboltOutlined,
  GiftOutlined,
  CrownOutlined,
  CheckCircleOutlined,
  FireOutlined,
  TrophyOutlined,
  GlobalOutlined,
  SafetyOutlined,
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
      title: t('AI视频生成'),
      description: t('基于MiniMax最新AI模型，支持文本转视频、图片转视频'),
      highlight: 'AI驱动'
    },
    {
      icon: <CameraOutlined className="feature-icon" />,
      title: t('15种运镜效果'),
      description: t('专业级运镜控制：推拉变焦、左右摇摆、上下升降等'),
      highlight: '专业运镜'
    },
    {
      icon: <ThunderboltOutlined className="feature-icon" />,
      title: t('超清输出'),
      description: t('支持1080P超清视频输出，最长10秒精彩内容'),
      highlight: '1080P'
    },
    {
      icon: <GlobalOutlined className="feature-icon" />,
      title: t('多语言支持'),
      description: t('中英文界面切换，全球用户无障碍使用'),
      highlight: '国际化'
    },
  ];

  const stats = [
    { title: '用户总数', value: '10K+', icon: <TrophyOutlined /> },
    { title: '视频生成', value: '50K+', icon: <PlayCircleOutlined /> },
    { title: '客户满意度', value: '99%', icon: <StarOutlined /> },
    { title: '服务可用性', value: '99.9%', icon: <SafetyOutlined /> },
  ];

  const plans = [
    {
      name: 'Free',
      title: t('免费体验'),
      price: '$0',
      period: t('永久'),
      credits: '2次生成',
      description: '体验AI视频生成',
      popular: false,
      features: [
        t('2次生命周期生成额度'),
        t('支持所有AI模型'),
        t('15种运镜功能'),
        t('720P视频输出'),
        t('下载带水印'),
      ],
      buttonText: t('免费开始'),
      buttonType: 'default' as const,
      color: '#8c8c8c',
      bgColor: 'rgba(140, 140, 140, 0.1)',
    },
    {
      name: 'Standard',
      title: t('标准版'),
      price: '$12.99',
      originalPrice: '$14.99',
      period: t('/月'),
      credits: '1000积分',
      description: '个人创作者首选',
      popular: false,
      features: [
        t('1000积分/月（约33个视频）'),
        t('支持所有AI模型'),
        t('15种运镜功能'),
        t('1080P超清输出'),
        t('无水印下载'),
        t('优先队列处理'),
      ],
      buttonText: t('立即订阅'),
      buttonType: 'primary' as const,
      color: '#1890ff',
      bgColor: 'rgba(24, 144, 255, 0.1)',
    },
    {
      name: 'Pro',
      title: t('专业版'),
      price: '$44.99',
      originalPrice: '$54.99',
      period: t('/月'),
      credits: '4500积分',
      description: '专业团队推荐',
      popular: true,
      features: [
        t('4500积分/月（约150个视频）'),
        t('支持所有AI模型'),
        t('15种运镜功能'),
        t('1080P超清输出'),
        t('无水印下载'),
        t('优先队列处理'),
        t('专属客服支持'),
      ],
      buttonText: t('选择专业版'),
      buttonType: 'primary' as const,
      color: '#FF8C00',
      bgColor: 'rgba(255, 140, 0, 0.1)',
    },
    {
      name: 'Ultimate',
      title: t('旗舰版'),
      price: '$129.99',
      originalPrice: '$149.99',
      period: t('/月'),
      credits: '15000积分',
      description: '企业级解决方案',
      popular: false,
      features: [
        t('15000积分/月（约500个视频）'),
        t('支持所有AI模型'),
        t('15种运镜功能'),
        t('1080P超清输出'),
        t('无水印下载'),
        t('优先队列处理'),
        t('专属客服支持'),
        t('API接口访问'),
      ],
      buttonText: t('选择旗舰版'),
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
      navigate('/pricing');
    }
  };

  return (
    <PageLayout showFooter={true}>
      <div className="landing-page">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-container">
            <div className="hero-content">
              <div className="hero-badge">
                <FireOutlined className="badge-icon" />
                <span>AI视频生成平台</span>
              </div>
              
              <Title level={1} className="hero-title">
                🍊 Orange.ai
              </Title>
              
              <Title level={2} className="hero-subtitle">
                {t('专业级AI视频生成平台')}
              </Title>
              
              <Paragraph className="hero-description">
                {t('基于MiniMax最新AI模型，支持文本转视频、图片转视频，15种专业运镜效果，为全球用户提供专业级AI视频创作服务')}
              </Paragraph>
              
              <div className="hero-actions">
                <Button 
                  type="primary" 
                  size="large"
                  icon={<RocketOutlined />}
                  onClick={handleGetStarted}
                  className="primary-cta-btn"
                >
                  {t('免费开始创作')}
                </Button>
                
                <Button 
                  size="large"
                  icon={<PlayCircleOutlined />}
                  className="secondary-cta-btn"
                  onClick={() => navigate('/workspace')}
                >
                  {t('观看演示')}
                </Button>
              </div>
              
              <div className="hero-stats">
                {stats.map((stat, index) => (
                  <div key={index} className="stat-item">
                    <div className="stat-icon">{stat.icon}</div>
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
                    <span>体验AI视频生成</span>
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
                {t('为什么选择Orange.ai')}
              </Title>
              <Paragraph className="section-description">
                {t('专业AI技术，简单易用界面，为您的创意赋能')}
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
                {t('灵活的订阅方案')}
              </Title>
              <Paragraph className="section-description">
                {t('从免费体验到专业创作，总有适合您的方案')}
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
                        <span>{t('最受欢迎')}</span>
                      </div>
                    )}
                    
                    <div className="pricing-header">
                      <Title level={4} className="plan-title">
                        {plan.title}
                      </Title>
                      <Text className="plan-description">
                        {plan.description}
                      </Text>
                      
                      <div className="price-container">
                        <div className="price-main">
                          <span className="price-value" style={{ color: plan.color }}>
                            {plan.price}
                          </span>
                          <span className="price-period">
                            {plan.period}
                          </span>
                        </div>
                        {plan.originalPrice && (
                          <div className="price-original">
                            <Text delete style={{ color: '#8c8c8c' }}>
                              {plan.originalPrice}
                            </Text>
                          </div>
                        )}
                      </div>
                      
                      <Tag 
                        color={plan.popular ? 'orange' : 'blue'}
                        className="credits-tag"
                      >
                        {plan.credits}
                      </Tag>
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
                {t('开始您的AI视频创作之旅')}
              </Title>
              
              <Paragraph className="cta-description">
                {t('免费注册即可获得2次生成机会，无需信用卡，立即体验专业AI视频生成')}
              </Paragraph>
              
              <Space size="large" className="cta-actions">
                <Button 
                  type="primary"
                  size="large"
                  icon={<GiftOutlined />}
                  onClick={handleGetStarted}
                  className="cta-primary-btn"
                >
                  {t('免费注册')}
                </Button>
                
                <Button 
                  size="large"
                  icon={<CrownOutlined />}
                  onClick={() => navigate('/pricing')}
                  className="cta-secondary-btn"
                >
                  {t('查看套餐')}
                </Button>
              </Space>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
