import React from 'react';
import { Layout, Row, Col, Typography, Space } from 'antd';
import { useTranslation } from 'react-i18next';

const { Footer: AntFooter } = Layout;
const { Title, Text, Link } = Typography;

const Footer: React.FC = () => {
  const { t } = useTranslation();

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
                <Link href="mailto:support@orangeai.me" style={{ color: '#cccccc' }}>
                  {t('footer.contactUs')}
                </Link>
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
