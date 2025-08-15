/**
 * FAQ列表页
 */
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Card, Typography, Tag, Input, Empty, Collapse, Space, Button } from 'antd';
import type { CollapseProps } from 'antd';
import { SearchOutlined, QuestionCircleOutlined, RightOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { getAllFAQs, searchFAQs, getAllCategories } from '../../data/faqData';
import { FAQItem } from '../../types/faq';
import FAQSEO from '../../components/seo/FAQSEO';
import Header from '../../components/layout/Header';
import './FAQListPage.css';

const { Title, Paragraph, Text } = Typography;
const { Search } = Input;

const FAQListPage: React.FC = () => {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const isZh = i18n.language === 'zh';
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // 获取FAQ数据
  const allFAQs = getAllFAQs();
  const categories = getAllCategories(isZh);

  // 过滤FAQ数据
  const filteredFAQs = useMemo(() => {
    let faqs = allFAQs;

    // 搜索过滤
    if (searchQuery.trim()) {
      faqs = searchFAQs(searchQuery, isZh);
    }

    // 分类过滤
    if (selectedCategory) {
      faqs = faqs.filter(faq =>
        isZh ? faq.categoryZh === selectedCategory : faq.category === selectedCategory
      );
    }

    return faqs;
  }, [searchQuery, selectedCategory, isZh, allFAQs]);

  // 按分类分组FAQ
  const faqsByCategory = useMemo(() => {
    const grouped: { [key: string]: FAQItem[] } = {};
    
    filteredFAQs.forEach(faq => {
      const category = isZh ? faq.categoryZh : faq.category;
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(faq);
    });

    return grouped;
  }, [filteredFAQs, isZh]);

  // 处理FAQ点击
  const handleFAQClick = (slug: string) => {
    navigate(`/faq/${slug}`);
  };

  // 处理搜索
  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setSelectedCategory(''); // 搜索时清除分类过滤
  };

  // 处理分类选择
  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category === selectedCategory ? '' : category);
    setSearchQuery(''); // 选择分类时清除搜索
  };

  // 渲染FAQ卡片
  const renderFAQCard = (faq: FAQItem) => {
    const question = isZh ? faq.questionZh : faq.question;
    const answer = isZh ? faq.answerZh : faq.answer;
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
              {tags.slice(0, 3).map(tag => (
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
              {t('faq.title', isZh ? '常见问题' : 'Frequently Asked Questions')}
            </Title>
            <Paragraph className="faq-description">
              {t('faq.description', isZh 
                ? '查找关于Orange.ai的常见问题解答，快速获得您需要的帮助和信息。' 
                : 'Find answers to frequently asked questions about Orange.ai and get the help you need quickly.'
              )}
            </Paragraph>
          </div>
        </div>

        {/* 搜索和过滤 */}
        <div className="faq-controls">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} md={12}>
              <Search
                placeholder={t('faq.searchPlaceholder', isZh ? '搜索问题...' : 'Search questions...')}
                allowClear
                size="large"
                prefix={<SearchOutlined />}
                onSearch={handleSearch}
                onChange={(e) => !e.target.value && setSearchQuery('')}
                className="faq-search"
              />
            </Col>
            <Col xs={24} md={12}>
              <Space wrap>
                <Text strong>{t('faq.categories', isZh ? '分类：' : 'Categories:')}</Text>
                {categories.map(category => (
                  <Button
                    key={category}
                    type={selectedCategory === category ? 'primary' : 'default'}
                    size="small"
                    onClick={() => handleCategorySelect(category)}
                  >
                    {category}
                  </Button>
                ))}
              </Space>
            </Col>
          </Row>
        </div>

        {/* FAQ内容 */}
        <div className="faq-content">
          {filteredFAQs.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                searchQuery 
                  ? t('faq.noSearchResults', isZh ? `未找到包含"${searchQuery}"的问题` : `No questions found containing "${searchQuery}"`)
                  : t('faq.noFAQs', isZh ? '暂无问题' : 'No questions available')
              }
            />
          ) : searchQuery || selectedCategory ? (
            // 搜索结果或分类过滤结果 - 显示为列表
            <div className="faq-results">
              {filteredFAQs.map(renderFAQCard)}
            </div>
          ) : (
            // 默认显示 - 按分类折叠显示
            <Collapse
              defaultActiveKey={categories.slice(0, 2)}
              className="faq-collapse"
              size="large"
              items={Object.entries(faqsByCategory).map(([category, faqs]) => ({
                key: category,
                label: (
                  <div className="faq-category-header">
                    <Text strong style={{ fontSize: 16 }}>
                      {category}
                    </Text>
                    <Tag color="orange">{faqs.length}</Tag>
                  </div>
                ),
                children: (
                  <div className="faq-category-content">
                    {faqs.map(renderFAQCard)}
                  </div>
                )
              }))}
            />
          )}
        </div>

        {/* 底部CTA */}
        <div className="faq-cta">
          <Card className="faq-cta-card">
            <div className="faq-cta-content">
              <Title level={3}>
                {t('faq.ctaTitle', isZh ? '没有找到您的问题？' : "Didn't find your question?")}
              </Title>
              <Paragraph>
                {t('faq.ctaDescription', isZh 
                  ? '联系我们的客服团队，我们将为您提供专业的技术支持和解答。' 
                  : 'Contact our support team for professional technical assistance and answers.'
                )}
              </Paragraph>
              <Button 
                type="primary" 
                size="large"
                onClick={() => navigate('/profile')}
              >
                {t('faq.contactSupport', isZh ? '联系客服' : 'Contact Support')}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FAQListPage;
