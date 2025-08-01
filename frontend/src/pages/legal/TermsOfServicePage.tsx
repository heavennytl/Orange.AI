import React, { useState, useEffect } from 'react';
import { Typography, Card, Spin, Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import PageLayout from '../../components/layout/PageLayout';
import './LegalPage.css';

const { Title } = Typography;

const TermsOfServicePage: React.FC = () => {
  const { i18n } = useTranslation();
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTermsOfService = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // 根据当前语言选择对应的文件
        const language = i18n.language === 'zh' ? 'zh' : 'en';
        const fileName = `terms-of-service-${language}.md`;
        
        // 从 public/legal 目录加载文件
        const response = await fetch(`/legal/${fileName}`);
        
        if (!response.ok) {
          throw new Error(`Failed to load terms of service: ${response.status}`);
        }
        
        const markdownContent = await response.text();
        setContent(markdownContent);
      } catch (err) {
        console.error('Error loading terms of service:', err);
        setError('Failed to load terms of service. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadTermsOfService();
  }, [i18n.language]);

  // 简单的 markdown 渲染函数
  const renderMarkdown = (markdown: string) => {
    const lines = markdown.split('\n');
    const elements: React.ReactNode[] = [];
    let key = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      if (line.startsWith('# ')) {
        elements.push(
          <Title key={key++} level={1} style={{ color: '#FF8C00', marginTop: i > 0 ? 40 : 0, textAlign: 'left' }}>
            {line.substring(2)}
          </Title>
        );
      } else if (line.startsWith('## ')) {
        elements.push(
          <Title key={key++} level={2} style={{ color: '#FFA500', marginTop: 32, textAlign: 'left' }}>
            {line.substring(3)}
          </Title>
        );
      } else if (line.startsWith('### ')) {
        elements.push(
          <Title key={key++} level={3} style={{ color: '#FFB84D', marginTop: 24, textAlign: 'left' }}>
            {line.substring(4)}
          </Title>
        );
      } else if (line.startsWith('#### ')) {
        elements.push(
          <Title key={key++} level={4} style={{ color: '#FFC266', marginTop: 20, textAlign: 'left' }}>
            {line.substring(5)}
          </Title>
        );
      } else if (line.startsWith('- ')) {
        // 处理列表项
        const listItems = [line];
        let j = i + 1;
        while (j < lines.length && lines[j].startsWith('- ')) {
          listItems.push(lines[j]);
          j++;
        }
        elements.push(
          <ul key={key++} style={{ color: '#e0e0e0', marginBottom: 16, textAlign: 'left' }}>
            {listItems.map((item, idx) => (
              <li key={idx} style={{ marginBottom: 8, textAlign: 'left' }}>
                {item.substring(2)}
              </li>
            ))}
          </ul>
        );
        i = j - 1; // 跳过已处理的行
      } else if (line.startsWith('**') && line.endsWith('**')) {
        // 处理粗体文本（通常是日期等）
        elements.push(
          <div key={key++} style={{ color: '#999', textAlign: 'left', marginBottom: 24 }}>
            {line.replace(/\*\*/g, '')}
          </div>
        );
      } else if (line.trim() !== '') {
        // 普通段落
        elements.push(
          <p key={key++} style={{ color: '#e0e0e0', lineHeight: 1.6, marginBottom: 16, textAlign: 'left' }}>
            {line}
          </p>
        );
      }
    }

    return elements;
  };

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
          <div className="legal-content">
            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 0' }}>
                <Spin size="large" />
                <p style={{ color: '#999', marginTop: 16 }}>Loading terms of service...</p>
              </div>
            ) : error ? (
              <Alert
                message="Error"
                description={error}
                type="error"
                showIcon
                style={{ marginBottom: 24 }}
              />
            ) : (
              <div style={{ lineHeight: 1.8 }}>
                {renderMarkdown(content)}
              </div>
            )}
          </div>
        </Card>
      </div>
    </PageLayout>
  );
};

export default TermsOfServicePage;
