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
  Spin,
  Empty
} from 'antd';
import {
  CrownOutlined,
  CalendarOutlined,
  TrophyOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ThunderboltOutlined,
  StarOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  UpOutlined,
  SettingOutlined,
  CreditCardOutlined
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
import api from '../../services/api';

const { Title, Text, Paragraph } = Typography;

interface SubscriptionData {
  plan_name: string;
  status: string;
  expires_at: string;
  next_billing_date: string;
  remaining_credits: number;
  total_credits: number;
  used_credits: number;
  monthly_usage: number;
  created_at: string;
  paypal_subscription_id?: string;
}

interface UsageHistory {
  date: string;
  credits_used: number;
  videos_generated: number;
}

const SubscriptionManagePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionData | null>(null);
  const [usageHistory, setUsageHistory] = useState<UsageHistory[]>([]);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  const fetchSubscriptionData = async () => {
    try {
      const response = await api.get('/subscriptions/stats');
      setSubscriptionData(response.data);
      
      // 模拟获取使用历史
      const historyResponse = await api.get('/subscriptions/usage-history');
      setUsageHistory(historyResponse.data || []);
    } catch (error) {
      console.error('获取订阅信息失败:', error);
      // 使用模拟数据
      setSubscriptionData({
        plan_name: 'Pro',
        status: 'Active',
        expires_at: '2024-12-31',
        next_billing_date: '2024-02-01',
        remaining_credits: 3500,
        total_credits: 4500,
        used_credits: 1000,
        monthly_usage: 1000,
        created_at: '2024-01-01',
        paypal_subscription_id: 'I-BW452GLLEP1G'
      });
      setUsageHistory([
        { date: '2024-01-01', credits_used: 300, videos_generated: 10 },
        { date: '2024-01-02', credits_used: 450, videos_generated: 15 },
        { date: '2024-01-03', credits_used: 250, videos_generated: 8 },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getPlanTheme = (planName: string) => {
    const themes: Record<string, { color: string; bgColor: string; name: string }> = {
      'Free': { color: '#8c8c8c', bgColor: 'rgba(140, 140, 140, 0.1)', name: '免费版' },
      'Standard': { color: '#1890ff', bgColor: 'rgba(24, 144, 255, 0.1)', name: '标准版' },
      'Pro': { color: '#FF8C00', bgColor: 'rgba(255, 140, 0, 0.1)', name: '专业版' },
      'Ultimate': { color: '#722ed1', bgColor: 'rgba(114, 46, 209, 0.1)', name: '旗舰版' }
    };
    return themes[planName] || themes['Free'];
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; text: string; icon: any }> = {
      'Active': { color: 'success', text: '活跃', icon: <CheckCircleOutlined /> },
      'Cancelled': { color: 'warning', text: '已取消', icon: <ExclamationCircleOutlined /> },
      'Expired': { color: 'error', text: '已过期', icon: <ClockCircleOutlined /> },
      'Suspended': { color: 'default', text: '暂停', icon: <ExclamationCircleOutlined /> },
      'Trial': { color: 'processing', text: '试用期', icon: <StarOutlined /> }
    };
    return configs[status] || configs['Active'];
  };

  const getUsageProgress = () => {
    if (!subscriptionData) return { percent: 0, status: 'normal' as const };
    
    const { remaining_credits, total_credits, plan_name } = subscriptionData;
    
    if (plan_name === 'Free') {
      const usedCount = total_credits - remaining_credits;
      const percent = (usedCount / total_credits) * 100;
      return { percent, status: 'normal' as const };
    } else {
      const percent = ((total_credits - remaining_credits) / total_credits) * 100;
      return { 
        percent, 
        status: percent > 80 ? 'exception' as const : 'normal' as const 
      };
    }
  };

  const handleCancelSubscription = async () => {
    try {
      await api.post('/subscriptions/cancel');
      setSubscriptionData(prev => prev ? { ...prev, status: 'Cancelled' } : null);
      setCancelModalVisible(false);
      Modal.success({
        title: '订阅已取消',
        content: '您的订阅已成功取消，将在当前计费周期结束后生效。',
      });
    } catch (error) {
      Modal.error({
        title: '取消失败',
        content: '取消订阅时发生错误，请稍后重试或联系客服。',
      });
    }
  };

  if (loading) {
    return (
      <PageLayout>
        <div className="subscription-manage-page">
          <div className="subscription-loading">
            <Spin size="large" />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (!subscriptionData) {
    return (
      <PageLayout>
        <div className="subscription-manage-page">
          <div className="empty-subscription">
            <Empty
              image={<CrownOutlined style={{ fontSize: 64, color: '#404040' }} />}
              description={
                <div>
                  <Title level={4} style={{ color: '#8c8c8c' }}>
                    无法获取订阅信息
                  </Title>
                  <Text style={{ color: '#666666' }}>
                    请刷新页面重试或联系客服
                  </Text>
                </div>
              }
            >
              <Button 
                type="primary" 
                onClick={() => window.location.reload()}
                style={{ backgroundColor: '#FF8C00', borderColor: '#FF8C00' }}
              >
                刷新页面
              </Button>
            </Empty>
          </div>
        </div>
      </PageLayout>
    );
  }

  const planTheme = getPlanTheme(subscriptionData.plan_name);
  const statusConfig = getStatusConfig(subscriptionData.status);
  const usageProgress = getUsageProgress();

  return (
    <PageLayout>
      <div className="subscription-manage-page">
        <div className="subscription-container">
          <div className="page-header">
            <div className="header-content">
              <CrownOutlined className="header-icon" />
              <div>
                <Title level={2} className="page-title">
                  订阅管理
                </Title>
                <Text className="page-subtitle">
                  管理您的Orange.ai订阅套餐和使用情况
                </Text>
              </div>
            </div>
          </div>

          <Card className="current-plan-card">
            <Row gutter={[32, 24]} align="middle">
              <Col xs={24} lg={16}>
                <div className="plan-info">
                  <div className="plan-header">
                    <div className="plan-badge" style={{ backgroundColor: planTheme.bgColor, borderColor: planTheme.color }}>
                      <CrownOutlined style={{ color: planTheme.color }} />
                      <span style={{ color: planTheme.color }}>{planTheme.name}</span>
                    </div>
                    <Tag 
                      color={statusConfig.color} 
                      icon={statusConfig.icon}
                      className="status-tag"
                    >
                      {statusConfig.text}
                    </Tag>
                  </div>
                  
                  <Title level={3} className="plan-title">
                    {subscriptionData.plan_name} 套餐
                  </Title>
                  
                  <div className="plan-details">
                    <Row gutter={[24, 12]}>
                      <Col xs={24} sm={12}>
                        <div className="detail-item">
                          <CalendarOutlined className="detail-icon" />
                          <div>
                            <Text className="detail-label">订阅时间</Text>
                            <Text className="detail-value">{subscriptionData.created_at}</Text>
                          </div>
                        </div>
                      </Col>
                      <Col xs={24} sm={12}>
                        <div className="detail-item">
                          <ClockCircleOutlined className="detail-icon" />
                          <div>
                            <Text className="detail-label">下次计费</Text>
                            <Text className="detail-value">
                              {subscriptionData.next_billing_date || '无'}
                            </Text>
                          </div>
                        </div>
                      </Col>
                    </Row>
                  </div>
                </div>
              </Col>
              
              <Col xs={24} lg={8}>
                <div className="usage-overview">
                  <div className="usage-header">
                    <ThunderboltOutlined className="usage-icon" />
                    <Text className="usage-title">
                      {subscriptionData.plan_name === 'Free' ? '使用次数' : '积分使用情况'}
                    </Text>
                  </div>
                  
                  <div className="usage-stats">
                    <div className="credits-display">
                      <span className="credits-value" style={{ color: planTheme.color }}>
                        {subscriptionData.remaining_credits}
                      </span>
                      <span className="credits-total">
                        / {subscriptionData.total_credits}
                      </span>
                    </div>
                    <Text className="credits-label">
                      {subscriptionData.plan_name === 'Free' ? '剩余次数' : '剩余积分'}
                    </Text>
                  </div>
                  
                  <Progress
                    percent={usageProgress.percent}
                    status={usageProgress.status}
                    strokeColor={planTheme.color}
                    trailColor="rgba(255, 255, 255, 0.1)"
                    showInfo={false}
                    className="usage-progress"
                  />
                  
                  <div className="usage-summary">
                    <Text className="summary-text">
                      本月已使用 {subscriptionData.used_credits} 
                      {subscriptionData.plan_name === 'Free' ? ' 次' : ' 积分'}
                    </Text>
                  </div>
                </div>
              </Col>
            </Row>
            
            <div className="plan-actions">
              <Space size="middle">
                <Button 
                  type="primary" 
                  icon={<UpOutlined />}
                  onClick={() => navigate('/pricing')}
                  className="upgrade-btn"
                >
                  升级套餐
                </Button>
                <Button 
                  icon={<CreditCardOutlined />}
                  onClick={() => navigate('/billing')}
                  className="billing-btn"
                >
                  查看账单
                </Button>
                <Button 
                  icon={<SettingOutlined />}
                  onClick={() => setCancelModalVisible(true)}
                  className="manage-btn"
                  danger={subscriptionData.status === 'Active'}
                >
                  {subscriptionData.status === 'Active' ? '取消订阅' : '管理订阅'}
                </Button>
              </Space>
            </div>
          </Card>

          <Row gutter={[24, 24]} className="stats-section">
            <Col xs={24} sm={8}>
              <Card className="usage-card">
                <Statistic
                  title="本月生成视频"
                  value={Math.floor(subscriptionData.used_credits / 30)}
                  prefix={<TrophyOutlined />}
                  valueStyle={{ color: '#FF8C00' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card className="usage-card">
                <Statistic
                  title="累计使用积分"
                  value={subscriptionData.monthly_usage}
                  prefix={<ThunderboltOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card className="usage-card">
                <Statistic
                  title="订阅天数"
                  value={Math.floor((Date.now() - new Date(subscriptionData.created_at).getTime()) / (1000 * 60 * 60 * 24))}
                  prefix={<CalendarOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
          </Row>

          {subscriptionData.status === 'Cancelled' && (
            <Alert
              type="warning"
              showIcon
              icon={<ExclamationCircleOutlined />}
              message="订阅已取消"
              description={`您的订阅将在 ${subscriptionData.expires_at} 到期，之后将转为免费版本。`}
              action={
                <Button size="small" type="primary" onClick={() => navigate('/pricing')}>
                  重新订阅
                </Button>
              }
              className="status-alert"
            />
          )}

          {subscriptionData.status === 'Expired' && (
            <Alert
              type="error"
              showIcon
              icon={<ClockCircleOutlined />}
              message="订阅已过期"
              description="您的订阅已过期，请续费以继续使用高级功能。"
              action={
                <Button size="small" type="primary" onClick={() => navigate('/pricing')}>
                  立即续费
                </Button>
              }
              className="status-alert"
            />
          )}

          {subscriptionData.plan_name !== 'Ultimate' && usageProgress.percent > 70 && (
            <Card className="upgrade-suggestion">
              <Row gutter={[16, 16]} align="middle">
                <Col xs={24} md={16}>
                  <div className="upgrade-content">
                    <Title level={4} className="upgrade-title">
                      💡 升级建议
                    </Title>
                    <Paragraph className="upgrade-description">
                      您的积分使用率较高，升级到更高级别的套餐可以获得更多积分和优先处理权限。
                    </Paragraph>
                  </div>
                </Col>
                <Col xs={24} md={8}>
                  <Button 
                    type="primary" 
                    block
                    icon={<UpOutlined />}
                    onClick={() => navigate('/pricing')}
                    className="upgrade-cta-btn"
                  >
                    查看升级选项
                  </Button>
                </Col>
              </Row>
            </Card>
          )}

          <Modal
            title="确认取消订阅"
            open={cancelModalVisible}
            onCancel={() => setCancelModalVisible(false)}
            onOk={handleCancelSubscription}
            okText="确认取消"
            cancelText="保留订阅"
            okType="danger"
            className="cancel-modal"
          >
            <div className="cancel-warning">
              <ExclamationCircleOutlined className="warning-icon" />
              <div>
                <Paragraph>
                  <strong>取消订阅后将会发生以下变化：</strong>
                </Paragraph>
                <ul>
                  <li>您将在当前计费周期结束后失去高级功能访问权限</li>
                  <li>积分余额将被清零，无法退还</li>
                  <li>下载的视频将包含水印</li>
                  <li>失去优先队列处理权限</li>
                </ul>
                <Paragraph style={{ marginTop: 16 }}>
                  您确定要取消订阅吗？
                </Paragraph>
              </div>
            </div>
          </Modal>
        </div>
      </div>
    </PageLayout>
  );
};

export default SubscriptionManagePage;
