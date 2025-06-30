import React from 'react';
import { Button, Row, Col, Typography, Space, Card, Tag } from 'antd';
import {
  PlayCircleOutlined,
  RocketOutlined,
  StarOutlined,
  CameraOutlined,
  ThunderboltOutlined,
  GiftOutlined,
  CrownOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../../components/layout/PageLayout';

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
      }, 500); // 等待页面加载完成
    }
  }, []);

  const features = [
    {
      icon: <PlayCircleOutlined style={{ fontSize: 48, color: '#ff6b35' }} />,
      title: t('AI视频生成'),
      description: t('文本转视频、图片转视频，专业级AI模型'),
    },
    {
      icon: <CameraOutlined style={{ fontSize: 48, color: '#ff6b35' }} />,
      title: t('15种运镜效果'),
      description: t('左移右移、推拉变焦、上下摇摆等专业运镜'),
    },
    {
      icon: <ThunderboltOutlined style={{ fontSize: 48, color: '#ff6b35' }} />,
      title: t('快速生成'),
      description: t('平均5-10分钟完成视频生成，效率极高'),
    },
    {
      icon: <StarOutlined style={{ fontSize: 48, color: '#ff6b35' }} />,
      title: t('超清画质'),
      description: t('支持1080P超清输出，专业品质保证'),
    },
  ];

  const plans = [
    {
      name: 'Free',
      title: t('免费体验'),
      price: '¥0',
      period: t('永久'),
      credits: '2次生成',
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
    },
    {
      name: 'Standard',
      title: t('标准版'),
      price: '¥29',
      period: t('/月'),
      credits: '100积分',
      popular: false,
      features: [
        t('100积分/月（约50个视频）'),
        t('支持所有AI模型'),
        t('15种运镜功能'),
        t('1080P超清输出'),
        t('无水印下载'),
        t('优先队列处理'),
      ],
      buttonText: t('立即订阅'),
      buttonType: 'primary' as const,
    },
    {
      name: 'Pro',
      title: t('专业版'),
      price: '¥79',
      period: t('/月'),
      credits: '300积分',
      popular: true,
      features: [
        t('300积分/月（约150个视频）'),
        t('支持所有AI模型'),
        t('15种运镜功能'),
        t('1080P超清输出'),
        t('无水印下载'),
        t('优先队列处理'),
        t('专属客服支持'),
      ],
      buttonText: t('选择专业版'),
      buttonType: 'primary' as const,
    },
    {
      name: 'Ultimate',
      title: t('旗舰版'),
      price: '¥199',
      period: t('/月'),
      credits: '1000积分',
      popular: false,
      features: [
        t('1000积分/月（约500个视频）'),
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
    },
  ];

  const handleGetStarted = () => {
    // 检查用户是否已登录
    const token = localStorage.getItem('accessToken');
    if (token) {
      // 已登录，跳转到工作台
      navigate('/workspace');
    } else {
      // 未登录，跳转到注册页
      navigate('/register');
    }
  };

  const handleSubscribe = (planName: string) => {
    if (planName === 'Free') {
      navigate('/register');
    } else {
      navigate('/pricing');
    }
  };

  return (
    <PageLayout showFooter={true}>
      <div style={{ overflow: 'hidden' }}>
      {/* Hero Section */}
      <section style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '100px 0',
        textAlign: 'center',
        color: 'white'
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <Title 
            level={1} 
            style={{ 
              color: 'white', 
              fontSize: '3.5rem',
              marginBottom: 24,
              fontWeight: 'bold'
            }}
          >
            🍊 Orange.ai
          </Title>
          
          <Title 
            level={2} 
            style={{ 
              color: 'white', 
              fontSize: '2rem',
              marginBottom: 32,
              fontWeight: 'normal'
            }}
          >
            {t('AI驱动的专业视频生成平台')}
          </Title>
          
          <Paragraph 
            style={{ 
              fontSize: '1.2rem', 
              color: 'rgba(255,255,255,0.9)',
              marginBottom: 48,
              maxWidth: 600,
              margin: '0 auto 48px'
            }}
          >
            {t('基于MiniMax最新AI模型，支持文本转视频、图片转视频，15种专业运镜效果，打造您的专属视频内容')}
          </Paragraph>
          
          <Button 
            type="primary" 
            size="large"
            icon={<RocketOutlined />}
            onClick={handleGetStarted}
            style={{
              height: 56,
              padding: '0 40px',
              fontSize: '18px',
              borderRadius: 28,
              background: '#ff6b35',
              borderColor: '#ff6b35',
              boxShadow: '0 8px 24px rgba(255, 107, 53, 0.3)'
            }}
          >
            {t('免费开始创作')}
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section style={{ padding: '100px 0', backgroundColor: '#f8f9fa' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ textAlign: 'center', marginBottom: 80 }}>
            <Title level={2} style={{ marginBottom: 16 }}>
              {t('为什么选择Orange.ai')}
            </Title>
            <Paragraph style={{ fontSize: '1.1rem', color: '#666' }}>
              {t('专业AI技术，简单易用界面，为您的创意赋能')}
            </Paragraph>
          </div>
          
          <Row gutter={[32, 32]}>
            {features.map((feature, index) => (
              <Col key={index} xs={24} sm={12} lg={6}>
                <Card 
                  bordered={false}
                  style={{ 
                    textAlign: 'center', 
                    height: '100%',
                    borderRadius: 16,
                    boxShadow: '0 4px 24px rgba(0,0,0,0.06)'
                  }}
                >
                  <div style={{ marginBottom: 24 }}>
                    {feature.icon}
                  </div>
                  <Title level={4} style={{ marginBottom: 16 }}>
                    {feature.title}
                  </Title>
                  <Paragraph style={{ color: '#666' }}>
                    {feature.description}
                  </Paragraph>
                </Card>
              </Col>
            ))}
          </Row>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing-section" style={{ padding: '100px 0' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px' }}>
          <div style={{ textAlign: 'center', marginBottom: 80 }}>
            <Title level={2} style={{ marginBottom: 16 }}>
              {t('灵活的订阅方案')}
            </Title>
            <Paragraph style={{ fontSize: '1.1rem', color: '#666' }}>
              {t('从免费体验到专业创作，总有适合您的方案')}
            </Paragraph>
          </div>
          
          <Row gutter={[24, 24]} justify="center">
            {plans.map((plan, index) => (
              <Col key={index} xs={24} sm={12} lg={6}>
                <Card 
                  style={{ 
                    textAlign: 'center',
                    height: '100%',
                    borderRadius: 16,
                    position: 'relative',
                    border: plan.popular ? '2px solid #ff6b35' : '1px solid #d9d9d9',
                    boxShadow: plan.popular 
                      ? '0 8px 32px rgba(255, 107, 53, 0.2)' 
                      : '0 4px 24px rgba(0,0,0,0.06)'
                  }}
                >
                  {plan.popular && (
                    <div style={{
                      position: 'absolute',
                      top: -12,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: '#ff6b35',
                      color: 'white',
                      padding: '4px 16px',
                      borderRadius: 12,
                      fontSize: '12px',
                      fontWeight: 'bold'
                    }}>
                      <StarOutlined style={{ marginRight: 4 }} />
                      {t('最受欢迎')}
                    </div>
                  )}
                  
                  <div style={{ padding: '24px 0' }}>
                    <Title level={4} style={{ marginBottom: 8 }}>
                      {plan.title}
                    </Title>
                    
                    <div style={{ marginBottom: 24 }}>
                      <span style={{ 
                        fontSize: '2.5rem', 
                        fontWeight: 'bold',
                        color: plan.popular ? '#ff6b35' : '#333'
                      }}>
                        {plan.price}
                      </span>
                      <span style={{ color: '#666', marginLeft: 4 }}>
                        {plan.period}
                      </span>
                    </div>
                    
                    <Tag 
                      color={plan.popular ? 'orange' : 'blue'}
                      style={{ marginBottom: 24, fontSize: '14px', padding: '4px 12px' }}
                    >
                      {plan.credits}
                    </Tag>
                    
                    <div style={{ textAlign: 'left', marginBottom: 32 }}>
                      {plan.features.map((feature, featureIndex) => (
                        <div key={featureIndex} style={{ 
                          marginBottom: 12, 
                          display: 'flex', 
                          alignItems: 'center' 
                        }}>
                          <CheckCircleOutlined 
                            style={{ 
                              color: '#52c41a', 
                              marginRight: 8,
                              fontSize: 16
                            }} 
                          />
                          <Text style={{ fontSize: '14px' }}>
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
                      style={{
                        height: 48,
                        borderRadius: 24,
                        fontSize: '16px',
                        fontWeight: 'bold',
                        ...(plan.popular ? {
                          background: '#ff6b35',
                          borderColor: '#ff6b35'
                        } : {})
                      }}
                    >
                      {plan.buttonText}
                    </Button>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ 
        background: 'linear-gradient(135deg, #ff6b35 0%, #f7931e 100%)',
        padding: '80px 0',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px' }}>
          <Title 
            level={2} 
            style={{ 
              color: 'white', 
              marginBottom: 24,
              fontSize: '2.5rem'
            }}
          >
            {t('开始您的AI视频创作之旅')}
          </Title>
          
          <Paragraph 
            style={{ 
              fontSize: '1.2rem', 
              color: 'rgba(255,255,255,0.9)',
              marginBottom: 48 
            }}
          >
            {t('免费注册即可获得2次生成机会，无需信用卡，立即体验专业AI视频生成')}
          </Paragraph>
          
          <Space size="large">
            <Button 
              type="primary"
              size="large"
              icon={<GiftOutlined />}
              onClick={handleGetStarted}
              style={{
                height: 56,
                padding: '0 40px',
                fontSize: '18px',
                borderRadius: 28,
                background: 'white',
                borderColor: 'white',
                color: '#ff6b35',
                fontWeight: 'bold',
                boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
              }}
            >
              {t('免费注册')}
            </Button>
            
            <Button 
              size="large"
              icon={<CrownOutlined />}
              onClick={() => navigate('/pricing')}
              style={{
                height: 56,
                padding: '0 40px',
                fontSize: '18px',
                borderRadius: 28,
                borderColor: 'white',
                color: 'white',
                background: 'rgba(255,255,255,0.1)',
                backdropFilter: 'blur(10px)'
              }}
            >
              {t('查看套餐')}
            </Button>
          </Space>
        </div>
      </section>
      </div>
    </PageLayout>
  );
};
