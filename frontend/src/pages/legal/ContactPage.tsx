import React from 'react';
import { Typography, Card, Row, Col, Space, Button } from 'antd';
import { MailOutlined, CustomerServiceOutlined, GlobalOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import PageLayout from '../../components/layout/PageLayout';
import './LegalPage.css';

const { Title, Paragraph, Text } = Typography;

const ContactPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';

  const renderChineseContent = () => (
    <div className="legal-content">
      <Title level={1} style={{ color: '#FF8C00', textAlign: 'center', marginBottom: 32 }}>
        联系我们
      </Title>
      
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Text style={{ color: '#999', fontSize: 16 }}>
          我们随时为您提供帮助和支持
        </Text>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: 40 }}>
        <Col xs={24} md={8}>
          <Card
            style={{
              backgroundColor: '#2a2a2a',
              border: '1px solid #444',
              borderRadius: 12,
              textAlign: 'center',
              height: '100%'
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <MailOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
            <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
              邮件支持
            </Title>
            <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
              发送邮件给我们，我们将在24小时内回复您的问题
            </Paragraph>
            <Space direction="vertical" size="small">
              <Text style={{ color: '#FFA500' }}>
                <strong>技术支持:</strong> support@orangeai.me
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>商务合作:</strong> business@orangeai.me
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>隐私问题:</strong> privacy@orangeai.me
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card
            style={{
              backgroundColor: '#2a2a2a',
              border: '1px solid #444',
              borderRadius: 12,
              textAlign: 'center',
              height: '100%'
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <CustomerServiceOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
            <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
              在线客服
            </Title>
            <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
              通过网站客服系统获得实时帮助和支持
            </Paragraph>
            <Button
              type="primary"
              size="large"
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00',
                fontWeight: 'bold'
              }}
              onClick={() => {
                // 这里可以集成客服系统
                window.open('mailto:support@orangeai.me', '_blank');
              }}
            >
              开始对话
            </Button>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card
            style={{
              backgroundColor: '#2a2a2a',
              border: '1px solid #444',
              borderRadius: 12,
              textAlign: 'center',
              height: '100%'
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <GlobalOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
            <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
              社交媒体
            </Title>
            <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
              关注我们的社交媒体获取最新动态和产品更新
            </Paragraph>
            <Space direction="vertical" size="small">
              <Text style={{ color: '#FFA500' }}>
                <strong>官方网站:</strong> orangeai.me
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>Twitter:</strong> @OrangeAI_Official
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>GitHub:</strong> github.com/orangeai
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      <div className="legal-section">
        <Title level={2}>常见问题</Title>
        
        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: 如何重置我的密码？
          </Title>
          <Paragraph>
            A: 在登录页面点击"忘记密码"，输入您的邮箱地址，我们会发送重置链接到您的邮箱。
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: 视频生成失败了，积分会退还吗？
          </Title>
          <Paragraph>
            A: 是的，如果视频生成失败，消耗的积分会自动全额退还到您的账户。
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: 如何取消订阅？
          </Title>
          <Paragraph>
            A: 您可以在个人中心的订阅管理页面取消订阅，取消后将在下个计费周期生效。
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: 支持哪些支付方式？
          </Title>
          <Paragraph>
            A: 目前我们支持PayPal支付，包括信用卡、借记卡和PayPal余额支付。
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: 生成的视频有版权限制吗？
          </Title>
          <Paragraph>
            A: 您拥有生成视频的完整版权，可以自由使用于商业或个人用途。
          </Paragraph>
        </div>
      </div>

      <div className="legal-section">
        <Title level={2}>服务时间</Title>
        <ul>
          <li><strong>邮件支持</strong>: 24小时内回复（工作日优先）</li>
          <li><strong>在线客服</strong>: 周一至周五 9:00-18:00 (UTC+8)</li>
          <li><strong>紧急技术问题</strong>: 24/7 监控和响应</li>
        </ul>
      </div>

      <div style={{ 
        marginTop: 40, 
        padding: 20, 
        background: '#2a2a2a', 
        borderRadius: 8, 
        border: '1px solid #444',
        textAlign: 'center'
      }}>
        <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
          需要更多帮助？
        </Title>
        <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
          我们的团队随时准备为您提供支持。无论您遇到什么问题，都可以随时联系我们。
        </Paragraph>
        <Button
          type="primary"
          size="large"
          style={{
            backgroundColor: '#FF8C00',
            borderColor: '#FF8C00',
            fontWeight: 'bold'
          }}
          onClick={() => window.open('mailto:support@orangeai.me', '_blank')}
        >
          立即联系我们
        </Button>
      </div>
    </div>
  );

  const renderEnglishContent = () => (
    <div className="legal-content">
      <Title level={1} style={{ color: '#FF8C00', textAlign: 'center', marginBottom: 32 }}>
        Contact Us
      </Title>
      
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <Text style={{ color: '#999', fontSize: 16 }}>
          We're here to help and support you anytime
        </Text>
      </div>

      <Row gutter={[24, 24]} style={{ marginBottom: 40 }}>
        <Col xs={24} md={8}>
          <Card
            style={{
              backgroundColor: '#2a2a2a',
              border: '1px solid #444',
              borderRadius: 12,
              textAlign: 'center',
              height: '100%'
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <MailOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
            <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
              Email Support
            </Title>
            <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
              Send us an email and we'll respond to your questions within 24 hours
            </Paragraph>
            <Space direction="vertical" size="small">
              <Text style={{ color: '#FFA500' }}>
                <strong>Technical Support:</strong> support@orangeai.me
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>Business Inquiries:</strong> business@orangeai.me
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>Privacy Issues:</strong> privacy@orangeai.me
              </Text>
            </Space>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card
            style={{
              backgroundColor: '#2a2a2a',
              border: '1px solid #444',
              borderRadius: 12,
              textAlign: 'center',
              height: '100%'
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <CustomerServiceOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
            <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
              Live Chat
            </Title>
            <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
              Get real-time help and support through our website customer service system
            </Paragraph>
            <Button
              type="primary"
              size="large"
              style={{
                backgroundColor: '#FF8C00',
                borderColor: '#FF8C00',
                fontWeight: 'bold'
              }}
              onClick={() => {
                // Here you can integrate customer service system
                window.open('mailto:support@orangeai.me', '_blank');
              }}
            >
              Start Chat
            </Button>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card
            style={{
              backgroundColor: '#2a2a2a',
              border: '1px solid #444',
              borderRadius: 12,
              textAlign: 'center',
              height: '100%'
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <GlobalOutlined style={{ fontSize: 48, color: '#FF8C00', marginBottom: 16 }} />
            <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
              Social Media
            </Title>
            <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
              Follow our social media for the latest updates and product news
            </Paragraph>
            <Space direction="vertical" size="small">
              <Text style={{ color: '#FFA500' }}>
                <strong>Official Website:</strong> orangeai.me
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>Twitter:</strong> @OrangeAI_Official
              </Text>
              <Text style={{ color: '#FFA500' }}>
                <strong>GitHub:</strong> github.com/orangeai
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      <div className="legal-section">
        <Title level={2}>Frequently Asked Questions</Title>
        
        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: How do I reset my password?
          </Title>
          <Paragraph>
            A: Click "Forgot Password" on the login page, enter your email address, and we'll send a reset link to your email.
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: Will credits be refunded if video generation fails?
          </Title>
          <Paragraph>
            A: Yes, if video generation fails, the consumed credits will be automatically fully refunded to your account.
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: How do I cancel my subscription?
          </Title>
          <Paragraph>
            A: You can cancel your subscription in the subscription management page in your profile. Cancellation will take effect in the next billing cycle.
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: What payment methods are supported?
          </Title>
          <Paragraph>
            A: We currently support PayPal payments, including credit cards, debit cards, and PayPal balance payments.
          </Paragraph>
        </div>

        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ color: '#FFA500' }}>
            Q: Are there copyright restrictions on generated videos?
          </Title>
          <Paragraph>
            A: You own the complete copyright of generated videos and can freely use them for commercial or personal purposes.
          </Paragraph>
        </div>
      </div>

      <div className="legal-section">
        <Title level={2}>Service Hours</Title>
        <ul>
          <li><strong>Email Support</strong>: Response within 24 hours (weekdays priority)</li>
          <li><strong>Live Chat</strong>: Monday to Friday 9:00-18:00 (UTC+8)</li>
          <li><strong>Emergency Technical Issues</strong>: 24/7 monitoring and response</li>
        </ul>
      </div>

      <div style={{ 
        marginTop: 40, 
        padding: 20, 
        background: '#2a2a2a', 
        borderRadius: 8, 
        border: '1px solid #444',
        textAlign: 'center'
      }}>
        <Title level={3} style={{ color: '#FF8C00', marginBottom: 16 }}>
          Need More Help?
        </Title>
        <Paragraph style={{ color: '#e0e0e0', marginBottom: 20 }}>
          Our team is always ready to provide support. No matter what issues you encounter, feel free to contact us anytime.
        </Paragraph>
        <Button
          type="primary"
          size="large"
          style={{
            backgroundColor: '#FF8C00',
            borderColor: '#FF8C00',
            fontWeight: 'bold'
          }}
          onClick={() => window.open('mailto:support@orangeai.me', '_blank')}
        >
          Contact Us Now
        </Button>
      </div>
    </div>
  );

  return (
    <PageLayout showFooter={true}>
      <div className="legal-page">
        <Card
          style={{
            maxWidth: 1000,
            margin: '40px auto',
            backgroundColor: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 12,
          }}
          styles={{ body: { padding: '40px' } }}
        >
          {isZh ? renderChineseContent() : renderEnglishContent()}
        </Card>
      </div>
    </PageLayout>
  );
};

export default ContactPage;
