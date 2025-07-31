import React, { useState, useEffect } from 'react';
import { Result, Button, Card, Typography, Space, Spin, message, Statistic, Row, Col } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  CheckCircleOutlined,
  HomeOutlined,
  CrownOutlined,
  VideoCameraOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { RootState } from '../../store';
import PageLayout from '../../components/layout/PageLayout';
import { subscriptionService } from '../../services/subscriptionService';
import { updateSubscription } from '../../store/subscriptionSlice';
import { SubscriptionTier, SubscriptionStatus } from '../../types/subscription';

const { Title, Text, Paragraph } = Typography;

const PaymentSuccessPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const authState = useSelector((state: RootState) => state.auth);
  
  // 获取URL参数
  const subscriptionId = searchParams.get('subscription_id');
  const token = searchParams.get('token');
  
  // 状态管理
  const [loading, setLoading] = useState(true);
  const [subscriptionInfo, setSubscriptionInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const processPaymentSuccess = async () => {
      try {
        console.log('🎉 处理支付成功回调...', { subscriptionId, token });

        // 🔥 修复：等待认证状态加载完成，避免页面刷新时误判
        if (authState.loading) {
          // 认证状态还在加载中，等待完成
          return;
        }

        // 检查用户是否已登录
        if (!authState.isAuthenticated) {
          throw new Error('用户未登录');
        }

        // 等待一段时间让PayPal webhook处理完成
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // 获取最新的订阅信息
        const stats = await subscriptionService.getSubscriptionStats();
        console.log('✅ 订阅状态更新成功:', stats);
        
        // 🔥 更新Redux状态
        dispatch(updateSubscription({
          currentTier: stats.current_tier as SubscriptionTier,
          status: stats.current_status as SubscriptionStatus,
          remainingCredits: stats.remaining_credits,
          totalCredits: stats.total_credits,
          loading: false
        }));
        
        setSubscriptionInfo(stats);
        message.success(t('paymentSuccess.processingSuccess'));

      } catch (error: any) {
        console.error('❌ 处理支付成功回调失败:', error);
        setError(error.message || 'Processing payment information failed');
        message.error(t('paymentSuccess.processingError'));
      } finally {
        setLoading(false);
      }
    };

    processPaymentSuccess();
  }, [authState.isAuthenticated, authState.loading, subscriptionId, token]);

  const handleGoToWorkspace = () => {
    navigate('/workspace');
  };

  const handleGoToProfile = () => {
    navigate('/profile#subscription');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  if (loading) {
    return (
      <PageLayout>
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column',
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '60vh',
          textAlign: 'center'
        }}>
          <Spin size="large" />
          <Title level={3} style={{ color: '#ffffff', marginTop: 24 }}>
            正在处理您的支付信息...
          </Title>
          <Text style={{ color: '#999' }}>
            请稍候，我们正在确认您的订阅状态
          </Text>
        </div>
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout>
        <div style={{ maxWidth: 600, margin: '40px auto', padding: '0 24px' }}>
          <Result
            status="warning"
            title="支付信息处理中"
            subTitle={error}
            extra={[
              <Button key="profile" type="primary" onClick={handleGoToProfile}>
                查看订阅状态
              </Button>,
              <Button key="home" onClick={handleGoHome}>
                返回首页
              </Button>
            ]}
          />
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div style={{ maxWidth: 800, margin: '40px auto', padding: '0 24px' }}>
        <Result
          status="success"
          title={t('paymentSuccess.title')}
          subTitle={t('paymentSuccess.subtitle')}
          extra={[
            <Button
              key="workspace"
              type="primary"
              size="large"
              icon={<VideoCameraOutlined />}
              onClick={handleGoToWorkspace}
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00',
                marginRight: 16
              }}
            >
              {t('paymentSuccess.startCreating')}
            </Button>,
            <Button
              key="profile"
              size="large"
              icon={<CrownOutlined />}
              onClick={handleGoToProfile}
            >
              {t('paymentSuccess.viewSubscription')}
            </Button>
          ]}
        />

        {/* 订阅信息卡片 */}
        {subscriptionInfo && (
          <Card
            style={{
              backgroundColor: '#1a1a1a',
              border: '1px solid #333',
              marginTop: 32
            }}
            title={
              <Space>
                <CheckCircleOutlined style={{ color: '#52c41a' }} />
                <span style={{ color: '#ffffff' }}>{t('paymentSuccess.subscriptionActive')}</span>
              </Space>
            }
          >
            <Row gutter={24}>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Current Plan"
                  value={subscriptionInfo.current_tier}
                  valueStyle={{ color: '#FF8C00', textTransform: 'capitalize' }}
                  prefix={<CrownOutlined />}
                />
              </Col>
              <Col xs={24} sm={8}>
                <Statistic
                  title={t('paymentSuccess.monthlyCredits')}
                  value={subscriptionInfo.remaining_credits}
                  valueStyle={{ color: '#52c41a' }}
                  prefix={<ThunderboltOutlined />}
                />
              </Col>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Total Credits"
                  value={subscriptionInfo.total_credits}
                  valueStyle={{ color: '#1890ff' }}
                  prefix="💎"
                />
              </Col>
            </Row>

            <div style={{ marginTop: 24, padding: 16, backgroundColor: '#2a2a2a', borderRadius: 8 }}>
              <Title level={4} style={{ color: '#ffffff', marginBottom: 16 }}>
                🎯 {t('paymentSuccess.experiencePremiumFeatures')}
              </Title>
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <Text style={{ color: '#cccccc' }}>
                  • 🚀 {t('paymentSuccess.higherPriority')}
                </Text>
                <Text style={{ color: '#cccccc' }}>
                  • 💎 {t('paymentSuccess.moreCredits')}
                </Text>
                <Text style={{ color: '#cccccc' }}>
                  • 🎨 {t('paymentSuccess.watermarkFree')}
                </Text>
                <Text style={{ color: '#cccccc' }}>
                  • ⚡ {t('paymentSuccess.fasterProcessing')}
                </Text>
              </Space>
            </div>
          </Card>
        )}

        {/* 下一步指引 */}
        <Card
          style={{
            backgroundColor: 'rgba(255, 140, 0, 0.1)',
            border: '1px solid rgba(255, 140, 0, 0.3)',
            marginTop: 24
          }}
          title={
            <span style={{ color: '#FF8C00' }}>📈 {t('paymentSuccess.makeTheMost')}</span>
          }
        >
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Card
                size="small"
                style={{ backgroundColor: '#2a2a2a', border: 'none' }}
              >
                <div style={{ textAlign: 'center' }}>
                  <VideoCameraOutlined style={{ fontSize: 32, color: '#FF8C00', marginBottom: 8 }} />
                  <Title level={5} style={{ color: '#ffffff' }}>{t('paymentSuccess.createVideos')}</Title>
                  <Text style={{ color: '#cccccc' }}>
                    {t('paymentSuccess.createVideosDesc')}
                  </Text>
                </div>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card
                size="small"
                style={{ backgroundColor: '#2a2a2a', border: 'none' }}
              >
                <div style={{ textAlign: 'center' }}>
                  <CrownOutlined style={{ fontSize: 32, color: '#FF8C00', marginBottom: 8 }} />
                  <Title level={5} style={{ color: '#ffffff' }}>{t('paymentSuccess.manageSubscription')}</Title>
                  <Text style={{ color: '#cccccc' }}>
                    {t('paymentSuccess.manageSubscriptionDesc')}
                  </Text>
                </div>
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card
                size="small"
                style={{ backgroundColor: '#2a2a2a', border: 'none' }}
              >
                <div style={{ textAlign: 'center' }}>
                  <HomeOutlined style={{ fontSize: 32, color: '#FF8C00', marginBottom: 8 }} />
                  <Title level={5} style={{ color: '#ffffff' }}>{t('paymentSuccess.exploreMore')}</Title>
                  <Text style={{ color: '#cccccc' }}>
                    {t('paymentSuccess.exploreMoreDesc')}
                  </Text>
                </div>
              </Card>
            </Col>
          </Row>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <Text style={{ color: '#999' }}>
            Have any questions? Please visit our
            <a href="/help" style={{ color: '#FF8C00' }}> Help Center </a>
            or
            <a href="mailto:support@orangeai.me" style={{ color: '#FF8C00' }}> Contact Support</a>
          </Text>
        </div>
      </div>
    </PageLayout>
  );
};

export default PaymentSuccessPage; 