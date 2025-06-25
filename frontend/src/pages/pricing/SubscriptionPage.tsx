import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Result,
  Button,
  Card,
  Spin,
  Typography,
  Space,
  Tag,
  Divider
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  CrownOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import subscriptionService from '../../services/subscriptionService';

const { Title, Text, Paragraph } = Typography;

const SubscriptionPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'success' | 'error' | 'processing' | null>(null);
  const [subscriptionInfo, setSubscriptionInfo] = useState<any>(null);

  // 从URL参数获取支付信息
  const token = searchParams.get('token');
  const payerID = searchParams.get('PayerID');
  const subscriptionID = searchParams.get('subscription_id');
  const cancelled = searchParams.get('cancelled');

  useEffect(() => {
    handlePaymentResult();
  }, [token, payerID, subscriptionID, cancelled]);

  const handlePaymentResult = async () => {
    try {
      setLoading(true);

      // 如果用户取消了支付
      if (cancelled === 'true') {
        setStatus('error');
        setLoading(false);
        return;
      }

      // 如果有subscription_id，说明支付成功，获取订阅信息
      if (subscriptionID) {
        const stats = await subscriptionService.getSubscriptionStats();
        setSubscriptionInfo(stats);
        setStatus('success');
      } else if (token && payerID) {
        // 处理中状态，需要后端验证支付
        setStatus('processing');
        
        // 这里可以调用后端API验证支付状态
        // 目前先模拟处理
        setTimeout(async () => {
          try {
            const stats = await subscriptionService.getSubscriptionStats();
            setSubscriptionInfo(stats);
            setStatus('success');
          } catch (error) {
            setStatus('error');
          }
        }, 3000);
      } else {
        setStatus('error');
      }
    } catch (error) {
      console.error('Payment result error:', error);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const getTierDisplayName = (tier: string) => {
    const names = {
      free: { en: 'Free', zh: '免费版' },
      standard: { en: 'Standard', zh: '标准版' },
      pro: { en: 'Pro', zh: '专业版' },
      ultimate: { en: 'Ultimate', zh: '旗舰版' }
    };
    
    return i18n.language === 'zh' 
      ? names[tier as keyof typeof names]?.zh || tier
      : names[tier as keyof typeof names]?.en || tier;
  };

  const getTierColor = (tier: string) => {
    const colors = {
      free: '#8c8c8c',
      standard: '#1890ff',
      pro: '#f56a00',
      ultimate: '#722ed1'
    };
    return colors[tier as keyof typeof colors] || '#1890ff';
  };

  if (loading) {
    return (
      <div style={{ 
        minHeight: '60vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 24
      }}>
        <Spin size="large" indicator={<LoadingOutlined style={{ fontSize: 48 }} />} />
        <Title level={3}>{t('subscription.processing')}</Title>
        <Text type="secondary">{t('subscription.processingDesc')}</Text>
      </div>
    );
  }

  // 成功页面
  if (status === 'success') {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 20px' }}>
        <Result
          status="success"
          title={t('subscription.paymentSuccess')}
          subTitle={t('subscription.paymentSuccessDesc')}
          extra={[
            <Button type="primary" key="dashboard" onClick={() => navigate('/dashboard')}>
              {t('subscription.goToDashboard')}
            </Button>,
            <Button key="profile" onClick={() => navigate('/profile/subscription')}>
              {t('subscription.manageSubscription')}
            </Button>,
          ]}
        />

        {subscriptionInfo && (
          <Card 
            style={{ marginTop: 32 }}
            title={
              <Space>
                <CrownOutlined style={{ color: getTierColor(subscriptionInfo.current_tier) }} />
                {t('subscription.subscriptionDetails')}
              </Space>
            }
          >
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text strong>{t('subscription.currentPlan')}</Text>
                <Space>
                  <Tag color={getTierColor(subscriptionInfo.current_tier)}>
                    {getTierDisplayName(subscriptionInfo.current_tier)}
                  </Tag>
                  <Tag color="success">{t('subscription.active')}</Tag>
                </Space>
              </div>

              <Divider style={{ margin: '16px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text>{t('subscription.monthlyCredits')}</Text>
                <Text strong>{subscriptionInfo.total_credits} {t('subscription.credits')}</Text>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text>{t('subscription.remainingCredits')}</Text>
                <Text strong style={{ color: '#52c41a' }}>
                  {subscriptionInfo.remaining_credits} {t('subscription.credits')}
                </Text>
              </div>

              {subscriptionInfo.next_reset_date && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text>{t('subscription.nextReset')}</Text>
                  <Text>
                    {new Date(subscriptionInfo.next_reset_date).toLocaleDateString(
                      i18n.language === 'zh' ? 'zh-CN' : 'en-US'
                    )}
                  </Text>
                </div>
              )}
            </Space>
          </Card>
        )}

        <Card style={{ marginTop: 24 }}>
          <Title level={4}>{t('subscription.nextSteps')}</Title>
          <Space direction="vertical" size="small">
            <Text>• {t('subscription.nextStep1')}</Text>
            <Text>• {t('subscription.nextStep2')}</Text>
            <Text>• {t('subscription.nextStep3')}</Text>
            <Text>• {t('subscription.nextStep4')}</Text>
          </Space>
        </Card>
      </div>
    );
  }

  // 处理中页面
  if (status === 'processing') {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
        <Result
          icon={<LoadingOutlined style={{ fontSize: 72, color: '#1890ff' }} />}
          title={t('subscription.verifyingPayment')}
          subTitle={t('subscription.verifyingPaymentDesc')}
        />
        
        <Card style={{ marginTop: 32 }}>
          <Space direction="vertical" size="middle" style={{ width: '100%', textAlign: 'center' }}>
            <Text>{t('subscription.processingSteps')}</Text>
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 24 }}>
              <div>
                <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a' }} />
                <div style={{ marginTop: 8 }}>
                  <Text>{t('subscription.step1Complete')}</Text>
                </div>
              </div>
              <div>
                <LoadingOutlined style={{ fontSize: 24, color: '#1890ff' }} />
                <div style={{ marginTop: 8 }}>
                  <Text>{t('subscription.step2Processing')}</Text>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 24, color: '#d9d9d9' }}>⚡</div>
                <div style={{ marginTop: 8 }}>
                  <Text type="secondary">{t('subscription.step3Pending')}</Text>
                </div>
              </div>
            </div>
          </Space>
        </Card>
      </div>
    );
  }

  // 错误页面
  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 20px' }}>
      <Result
        status="error"
        title={t('subscription.paymentFailed')}
        subTitle={
          cancelled === 'true' 
            ? t('subscription.paymentCancelled')
            : t('subscription.paymentFailedDesc')
        }
        extra={[
          <Button type="primary" key="retry" onClick={() => navigate('/pricing')}>
            {t('subscription.tryAgain')}
          </Button>,
          <Button key="support" onClick={() => navigate('/support')}>
            {t('subscription.contactSupport')}
          </Button>,
        ]}
      />

      <Card style={{ marginTop: 32 }}>
        <Title level={4}>{t('subscription.whatHappened')}</Title>
        <Space direction="vertical" size="small">
          {cancelled === 'true' ? (
            <>
              <Text>• {t('subscription.userCancelledPayment')}</Text>
              <Text>• {t('subscription.noChargesMade')}</Text>
              <Text>• {t('subscription.canRetry')}</Text>
            </>
          ) : (
            <>
              <Text>• {t('subscription.paymentProcessingError')}</Text>
              <Text>• {t('subscription.possibleReasons')}</Text>
              <Text>• {t('subscription.contactSupportIfPersists')}</Text>
            </>
          )}
        </Space>

        <Divider />

        <Title level={5}>{t('subscription.needHelp')}</Title>
        <Text>{t('subscription.supportInfo')}</Text>
      </Card>
    </div>
  );
};

export default SubscriptionPage;
