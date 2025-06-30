import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Progress,
  Button,
  Typography,
  Space,
  Statistic,
  Tag,
  Divider,
  Modal,
  message,
  Alert,
  Spin
} from 'antd';
import {
  CrownOutlined,
  CalendarOutlined,
  TrophyOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import subscriptionService from '../../services/subscriptionService';
import {
  SubscriptionStats,
  SubscriptionTier,
  SubscriptionStatus
} from '../../types/subscription';
import PageLayout from '../../components/layout/PageLayout';
import './SubscriptionManagePage.css';

const { Title, Text, Paragraph } = Typography;

const SubscriptionManagePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SubscriptionStats | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  useEffect(() => {
    loadSubscriptionStats();
  }, []);

  const loadSubscriptionStats = async () => {
    try {
      setLoading(true);
      const statsData = await subscriptionService.getSubscriptionStats();
      setStats(statsData);
    } catch (error) {
      message.error(t('subscription.loadError'));
      console.error('Failed to load subscription stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = () => {
    navigate('/pricing');
  };

  const handleCancelSubscription = async () => {
    try {
      setCancelling(true);
      await subscriptionService.cancelSubscription(
        t('subscription.userCancelReason')
      );
      message.success(t('subscription.cancelSuccess'));
      setShowCancelModal(false);
      await loadSubscriptionStats();
    } catch (error: any) {
      message.error(
        error.response?.data?.detail || t('subscription.cancelError')
      );
    } finally {
      setCancelling(false);
    }
  };

  const getTierDisplayName = (tier: SubscriptionTier) => {
    const names = {
      [SubscriptionTier.FREE]: { en: 'Free', zh: '免费版' },
      [SubscriptionTier.STANDARD]: { en: 'Standard', zh: '标准版' },
      [SubscriptionTier.PRO]: { en: 'Pro', zh: '专业版' },
      [SubscriptionTier.ULTIMATE]: { en: 'Ultimate', zh: '旗舰版' }
    };
    
    return i18n.language === 'zh' 
      ? names[tier].zh 
      : names[tier].en;
  };

  const getTierColor = (tier: SubscriptionTier) => {
    const colors = {
      [SubscriptionTier.FREE]: '#8c8c8c',
      [SubscriptionTier.STANDARD]: '#1890ff',
      [SubscriptionTier.PRO]: '#f56a00',
      [SubscriptionTier.ULTIMATE]: '#722ed1'
    };
    return colors[tier];
  };

  const getStatusColor = (status: SubscriptionStatus) => {
    const colors = {
      [SubscriptionStatus.ACTIVE]: 'success',
      [SubscriptionStatus.CANCELLED]: 'warning',
      [SubscriptionStatus.EXPIRED]: 'error',
      [SubscriptionStatus.SUSPENDED]: 'error',
      [SubscriptionStatus.PENDING]: 'processing'
    };
    return colors[status] as any;
  };

  const getStatusText = (status: SubscriptionStatus) => {
    const texts = {
      [SubscriptionStatus.ACTIVE]: { en: 'Active', zh: '激活中' },
      [SubscriptionStatus.CANCELLED]: { en: 'Cancelled', zh: '已取消' },
      [SubscriptionStatus.EXPIRED]: { en: 'Expired', zh: '已过期' },
      [SubscriptionStatus.SUSPENDED]: { en: 'Suspended', zh: '已暂停' },
      [SubscriptionStatus.PENDING]: { en: 'Pending', zh: '待激活' }
    };
    return i18n.language === 'zh' 
      ? texts[status].zh 
      : texts[status].en;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString(
      i18n.language === 'zh' ? 'zh-CN' : 'en-US'
    );
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="subscription-loading">
          <Spin size="large" />
        </div>
      </PageLayout>
    );
  }

  if (!stats) {
    return (
      <PageLayout>
        <div style={{ padding: '24px' }}>
          <Alert
            message={t('subscription.noDataTitle')}
            description={t('subscription.noDataDesc')}
            type="warning"
            showIcon
            action={
              <Button size="small" onClick={loadSubscriptionStats}>
                {t('common.retry')}
              </Button>
            }
          />
        </div>
      </PageLayout>
    );
  }

  const isFreeTier = stats.current_tier === SubscriptionTier.FREE;
  const canUpgrade = isFreeTier || stats.current_tier !== SubscriptionTier.ULTIMATE;
  const canCancel = !isFreeTier && stats.current_status === SubscriptionStatus.ACTIVE;

  return (
    <PageLayout>
      <div className="subscription-manage-page">
        <Title level={2}>
          <CrownOutlined /> {t('subscription.title')}
        </Title>

        <Row gutter={[24, 24]}>
          {/* 当前套餐信息 */}
          <Col xs={24} lg={16}>
            <Card
              className="current-plan-card"
              style={{ borderColor: getTierColor(stats.current_tier) }}
            >
              <Row align="middle" justify="space-between">
                <Col>
                  <Space direction="vertical" size="small">
                    <Space>
                      <Title level={3} style={{ margin: 0, color: getTierColor(stats.current_tier) }}>
                        {getTierDisplayName(stats.current_tier)}
                      </Title>
                      <Tag color={getStatusColor(stats.current_status)}>
                        {getStatusText(stats.current_status)}
                      </Tag>
                    </Space>
                    
                    {isFreeTier ? (
                      <Text type="secondary">
                        {t('subscription.lifetimeLimit')}: {stats.total_credits} {t('subscription.times')}
                      </Text>
                    ) : (
                      <Text type="secondary">
                        {t('subscription.monthlyCredits')}: {stats.total_credits} {t('subscription.credits')}
                      </Text>
                    )}

                    {stats.next_reset_date && (
                      <Space>
                        <CalendarOutlined />
                        <Text type="secondary">
                          {t('subscription.nextReset')}: {formatDate(stats.next_reset_date)}
                        </Text>
                      </Space>
                    )}
                  </Space>
                </Col>
                
                <Col>
                  <Space>
                    {canUpgrade && (
                      <Button 
                        type="primary" 
                        size="large"
                        onClick={handleUpgrade}
                      >
                        {isFreeTier ? t('subscription.upgrade') : t('subscription.changePlan')}
                      </Button>
                    )}
                    
                    {canCancel && (
                      <Button 
                        danger 
                        onClick={() => setShowCancelModal(true)}
                      >
                        {t('subscription.cancel')}
                      </Button>
                    )}
                  </Space>
                </Col>
              </Row>
            </Card>
          </Col>

          {/* 使用状态 */}
          <Col xs={24} lg={8}>
            <Card className="usage-card">
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <Title level={4}>
                  <TrophyOutlined /> {t('subscription.usageStats')}
                </Title>
                
                <div>
                  <Text strong>{t('subscription.used')}</Text>
                  <Progress
                    percent={stats.usage_percentage}
                    strokeColor={{
                      '0%': '#87d068',
                      '50%': '#f56a00',
                      '100%': '#ff4d4f',
                    }}
                    showInfo={false}
                    style={{ marginBottom: 8 }}
                  />
                  <Row justify="space-between">
                    <Text>{stats.used_credits} {t('subscription.used')}</Text>
                    <Text>{stats.remaining_credits} {t('subscription.remaining')}</Text>
                  </Row>
                </div>

                {isFreeTier && (
                  <Statistic
                    title={t('subscription.lifetimeGenerated')}
                    value={stats.lifetime_video_count}
                    suffix={`/ ${stats.total_credits}`}
                    valueStyle={{ color: getTierColor(stats.current_tier) }}
                  />
                )}

                {stats.days_until_reset !== null && (
                  <Statistic
                    title={t('subscription.daysUntilReset')}
                    value={stats.days_until_reset}
                    suffix={t('subscription.days')}
                    valueStyle={{ color: '#1890ff' }}
                  />
                )}
              </Space>
            </Card>
          </Col>
        </Row>

        {/* 生成能力状态 */}
        <Row style={{ marginTop: 24 }}>
          <Col span={24}>
            <Card>
              <Alert
                message={
                  stats.can_generate_video 
                    ? t('subscription.canGenerate')
                    : t('subscription.cannotGenerate')
                }
                description={
                  stats.can_generate_video 
                    ? t('subscription.canGenerateDesc')
                    : isFreeTier 
                      ? t('subscription.freeUserLimit')
                      : t('subscription.noCreditsLeft')
                }
                type={stats.can_generate_video ? 'success' : 'warning'}
                icon={stats.can_generate_video ? <CheckCircleOutlined /> : <WarningOutlined />}
                showIcon
                action={
                  !stats.can_generate_video && (
                    <Button type="primary" onClick={handleUpgrade}>
                      {isFreeTier ? t('subscription.upgrade') : t('subscription.changePlan')}
                    </Button>
                  )
                }
              />
            </Card>
          </Col>
        </Row>

        {/* 套餐对比 */}
        {isFreeTier && (
          <Row style={{ marginTop: 24 }}>
            <Col span={24}>
              <Card>
                <Title level={4}>{t('subscription.upgradebenefits')}</Title>
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={8}>
                    <Space direction="vertical" size="small">
                      <Text strong>{t('subscription.standard')}</Text>
                      <Text>50 {t('subscription.creditsPerMonth')}</Text>
                      <Text>$9.99/{t('pricing.month')}</Text>
                    </Space>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Space direction="vertical" size="small">
                      <Text strong style={{ color: '#f56a00' }}>
                        {t('subscription.pro')} 
                        <Tag color="orange" style={{ marginLeft: 8 }}>
                          {t('pricing.mostPopular')}
                        </Tag>
                      </Text>
                      <Text>150 {t('subscription.creditsPerMonth')}</Text>
                      <Text>$19.99/{t('pricing.month')}</Text>
                    </Space>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Space direction="vertical" size="small">
                      <Text strong>{t('subscription.ultimate')}</Text>
                      <Text>400 {t('subscription.creditsPerMonth')}</Text>
                      <Text>$39.99/{t('pricing.month')}</Text>
                    </Space>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>
        )}

        {/* 取消订阅确认弹窗 */}
        <Modal
          title={
            <Space>
              <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
              {t('subscription.confirmCancel')}
            </Space>
          }
          open={showCancelModal}
          onCancel={() => setShowCancelModal(false)}
          footer={[
            <Button key="back" onClick={() => setShowCancelModal(false)}>
              {t('common.cancel')}
            </Button>,
            <Button 
              key="confirm" 
              type="primary" 
              danger 
              loading={cancelling}
              onClick={handleCancelSubscription}
            >
              {t('subscription.confirmCancelButton')}
            </Button>,
          ]}
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Paragraph>
              {t('subscription.cancelWarning')}
            </Paragraph>
            
            <Alert
              message={t('subscription.cancelNote')}
              type="info"
              showIcon
            />
            
            <Paragraph type="secondary">
              {t('subscription.cancelConfirmText')}
            </Paragraph>
          </Space>
        </Modal>
      </div>
    </PageLayout>
  );
};

export default SubscriptionManagePage;
