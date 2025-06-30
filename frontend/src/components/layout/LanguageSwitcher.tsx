import React from 'react';
import { Select } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

const { Option } = Select;

interface LanguageSwitcherProps {
  className?: string;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ className }) => {
  const { i18n } = useTranslation();

  const handleLanguageChange = (language: string) => {
    i18n.changeLanguage(language);
    localStorage.setItem('language', language);
  };

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'zh', name: '中文', flag: '🇨🇳' }
  ];

  return (
    <Select
      value={i18n.language}
      onChange={handleLanguageChange}
      className={className}
      style={{ 
        minWidth: 100,
        height: 32
      }}
      suffixIcon={<GlobalOutlined style={{ color: '#ffffff' }} />}
      size="small"
      dropdownStyle={{
        backgroundColor: '#2a2a2a',
        border: '1px solid #404040'
      }}
    >
      {languages.map(lang => (
        <Option key={lang.code} value={lang.code}>
          <span style={{ marginRight: 6 }}>{lang.flag}</span>
          {lang.name}
        </Option>
      ))}
    </Select>
  );
};

export default LanguageSwitcher;
