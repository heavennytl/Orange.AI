import React from 'react';
import { Result, Button, Card, Typography, Space, Row, Col } from 'antd';
import { useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();

  const handleRetryPayment = () => {
    navigate('/#pricing-section');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  const handleContactSupport = () => {
    // 可以跳转到客服页面或打开邮件
    window.location.href = 'mailto:support@orange.ai?subject=支付问题咨询';
  };

  return (
    <PageLayout>
      <div style={{ maxWidth: 800, margin: '40px auto', padding: '0 24px' }}>
        <Result
          status="info"
          title="支付已取消"
          subTitle="您已取消了本次支付，可以稍后重试或选择其他方式。"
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
              重新选择套餐
            </Button>,
            <Button 
              key="home" 
              size="large"
              icon={<HomeOutlined />}
              onClick={handleGoHome}
            >
              返回首页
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
                  <span style={{ color: '#ffffff' }}>遇到问题了吗？</span>
                </Space>
              }
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    支付安全保障
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    我们使用PayPal安全支付系统，您的支付信息受到银行级别的加密保护。
                  </Text>
                </div>
                
                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    多种支付方式
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    支持信用卡、借记卡、PayPal余额等多种支付方式，选择最适合您的方式。
                  </Text>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    随时取消订阅
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    订阅后可以随时在个人中心取消，取消后继续享受至当前计费周期结束。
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
                  <span style={{ color: '#ffffff' }}>需要帮助？</span>
                </Space>
              }
            >
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    24/7 客服支持
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    我们的客服团队随时为您提供帮助，解决支付和订阅相关的任何问题。
                  </Text>
                  <br />
                  <Button 
                    type="link" 
                    style={{ color: '#1890ff', padding: 0 }}
                    onClick={handleContactSupport}
                  >
                    联系客服 →
                  </Button>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    常见问题
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    查看我们的帮助中心，了解订阅、支付和功能使用的常见问题。
                  </Text>
                  <br />
                  <Button 
                    type="link" 
                    style={{ color: '#1890ff', padding: 0 }}
                    onClick={() => window.open('/help', '_blank')}
                  >
                    访问帮助中心 →
                  </Button>
                </div>

                <div>
                  <Title level={5} style={{ color: '#ffffff', marginBottom: 8 }}>
                    技术支持
                  </Title>
                  <Text style={{ color: '#cccccc' }}>
                    遇到技术问题？我们的技术团队将为您提供专业的解决方案。
                  </Text>
                  <br />
                  <Button 
                    type="link" 
                    style={{ color: '#1890ff', padding: 0 }}
                    onClick={() => window.location.href = 'mailto:tech@orange.ai'}
                  >
                    技术支持 →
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
            <span style={{ color: '#1890ff' }}>💡 小提示</span>
          }
        >
          <Paragraph style={{ color: '#cccccc', marginBottom: 16 }}>
            如果您还在犹豫，可以先使用我们的免费套餐体验Orange.ai的强大功能。
            免费用户可以获得60个生命周期积分，足够创作多个视频来体验我们的服务。
          </Paragraph>
          
          <Space>
            <Button 
              type="default"
              icon={<HomeOutlined />}
              onClick={() => navigate('/auth/register')}
            >
              免费注册体验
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
              重新选择付费套餐
            </Button>
          </Space>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <Text style={{ color: '#999' }}>
            感谢您对Orange.ai的关注！我们致力于为您提供最佳的AI视频生成体验。
          </Text>
        </div>
      </div>
    </PageLayout>
  );
};

export default PaymentCancelPage; 