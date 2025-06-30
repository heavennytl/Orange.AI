import React, { useState, useEffect } from 'react';
import {
  Card,
  Button,
  Row,
  Col,
  Switch,
  Badge,
  Divider,
  List,
  Typography,
  Space,
  message,
  Spin
} from 'antd';
import { CheckOutlined, CrownOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import subscriptionService from '../../services/subscriptionService';
import {
  SubscriptionTierConfig,
  SubscriptionTier,
  AllTiersResponse
} from '../../types/subscription';
import './PricingPage.css';

const { Title, Text } = Typography;

const PricingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [isYearly, setIsYearly] = useState(false);
  const [tiers, setTiers] = useState<SubscriptionTierConfig[]>([]);
  const [currentTier, setCurrentTier] = useState<SubscriptionTier | null>(null);

  useEffect(() => {
    loadTiers();
  }, []);

  const loadTiers = async () => {
    try {
      setLoading(true);
      const response: AllTiersResponse = await subscriptionService.getAllTiers();
      setTiers(response.tiers);
      setCurrentTier(response.current_user_tier || null);
    } catch (error) {
      message.error(t('pricing.loadError'));
      console.error('Failed to load tiers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (tier: SubscriptionTier) => {
    if (tier === SubscriptionTier.FREE) {
      return;
    }

    try {
      setUpgrading(tier);
      const response = await subscriptionService.upgradeSubscription({
        new_tier: tier,
        billing_cycle: isYearly ? 'yearly' : 'monthly'
      });

      // 跳转到PayPal支付页面
      window.location.href = response.approval_url;
    } catch (error: any) {
      message.error(error.response?.data?.detail || t('pricing.upgradeError'));
    } finally {
      setUpgrading(null);
    }
  };

  const getPrice = (tier: SubscriptionTierConfig) => {
    if (tier.tier === SubscriptionTier.FREE) {
      return { price: 0, period: t('pricing.free'), savings: 0 };
    }
    
    const price = isYearly ? tier.price_yearly : tier.price_monthly;
    const period = isYearly ? t('pricing.year') : t('pricing.month');
    const savings = isYearly && tier.price_monthly && tier.price_yearly
      ? Math.round(((tier.price_monthly * 12 - tier.price_yearly) / (tier.price_monthly * 12)) * 100)
      : 0;

    return { price, period, savings };
  };

  const getButtonText = (tier: SubscriptionTierConfig) => {
    if (currentTier === tier.tier) {
      return t('pricing.currentPlan');
    }
    if (tier.tier === SubscriptionTier.FREE) {
      return t('pricing.freePlan');
    }
    return t('pricing.choosePlan');
  };

  const getButtonProps = (tier: SubscriptionTierConfig) => {
    const isCurrentPlan = currentTier === tier.tier;
    const isFree = tier.tier === SubscriptionTier.FREE;
    
    return {
      type: tier.popular ? 'primary' : 'default',
      size: 'large',
      disabled: isCurrentPlan || isFree,
      loading: upgrading === tier.tier,
      onClick: () => handleUpgrade(tier.tier)
    } as const;
  };

  const renderFeatures = (tier: SubscriptionTierConfig) => {
    const features = i18n.language === 'zh' ? tier.features_zh : tier.features;
    
    return (
      <List
        size="small"
        dataSource={features}
        renderItem={(feature) => (
          <List.Item>
            <Space>
              <CheckOutlined style={{ color: '#52c41a' }} />
              <Text>{feature}</Text>
            </Space>
          </List.Item>
        )}
      />
    );
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="pricing-page">
      <div className="pricing-header">
        <Title level={1} style={{ textAlign: 'center', marginBottom: 16 }}>
          {t('pricing.title')}
        </Title>
        <Text type="secondary" style={{ fontSize: 18, display: 'block', textAlign: 'center' }}>
          {t('pricing.subtitle')}
        </Text>

        {/* 年付/月付切换 */}
        <div style={{ textAlign: 'center', margin: '40px 0' }}>
          <Space size="large">
            <Text strong>{t('pricing.monthly')}</Text>
            <Switch
              checked={isYearly}
              onChange={setIsYearly}
              size="default"
            />
            <Text strong>{t('pricing.yearly')}</Text>
            <Badge count={t('pricing.saveUpTo')} style={{ backgroundColor: '#f56a00' }} />
          </Space>
        </div>
      </div>

      {/* 套餐卡片 */}
      <Row gutter={[24, 24]} justify="center">
        {tiers.map((tier) => {
          const { price, period, savings } = getPrice(tier);
          const isPopular = tier.popular;
          
          return (
            <Col xs={24} sm={12} lg={6} key={tier.tier}>
              <Badge.Ribbon
                text={
                  <>
                    <CrownOutlined /> {t('pricing.mostPopular')}
                  </>
                }
                color="#f56a00"
                style={{ display: isPopular ? 'block' : 'none' }}
              >
                <Card
                  className={`pricing-card ${isPopular ? 'popular' : ''} ${
                    currentTier === tier.tier ? 'current' : ''
                  }`}
                  hoverable
                  style={{ height: '100%' }}
                >
                  {/* 套餐头部 */}
                  <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <Title level={3} style={{ marginBottom: 8 }}>
                      {i18n.language === 'zh' ? tier.name_zh : tier.name}
                    </Title>
                    
                    <div style={{ marginBottom: 16 }}>
                      <span style={{ fontSize: 36, fontWeight: 'bold' }}>
                        ${price}
                      </span>
                      <Text type="secondary">/{period}</Text>
                      {savings > 0 && (
                        <div>
                          <Text type="success" style={{ fontSize: 12 }}>
                            {t('pricing.save')} {savings}%
                          </Text>
                        </div>
                      )}
                    </div>

                    {tier.tier !== SubscriptionTier.FREE && (
                      <Text type="secondary">
                        {tier.credits_monthly} {t('pricing.creditsPerMonth')}
                      </Text>
                    )}
                    
                    {tier.tier === SubscriptionTier.FREE && (
                      <Text type="secondary">
                        {tier.lifetime_quota} {t('pricing.lifetimeVideos')}
                      </Text>
                    )}
                  </div>

                  <Divider />

                  {/* 功能列表 */}
                  <div style={{ marginBottom: 32, minHeight: 200 }}>
                    {renderFeatures(tier)}
                  </div>

                  {/* 选择按钮 */}
                  <Button
                    {...getButtonProps(tier)}
                    block
                    style={{ marginBottom: 16 }}
                  >
                    {getButtonText(tier)}
                  </Button>

                  {currentTier === tier.tier && (
                    <Text type="success" style={{ display: 'block', textAlign: 'center' }}>
                      <CheckOutlined /> {t('pricing.activePlan')}
                    </Text>
                  )}
                </Card>
              </Badge.Ribbon>
            </Col>
          );
        })}
      </Row>

      {/* 底部说明 */}
      <div style={{ textAlign: 'center', marginTop: 64, padding: '32px 0' }}>
        <Title level={3}>{t('pricing.faqTitle')}</Title>
        <Space direction="vertical" size="middle">
          <Text>{t('pricing.faq1')}</Text>
          <Text>{t('pricing.faq2')}</Text>
          <Text>{t('pricing.faq3')}</Text>
        </Space>
      </div>
    </div>
  );
};

export default PricingPage;
