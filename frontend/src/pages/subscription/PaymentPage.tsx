import React, { useState, useEffect } from 'react';
import { Card, Typography, Button, Space, Divider, Alert, Spin, message, Row, Col } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  CreditCardOutlined,
  CheckCircleOutlined,
  LoadingOutlined,
  ArrowLeftOutlined,
  PayCircleOutlined
} from '@ant-design/icons';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import { subscriptionService } from '../../services/subscriptionService';
import { SUBSCRIPTION_TIERS } from '../../constants/subscriptionTiers';
import { SubscriptionTier, SubscriptionTierConfig } from '../../types/subscription';

const { Title, Text, Paragraph } = Typography;

interface PaymentPageProps {}

const PaymentPage: React.FC<PaymentPageProps> = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const authState = useSelector((state: RootState) => state.auth);
  
  // 获取URL参数
  const tier = searchParams.get('tier') as SubscriptionTier || SubscriptionTier.STANDARD;
  const billing = (searchParams.get('billing') || 'monthly') as 'monthly';
  
  // 状态管理
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTierConfig | null>(null);

  // 获取选定的套餐配置
  const planConfig = SUBSCRIPTION_TIERS.find(plan => plan.tier === tier);

  useEffect(() => {
    // 🔥 修复：等待认证状态加载完成，避免页面刷新时误判
    if (authState.loading) {
      // 认证状态还在加载中，等待完成
      return;
    }

    // 检查用户是否已登录
    if (!authState.isAuthenticated) {
      message.warning(t('payment.loginRequired'));
      navigate('/auth/login');
      return;
    }

    // 检查套餐配置是否有效
    if (!planConfig) {
      message.error('无效的套餐选择');
      navigate('/');
      return;
    }

    setSelectedPlan(planConfig);
  }, [authState.isAuthenticated, authState.loading, tier, planConfig, navigate]);

  // 处理PayPal支付
  const handlePayPalPayment = async () => {
    setPaymentLoading(true);

    try {
      console.log('🚀 开始PayPal支付流程...', { tier, billing });

      // 调用后端创建PayPal订阅
      const response = await subscriptionService.upgradeSubscription({
        new_tier: tier,
        billing_cycle: "monthly"
      });

      console.log('✅ PayPal订阅创建成功:', response);

      // 🔥 修复：服务层已经正确解包数据，直接访问approval_url
      if (response.approval_url) {
        // 重定向到PayPal支付页面
        window.location.href = response.approval_url;
      } else {
        console.error('❌ 后端返回数据结构:', response);
        throw new Error(t('payment.noPaymentLink'));
      }

    } catch (error: any) {
      console.error('❌ PayPal支付创建失败:', error);
      message.error(error.response?.data?.detail || error.message || t('payment.paymentFailed'));
    } finally {
      setPaymentLoading(false);
    }
  };

  // 处理返回
  const handleGoBack = () => {
    navigate('/#pricing-section');
  };

  if (!selectedPlan) {
    return (
      <PageLayout>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '60vh' 
        }}>
          <Spin size="large" />
        </div>
      </PageLayout>
    );
  }

  const price = selectedPlan.price_monthly;  // 只使用月度价格
  const credits = selectedPlan.credits_monthly;  // 只使用月度积分

  // 套餐颜色映射
  const tierColors = {
    [SubscriptionTier.FREE]: '#8c8c8c',
    [SubscriptionTier.STANDARD]: '#1890ff',
    [SubscriptionTier.PRO]: '#FF8C00',
    [SubscriptionTier.ULTIMATE]: '#722ed1'
  };

  const planColor = tierColors[selectedPlan.tier] || '#FF8C00';

  return (
    <PageLayout>
      <div style={{ 
        maxWidth: 800, 
        margin: '40px auto', 
        padding: '0 24px' 
      }}>
        {/* 返回按钮 */}
        <Button 
          type="text" 
          icon={<ArrowLeftOutlined />} 
          onClick={handleGoBack}
          style={{ marginBottom: 24, color: '#ffffff' }}
        >
          {t('payment.backToPricing')}
        </Button>

        <Row gutter={24}>
          {/* 套餐信息 */}
          <Col xs={24} lg={12}>
            <Card
              title={t('payment.planDetails')}
              style={{
                backgroundColor: '#1a1a1a',
                border: '1px solid #333',
                marginBottom: 24
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <Title level={3} style={{ color: planColor, margin: 0 }}>
                  {selectedPlan.name_zh || selectedPlan.name}
                </Title>
                <div style={{ fontSize: 32, fontWeight: 'bold', color: '#ffffff', margin: '16px 0' }}>
                  ${price}
                  <span style={{ fontSize: 16, color: '#999', marginLeft: 8 }}>
                    {t('payment.perMonth')}
                  </span>
                </div>
                <Text style={{ color: '#999' }}>
                  {selectedPlan.description_zh || selectedPlan.description}
                </Text>
              </div>

              <Divider style={{ borderColor: '#333' }} />

              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ color: '#ffffff' }}>{t('payment.features')}:</Text>
              </div>
              
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                {(selectedPlan.features_zh || selectedPlan.features || []).map((feature, index) => (
                  <div key={index} style={{ display: 'flex', alignItems: 'center' }}>
                    <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />
                    <Text style={{ color: '#cccccc' }}>{feature}</Text>
                  </div>
                ))}
              </Space>

              <Divider style={{ borderColor: '#333' }} />

              <div style={{ textAlign: 'center' }}>
                <Text style={{ color: '#FF8C00', fontSize: 16, fontWeight: 'bold' }}>
                  💎 {t('payment.monthlyCredits')}: {credits.toLocaleString()}
                </Text>
              </div>
            </Card>
          </Col>

          {/* 支付方式 */}
          <Col xs={24} lg={12}>
            <Card
              title={t('payment.paymentMethod')}
              style={{
                backgroundColor: '#1a1a1a',
                border: '1px solid #333'
              }}
            >
              <Alert
                message={t('payment.paypalPayment')}
                description={t('payment.paypalDescription')}
                type="info"
                showIcon
                style={{
                  marginBottom: 24,
                  backgroundColor: 'rgba(24, 144, 255, 0.1)',
                  border: '1px solid rgba(24, 144, 255, 0.3)'
                }}
              />

              <div style={{ marginBottom: 24 }}>
                <Title level={4} style={{ color: '#ffffff', marginBottom: 16 }}>
                  <PayCircleOutlined style={{ marginRight: 8, color: '#FF8C00' }} />
                  {t('payment.paypalPayment')}
                </Title>
                <Paragraph style={{ color: '#cccccc', marginBottom: 16 }}>
                  {t('payment.paypalSupportText')}
                </Paragraph>
              </div>

              <Button
                type="primary"
                size="large"
                block
                loading={paymentLoading}
                onClick={handlePayPalPayment}
                icon={paymentLoading ? <LoadingOutlined /> : <CreditCardOutlined />}
                style={{
                  height: 56,
                  fontSize: 16,
                  fontWeight: 'bold',
                  backgroundColor: '#0070ba',
                  borderColor: '#0070ba',
                  background: 'linear-gradient(135deg, #0070ba, #003087)'
                }}
              >
                {paymentLoading ? t('payment.creating') : t('payment.payButton', { price })}
              </Button>

              <div style={{ marginTop: 16, textAlign: 'center' }}>
                <Text style={{ color: '#999', fontSize: 12 }}>
                  {t('payment.agreementText')}
                  <a href="/terms" style={{ color: '#FF8C00' }}> {t('payment.termsOfService')} </a>
                  {t('payment.and')}
                  <a href="/privacy" style={{ color: '#FF8C00' }}> {t('payment.privacyPolicy')}</a>
                </Text>
              </div>

              <Alert
                message={t('payment.subscriptionNotes')}
                description={
                  <ul style={{ margin: 0, paddingLeft: 16 }}>
                    <li>{t('payment.autoRenewal')}</li>
                    <li>{t('payment.creditsReset')}</li>
                    <li>{t('payment.cancelAnytime')}</li>
                  </ul>
                }
                type="warning"
                showIcon
                style={{
                  marginTop: 24,
                  backgroundColor: 'rgba(250, 173, 20, 0.1)',
                  border: '1px solid rgba(250, 173, 20, 0.3)'
                }}
              />
            </Card>
          </Col>
        </Row>
      </div>
    </PageLayout>
  );
};

export default PaymentPage; 