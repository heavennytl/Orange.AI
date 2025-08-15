/**
 * FAQ详情页
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Typography, Button, Tag, Divider, Card, Space, Breadcrumb } from 'antd';
import { ArrowLeftOutlined, QuestionCircleOutlined, HomeOutlined, BookOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getFAQBySlug } from '../../data/faqData';
import { processFAQContent } from '../../utils/faqContentProcessor';
import FAQSEO from '../../components/seo/FAQSEO';
import Header from '../../components/layout/Header';
import './FAQDetailPage.css';

const { Title, Paragraph, Text } = Typography;

const FAQDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { i18n, t } = useTranslation();
  const isZh = i18n.language === 'zh';

  const [processedContent, setProcessedContent] = useState<any>(null);

  // 获取FAQ数据
  const currentFAQ = slug ? getFAQBySlug(slug) : null;

  useEffect(() => {
    if (currentFAQ) {
      const answer = isZh ? currentFAQ.answerZh : currentFAQ.answer;
      const processed = processFAQContent(answer);
      setProcessedContent(processed);
    }
  }, [currentFAQ, isZh]);

  const handleBack = () => {
    navigate('/faq');
  };

  // 如果FAQ不存在，显示404
  if (!currentFAQ) {
    return (
      <div className="faq-detail-page">
        <Header />
        <div className="faq-container">
          <div className="faq-not-found">
            <Title level={2}>
              {t('faq.notFound', isZh ? '问题未找到' : 'Question Not Found')}
            </Title>
            <Paragraph>
              {t('faq.notFoundDescription', isZh 
                ? '抱歉，您访问的问题不存在或已被删除。' 
                : 'Sorry, the question you are looking for does not exist or has been removed.'
              )}
            </Paragraph>
            <Button type="primary" onClick={handleBack}>
              {t('faq.backToList', isZh ? '返回FAQ列表' : 'Back to FAQ List')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const question = isZh ? currentFAQ.questionZh : currentFAQ.question;
  const answer = isZh ? currentFAQ.answerZh : currentFAQ.answer;
  const category = isZh ? currentFAQ.categoryZh : currentFAQ.category;
  const tags = isZh ? currentFAQ.tagsZh : currentFAQ.tags;

  return (
    <div className="faq-detail-page">
      <FAQSEO faq={currentFAQ} language={isZh ? 'zh' : 'en'} />
      <Header />

      <div className="faq-container">
        {/* 面包屑导航 */}
        <div className="faq-breadcrumb">
          <Breadcrumb>
            <Breadcrumb.Item>
              <HomeOutlined />
              <span onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                {t('nav.home', '首页')}
              </span>
            </Breadcrumb.Item>
            <Breadcrumb.Item>
              <BookOutlined />
              <span onClick={handleBack} style={{ cursor: 'pointer' }}>
                {t('faq.title', 'FAQ')}
              </span>
            </Breadcrumb.Item>
            <Breadcrumb.Item>
              <Text ellipsis style={{ maxWidth: 200 }}>
                {question}
              </Text>
            </Breadcrumb.Item>
          </Breadcrumb>
        </div>

        {/* 返回按钮 */}
        <div className="faq-back-button">
          <Button 
            icon={<ArrowLeftOutlined />} 
            onClick={handleBack}
            type="text"
            size="large"
          >
            {t('faq.backToList', isZh ? '返回FAQ列表' : 'Back to FAQ List')}
          </Button>
        </div>

        {/* FAQ内容 */}
        <div className="faq-detail-content">
          <Card className="faq-detail-card">
            {/* 问题标题 */}
            <div className="faq-question-section">
              <div className="faq-question-header">
                <QuestionCircleOutlined className="faq-question-icon" />
                <Title level={1} className="faq-question-title">
                  {question}
                </Title>
              </div>
              
              {/* 元信息 */}
              <div className="faq-meta">
                <Space wrap>
                  <Tag color="blue">{category}</Tag>
                  {tags.map(tag => (
                    <Tag key={tag} color="orange">
                      {tag}
                    </Tag>
                  ))}
                </Space>
                <Text type="secondary" className="faq-update-time">
                  {t('faq.lastUpdated', isZh ? '最后更新：' : 'Last updated: ')}
                  {new Date(currentFAQ.lastUpdated).toLocaleDateString(
                    isZh ? 'zh-CN' : 'en-US',
                    {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }
                  )}
                </Text>
              </div>
            </div>

            <Divider />

            {/* 答案内容 */}
            <div className="faq-answer-section">
              <Title level={3} className="faq-answer-title">
                {t('faq.answer', isZh ? '解答' : 'Answer')}
              </Title>
              
              <div 
                className="faq-answer-content"
                dangerouslySetInnerHTML={{
                  __html: processedContent?.html || answer.split('\n').map(line => {
                    if (line.trim() === '') return '<br />';
                    return `<p>${line}</p>`;
                  }).join('')
                }}
              />

              {/* 阅读信息 */}
              {processedContent && (
                <div className="faq-reading-info">
                  <Text type="secondary">
                    {t('faq.wordCount', isZh ? '字数：' : 'Word count: ')}{processedContent.wordCount} | 
                    {t('faq.readingTime', isZh ? ' 阅读时间：' : ' Reading time: ')}{processedContent.readingTime}
                    {t('faq.minutes', isZh ? '分钟' : ' minutes')}
                  </Text>
                </div>
              )}
            </div>
          </Card>

          {/* 相关问题推荐 */}
          <div className="faq-related">
            <Card>
              <Title level={4}>
                {t('faq.relatedQuestions', isZh ? '相关问题' : 'Related Questions')}
              </Title>
              <Paragraph>
                <Button type="link" onClick={() => navigate('/faq')}>
                  {t('faq.browseAllQuestions', isZh ? '浏览所有问题' : 'Browse all questions')}
                </Button>
              </Paragraph>
            </Card>
          </div>

          {/* 帮助CTA */}
          <div className="faq-help-cta">
            <Card className="faq-help-card">
              <div className="faq-help-content">
                <Title level={4}>
                  {t('faq.stillNeedHelp', isZh ? '仍需要帮助？' : 'Still need help?')}
                </Title>
                <Paragraph>
                  {t('faq.contactDescription', isZh 
                    ? '如果这个答案没有解决您的问题，请联系我们的客服团队获得更多帮助。' 
                    : 'If this answer didn\'t solve your problem, please contact our support team for more assistance.'
                  )}
                </Paragraph>
                <Space>
                  <Button 
                    type="primary"
                    onClick={() => navigate('/profile')}
                  >
                    {t('faq.contactSupport', isZh ? '联系客服' : 'Contact Support')}
                  </Button>
                  <Button 
                    onClick={() => navigate('/workspace')}
                  >
                    {t('faq.tryNow', isZh ? '立即体验' : 'Try Now')}
                  </Button>
                </Space>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQDetailPage;
