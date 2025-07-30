import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './AnalyticsLogin.css';

interface LoginForm {
  username: string;
  password: string;
}

const AnalyticsLogin: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState<LoginForm>({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 设置页面标题
  useEffect(() => {
    document.title = 'Orange.ai - 运营数据看板';
    return () => {
      document.title = 'Orange.ai'; // 组件卸载时恢复默认标题
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value
    }));
    // 清除错误信息
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.username || !form.password) {
      setError('请输入用户名和密码');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/v1/analytics/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // 包含cookies
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // 登录成功，跳转到运营数据看板
        navigate('/admin/dashboard');
      } else {
        setError(data.message || '登录失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
      console.error('登录错误:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="analytics-login-container">
      <div className="analytics-login-card">
        <div className="analytics-login-header">
          <h1>运营数据看板</h1>
          <p>管理员登录</p>
        </div>

        <form onSubmit={handleSubmit} className="analytics-login-form">
          {error && (
            <div className="error-message">
              <i className="fas fa-exclamation-circle"></i>
              {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="username">用户名</label>
            <input
              type="text"
              id="username"
              name="username"
              value={form.username}
              onChange={handleInputChange}
              placeholder="请输入管理员用户名"
              disabled={loading}
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              type="password"
              id="password"
              name="password"
              value={form.password}
              onChange={handleInputChange}
              placeholder="请输入密码"
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                登录中...
              </>
            ) : (
              <>
                <i className="fas fa-sign-in-alt"></i>
                登录
              </>
            )}
          </button>
        </form>

        <div className="analytics-login-footer">
          <p>
            <i className="fas fa-shield-alt"></i>
            此页面仅供管理员使用
          </p>
          <button
            type="button"
            className="back-button"
            onClick={() => navigate('/')}
          >
            <i className="fas fa-arrow-left"></i>
            返回首页
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsLogin;
