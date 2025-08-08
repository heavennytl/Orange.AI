import React from 'react';
import { Select, message } from 'antd';
import { GlobalOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store';
import { updateUser } from '../../store/authSlice';
import { userService } from '../../services/userService';

const { Option } = Select;

interface LanguageSwitcherProps {
  className?: string;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ className }) => {
  const { i18n } = useTranslation();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  const handleLanguageChange = async (language: string) => {
    const prev = i18n.language;

    // 先切换前端语言与本地缓存，提升交互体验
    i18n.changeLanguage(language);
    localStorage.setItem('language', language);

    // 已登录则持久化到后端
    if (isAuthenticated) {
      try {
        const res = await userService.updateLanguage(language);
        dispatch(updateUser({ language: res.language }));
        message.success(i18n.language === 'zh' ? '语言已保存' : 'Language saved');
      } catch (err) {
        // 回退本地语言与提示
        i18n.changeLanguage(prev);
        localStorage.setItem('language', prev);
        message.error(i18n.language === 'zh' ? '保存语言失败' : 'Failed to save language');
      }
    }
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
