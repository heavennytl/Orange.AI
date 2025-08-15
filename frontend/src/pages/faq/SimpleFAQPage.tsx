/**
 * 简化版FAQ页面
 */
import React from 'react';
import { Typography, Button, Card, Space, Tag } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { QuestionCircleOutlined, RightOutlined } from '@ant-design/icons';
import { getAllFAQs } from '../../data/faqData';
import FAQSEO from '../../components/seo/FAQSEO';
import Header from '../../components/layout/Header';
import './FAQListPage.css';

const { Title, Paragraph } = Typography;

const SimpleFAQPage: React.FC = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const isZh = i18n.language === 'zh';

  // 获取FAQ数据，只显示前6个高优先级问题
  const faqData = getAllFAQs().slice(0, 6);

  // 处理FAQ点击
  const handleFAQClick = (slug: string) => {
    navigate(`/faq/${slug}`);
  };

  return (
    <div className="faq-list-page">
      <FAQSEO isListPage={true} language={isZh ? 'zh' : 'en'} />
      <Header />

      <div className="faq-container">
        {/* 页面头部 */}
        <div className="faq-header">
          <div className="faq-header-content">
            <Title level={1} className="faq-title">
              {isZh ? '常见问题' : 'Frequently Asked Questions'}
            </Title>
            <Paragraph className="faq-description">
              {isZh
                ? '查找关于Orange.ai的常见问题解答，快速获得您需要的帮助和信息。'
                : 'Find answers to frequently asked questions about Orange.ai and get the help you need quickly.'
              }
            </Paragraph>
          </div>
        </div>

        {/* FAQ列表 */}
        <div className="faq-content">
          <div className="faq-results">
            {faqData.map((faq) => {
              const question = isZh ? faq.questionZh : faq.question;
              const answer = isZh ? faq.answerZh : faq.answer;
              const category = isZh ? faq.categoryZh : faq.category;
              const tags = isZh ? faq.tagsZh : faq.tags;

              return (
                <Card
                  key={faq.id}
                  hoverable
                  className="faq-card"
                  onClick={() => handleFAQClick(faq.slug)}
                  style={{ marginBottom: 16 }}
                >
                  <div className="faq-card-content">
                    <div className="faq-question">
                      <QuestionCircleOutlined className="faq-icon" />
                      <Title level={4} className="faq-title">
                        {question}
                      </Title>
                    </div>
                    
                    <Paragraph 
                      className="faq-preview"
                      ellipsis={{ rows: 2, expandable: false }}
                    >
                      {answer}
                    </Paragraph>
                    
                    <div className="faq-meta">
                      <Space wrap>
                        <Tag color="blue">{category}</Tag>
                        {tags.slice(0, 2).map(tag => (
                          <Tag key={tag} color="orange">
                            {tag}
                          </Tag>
                        ))}
                      </Space>
                      <RightOutlined className="faq-arrow" />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* 查看更多按钮 */}
          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <Button 
              type="primary" 
              size="large"
              onClick={() => navigate('/faq')}
              style={{
                background: '#FF8C00',
                borderColor: '#FF8C00',
                height: 48,
                padding: '0 32px',
                fontSize: 16,
                fontWeight: 600
              }}
            >
              {isZh ? '查看所有问题' : 'View All Questions'}
            </Button>
          </div>
        </div>

        {/* 底部CTA */}
        <div className="faq-cta">
          <Card className="faq-cta-card">
            <div className="faq-cta-content">
              <Title level={3}>
                {isZh ? '没有找到您的问题？' : "Didn't find your question?"}
              </Title>
              <Paragraph>
                {isZh 
                  ? '联系我们的客服团队，我们将为您提供专业的技术支持和解答。' 
                  : 'Contact our support team for professional technical assistance and answers.'
                }
              </Paragraph>
              <Button 
                type="primary" 
                size="large"
                onClick={() => navigate('/profile')}
              >
                {isZh ? '联系客服' : 'Contact Support'}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SimpleFAQPage;
