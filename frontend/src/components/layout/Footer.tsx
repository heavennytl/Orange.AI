import React, { useState } from 'react';
import { Layout, Row, Col, Typography, Space, Popover } from 'antd';
import {
  TwitterOutlined,
  InstagramOutlined,
  LinkedinOutlined,
  DiscordOutlined,
  MailOutlined
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

const { Footer: AntFooter } = Layout;
const { Title, Text, Link } = Typography;

const Footer: React.FC = () => {
  const { t } = useTranslation();
  const [contactVisible, setContactVisible] = useState(false);

  const socialLinks = [
    {
      name: 'X (Twitter)',
      icon: <TwitterOutlined style={{ fontSize: 20, color: '#1DA1F2' }} />,
      url: 'https://x.com/OrangeAI_Official',
      description: '关注我们的最新动态'
    },
    {
      name: 'Instagram',
      icon: <InstagramOutlined style={{ fontSize: 20, color: '#E4405F' }} />,
      url: 'https://instagram.com/orangeai_official',
      description: '查看精彩视频作品'
    },
    {
      name: 'LinkedIn',
      icon: <LinkedinOutlined style={{ fontSize: 20, color: '#0077B5' }} />,
      url: 'https://linkedin.com/company/orangeai',
      description: '商务合作与交流'
    },
    {
      name: 'Discord',
      icon: <DiscordOutlined style={{ fontSize: 20, color: '#5865F2' }} />,
      url: 'https://discord.gg/orangeai',
      description: '加入社区讨论'
    }
  ];

  const contactContent = (
    <div style={{ width: 280, padding: '8px 0' }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 12,
          padding: '8px 12px',
          backgroundColor: '#f5f5f5',
          borderRadius: 6,
          cursor: 'pointer'
        }}
        onClick={() => window.open('mailto:support@deepeyes.cc', '_blank')}
        >
          <MailOutlined style={{ fontSize: 18, color: '#FF8C00' }} />
          <div>
            <div style={{ fontWeight: 600, color: '#333' }}>邮件支持</div>
            <div style={{ fontSize: 12, color: '#666' }}>support@deepeyes.cc</div>
          </div>
        </div>
      </div>

      {/* 社交媒体链接暂时隐藏，保留代码以便未来配置 */}
      {false && (
        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, color: '#333' }}>
            社交媒体
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {socialLinks.map((social, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 8px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  transition: 'background-color 0.2s',
                  backgroundColor: '#fafafa'
                }}
                onClick={() => window.open(social.url, '_blank')}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f0f0f0';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#fafafa';
                }}
              >
                {social.icon}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: '#333' }}>
                    {social.name}
                  </div>
                  <div style={{ fontSize: 10, color: '#666' }}>
                    {social.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <AntFooter style={{ 
      backgroundColor: '#1a1a1a',
      borderTop: '1px solid #333',
      padding: '32px 24px'
    }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Row justify="space-between" align="middle" gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <div>
              <Title level={4} style={{ color: '#FF8C00', marginBottom: 8 }}>
                🍊 Orange.ai
              </Title>
              <Text style={{ color: '#cccccc' }}>
                {t('footer.description')}
              </Text>
            </div>
          </Col>
          
          <Col xs={24} md={12}>
            <div style={{ textAlign: 'right' }}>
              <Space size="large">
                <Link href="/privacy" style={{ color: '#cccccc' }}>
                  {t('footer.privacyPolicy')}
                </Link>
                <Link href="/terms" style={{ color: '#cccccc' }}>
                  {t('footer.termsOfService')}
                </Link>
                <Popover
                  content={contactContent}
                  title={null}
                  trigger="hover"
                  placement="topRight"
                  open={contactVisible}
                  onOpenChange={setContactVisible}
                  zIndex={1000}
                >
                  <span style={{ color: '#cccccc', cursor: 'pointer' }}>
                    {t('footer.contactUs')}
                  </span>
                </Popover>
              </Space>
            </div>
          </Col>
        </Row>
        
        <div style={{
          marginTop: 24,
          paddingTop: 24,
          borderTop: '1px solid #333',
          textAlign: 'center'
        }}>
          <Text style={{ color: '#999' }}>
            {t('footer.copyright')}
          </Text>
        </div>
      </div>
    </AntFooter>
  );
};

export default Footer;
