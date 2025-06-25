import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { useTranslation } from 'react-i18next';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import './App.css';

// Orange.ai 主题配置
const orangeTheme = {
  token: {
    colorPrimary: '#FF8C00',
    colorBgContainer: '#1a1a1a',
    colorBgBase: '#000000',
    colorText: '#ffffff',
    colorTextSecondary: '#cccccc',
    borderRadius: 8,
    fontSize: 14,
  },
  components: {
    Button: {
      primaryColor: '#FF8C00',
    },
    Card: {
      headerBg: '#1a1a1a',
      bodyBg: '#1a1a1a',
    },
    Input: {
      colorBgContainer: '#2a2a2a',
      colorBorder: '#404040',
    },
    Select: {
      colorBgContainer: '#2a2a2a',
      colorBorder: '#404040',
    },
  },
};

function App() {
  const { i18n } = useTranslation();

  return (
    <ConfigProvider theme={orangeTheme}>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<Navigate to="/auth/login" replace />} />
            <Route path="/auth/login" element={<LoginPage />} />
            <Route path="/auth/register" element={<RegisterPage />} />
            <Route path="*" element={<Navigate to="/auth/login" replace />} />
          </Routes>
        </div>
      </Router>
    </ConfigProvider>
  );
}

export default App; 