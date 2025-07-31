import React from 'react';
import { Result, Button, Card, Typography, Space, Row, Col } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CloseCircleOutlined,
  HomeOutlined,
  CreditCardOutlined,
  QuestionCircleOutlined,
  MailOutlined
} from '@ant-design/icons';
import PageLayout from '../../components/layout/PageLayout';

const { Title, Text, Paragraph } = Typography;

const PaymentCancelPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleRetryPayment = () => {
    navigate('/#pricing-section');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  const handleContactSupport = () => {
    // 可以跳转到客服页面或打开邮件
    window.location.href = 'mailto:support@orange.ai?subject=Payment Issue Inquiry';
  };

  return (
    <PageLayout>
      <div style={{ maxWidth: 800, margin: '40px auto', padding: '0 24px' }}>
        <Result
          status="info"
          title={t('paymentCancel.title')}
          subTitle={t('paymentCancel.subtitle')}
          extra={[
            <Button
              key="retry"
              type="primary"
              size="large"
              icon={<CreditCardOutlined />}
              onClick={handleRetryPayment}
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00',
                marginRight: 16
              }}
            >
              {t('paymentCancel.retryPayment')}
            </Button>,
            <Button 
              key="home" 
              size="large"
              icon={<HomeOutlined />}
              onClick={handleGoHome}
            >
              {t('paymentCancel.goHome')}
            </Button>
          ]}
        />

        {/* 常见问题和帮助 */}
        <Row gutter={24} style={{ marginTop: 32 }}>
          <Col xs={24} md={12}>
            <Card
              style={{
                backgroundColor: '#1a1a1a',
                border: '1px solid #333'
              }}
              title={
                <Space>
                  <QuestionCircleOutlined style={{ color: '#FF8C00' }} />
                  <span style={{ color: '#ffffff' }}>{t('paymentCancel.helpTitle')}</span>
                </Space>
              }
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    Payment Security
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    We use PayPal secure payment system, your payment information is protected by bank-level encryption.
                  </Text>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    Multiple Payment Methods
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    Support credit cards, debit cards, PayPal balance and other payment methods, choose the one that suits you best.
                  </Text>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    Cancel Anytime
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    You can cancel your subscription anytime in your profile, and continue to enjoy until the end of current billing cycle.
                  </Text>
                </div>
              </Space>
            </Card>
          </Col>

          <Col xs={24} md={12}>
            <Card
              style={{
                backgroundColor: '#1a1a1a',
                border: '1px solid #333'
              }}
              title={
                <Space>
                  <MailOutlined style={{ color: '#1890ff' }} />
                  <span style={{ color: '#ffffff' }}>{t('paymentCancel.helpTitle')}</span>
                </Space>
              }
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    24/7 Customer Support
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    {t('paymentCancel.helpText')}
                  </Text>
                  <br />
                  <Button
                    type="link"
                    style={{ color: '#1890ff', padding: 0 }}
                    onClick={handleContactSupport}
                  >
                    {t('paymentCancel.emailSupport')} →
                  </Button>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    FAQ
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    Check our help center for common questions about subscriptions, payments and feature usage.
                  </Text>
                  <br />
                  <Button
                    type="link"
                    style={{ color: '#1890ff', padding: 0 }}
                    onClick={() => window.open('/help', '_blank')}
                  >
                    {t('paymentCancel.faqLink')} →
                  </Button>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    Technical Support
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    Encountering technical issues? Our technical team will provide professional solutions for you.
                  </Text>
                  <br />
                  <Button
                    type="link"
                    style={{ color: '#1890ff', padding: 0 }}
                    onClick={() => window.location.href = 'mailto:tech@orange.ai'}
                  >
                    Technical Support →
                  </Button>
                </div>
              </Space>
            </Card>
          </Col>
        </Row>

        {/* 免费体验提醒 */}
        <Card
          style={{
            backgroundColor: 'rgba(24, 144, 255, 0.1)',
            border: '1px solid rgba(24, 144, 255, 0.3)',
            marginTop: 24
          }}
          title={
            <span style={{ color: '#1890ff' }}>💡 Tip</span>
          }
        >
          <Paragraph style={{ color: '#cccccc', marginBottom: 16 }}>
            If you're still hesitating, you can first try our free plan to experience Orange.ai's powerful features.
            Free users get 60 lifetime credits, enough to create multiple videos to experience our service.
          </Paragraph>

          <Space>
            <Button
              type="default"
              icon={<HomeOutlined />}
              onClick={() => navigate('/auth/register')}
            >
              Free Registration
            </Button>
            <Button
              type="primary"
              icon={<CreditCardOutlined />}
              onClick={handleRetryPayment}
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00'
              }}
            >
              Choose Paid Plan
            </Button>
          </Space>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <Text style={{ color: '#999' }}>
            Thank you for your interest in Orange.ai! We are committed to providing you with the best AI video generation experience.
          </Text>
        </div>
      </div>
    </PageLayout>
  );
};

export default PaymentCancelPage; 