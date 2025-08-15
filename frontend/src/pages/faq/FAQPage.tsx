/**
 * FAQ页面 - 简洁版本
 */
import React from 'react';
import { Typography, Collapse, Tag } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getAllFAQs } from '../../data/faqData';
import Header from '../../components/layout/Header';

const { Title, Paragraph } = Typography;
const { Panel } = Collapse;

const FAQPage: React.FC = () => {
  const { t } = useTranslation();

  // 获取所有FAQ数据
  const faqs = getAllFAQs();

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000000 0%, #1a1a1a 100%)',
      color: 'white'
    }}>
      <Header />

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 20px' }}>
        {/* 页面头部 */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <Title level={1} style={{
            color: 'white',
            marginBottom: '16px',
            background: 'linear-gradient(135deg, #FF8C00, #ff7a00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text'
          }}>
            {t('faq.title', 'Frequently Asked Questions')}
          </Title>
          <Paragraph style={{ color: '#cccccc', fontSize: '16px', marginBottom: 0 }}>
            {t('faq.description', 'Find answers to frequently asked questions about Orange.ai and get the help you need quickly.')}
          </Paragraph>
        </div>

        {/* FAQ列表 - 使用Collapse组件 */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid rgba(255, 140, 0, 0.2)',
          backdropFilter: 'blur(10px)'
        }}>
          <Collapse
            size="large"
            expandIcon={({ isActive }) => (
              <QuestionCircleOutlined
                style={{
                  color: isActive ? '#FF8C00' : '#cccccc',
                  fontSize: '16px'
                }}
              />
            )}
            style={{ border: 'none', background: 'transparent' }}
          >
            {faqs.map((faq) => (
              <Panel
                key={faq.id}
                header={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span style={{ color: 'white', fontSize: '16px', fontWeight: 500 }}>
                      {t(faq.question, faq.question)}
                    </span>
                    <Tag
                      color="orange"
                      style={{
                        marginLeft: '12px',
                        background: 'rgba(255, 140, 0, 0.2)',
                        border: '1px solid rgba(255, 140, 0, 0.5)',
                        color: '#FF8C00'
                      }}
                    >
                      {t(faq.category, faq.category)}
                    </Tag>
                  </div>
                }
                style={{
                  marginBottom: '12px',
                  border: '1px solid rgba(255, 140, 0, 0.2)',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.03)'
                }}
              >
                <Paragraph style={{
                  color: '#cccccc',
                  lineHeight: '1.6',
                  margin: 0,
                  fontSize: '14px',
                  textAlign: 'left'
                }}>
                  {t(faq.answer, faq.answer)}
                </Paragraph>
              </Panel>
            ))}
          </Collapse>
        </div>
      </div>
    </div>
  );
};

export default FAQPage;
