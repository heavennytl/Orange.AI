import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { message } from 'antd';

// 创建axios实例
const api: AxiosInstance = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  withCredentials: true, // 🔥 启用cookie发送
});

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    // 🔥 移除localStorage token逻辑，改为依赖httpOnly cookie
    console.log('🔄 发送请求:', config.method?.toUpperCase(), config.url);
    
    // 添加通用请求头（但不覆盖已设置的Content-Type）
    if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }
    
    return config;
  },
  (error) => {
    console.error('❌ 请求拦截器错误:', error);
    return Promise.reject(error);
  }
);

// 🔥 防止无限刷新的标志
let isRefreshing = false;

// 响应拦截器
api.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log('✅ 响应成功:', response.status, response.config.url);
    return response;
  },
  async (error) => {
    console.error('❌ 响应错误:', error);
    
    if (error.response?.status === 401) {
      // 🔥 如果是认证检查请求(/auth/me)失败，不触发刷新token，直接返回错误
      if (error.config?.url?.includes('/auth/me')) {
        console.log('🔍 认证检查失败，不触发token刷新');
        return Promise.reject(error);
      }

      // 🔥 如果是刷新token的请求失败，或者已经在刷新中，直接登出
      if (error.config?.url?.includes('/auth/refresh') || isRefreshing) {
        console.log('🚫 刷新token请求失败或已在刷新中，直接登出');
        isRefreshing = false;
        await logout();
        return Promise.reject(error);
      }

      // 🔥 工作台页面的特定API调用失败时，不立即登出，而是记录错误并返回
      const workspaceApis = ['/videos/tasks', '/videos/queue', '/videos/models', '/subscriptions/stats'];
      const isWorkspaceApi = workspaceApis.some(api => error.config?.url?.includes(api));

      if (isWorkspaceApi) {
        console.warn(`⚠️ 工作台API调用失败: ${error.config?.url}，不触发自动登出`);
        return Promise.reject(error);
      }

      // 🔥 其他API的401错误 - 尝试刷新token
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          console.log('🔄 尝试刷新token...');
          await api.post('/auth/refresh');

          // 刷新成功，重置标志并重试原请求
          console.log('✅ Token刷新成功，重试原请求');
          isRefreshing = false;
          return api.request(error.config);
        } catch (refreshError) {
          console.error('❌ Token刷新失败:', refreshError);

          // 🔥 刷新失败，清除认证状态并跳转登录
          isRefreshing = false;
          await logout();
          return Promise.reject(refreshError);
        }
      } else {
        // 如果已经在刷新中，等待刷新完成
        console.log('⏳ 等待token刷新完成...');
        return Promise.reject(error);
      }
    }

    // 其他错误处理
    const errorMessage = error.response?.data?.detail || error.message || '请求失败';
    console.error('API错误:', errorMessage);
    
    return Promise.reject(error);
  }
);

// 🔥 更新登出函数 - 调用authService的异步logout方法
export const logout = async (): Promise<void> => {
  try {
    // 动态导入避免循环依赖
    const { authService } = await import('./authService');
    await authService.logout();
    console.log('✅ 登出成功');

    // 使用React Router导航而不是直接修改location
    // 这样可以保持应用状态的一致性
    const { store } = await import('../store');
    const { logout } = await import('../store/authSlice');
    store.dispatch(logout());

    // 显示消息
    message.success('已成功退出登录');

    // 延迟跳转，确保消息显示
    setTimeout(() => {
      window.location.href = '/auth/login';
    }, 500);
  } catch (error) {
    console.error('❌ 登出过程出错:', error);
    message.error('登出失败，请重试');

    // 即使出错也跳转到登录页
    setTimeout(() => {
      window.location.href = '/auth/login';
    }, 1000);
  }
};

// 🔥 检查认证状态（保留用于兼容性）
export const checkAuthStatus = async (): Promise<boolean> => {
  try {
    await api.get('/auth/me');
    return true;
  } catch (error) {
    console.log('🔍 未认证或token无效');
    return false;
  }
};

export default api;
