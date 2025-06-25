import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import zh from './locales/zh.json';

const resources = {
  en: {
    translation: en
  },
  zh: {
    translation: zh
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en', // 默认英文
    fallbackLng: 'en',
    debug: process.env.NODE_ENV === 'development',
    
    // 检测选项
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: 'language',
      caches: ['localStorage']
    },

    interpolation: {
      escapeValue: false // React已经处理了XSS
    },

    // 命名空间
    defaultNS: 'translation',
    ns: ['translation']
  });

export default i18n;
