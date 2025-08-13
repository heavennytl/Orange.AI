import api from './api';

// 🔥 更新接口以匹配后端的新返回格式
export interface LoginResponse {
  message: string;
  user: UserResponse;
}

export interface UserResponse {
  id: number;
  email: string;
  username?: string;
  is_active: boolean;
  // 🔥 扩展字段以兼容现有代码
  full_name?: string;
  language?: string;
  email_verified?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  full_name?: string;
  language: string;
}

export interface RegisterResponse {
  message: string;
  user: UserResponse;
  email_sent: boolean;
}

class AuthService {
  // 🔥 私有属性：定时器引用
  private refreshTimer: NodeJS.Timeout | null = null;

  /**
   * 用户登录 - 🔥 现在依赖httpOnly cookie，不再返回token
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await api.post('/auth/login', {
      email,
      password
    });

    // 🔥 登录成功后启动定时刷新机制
    this.startTokenRefreshTimer();

    return response.data;
  }

  /**
   * 用户注册 - 🔥 适配新的返回格式
   */
  async register(
    email: string,
    password: string,
    fullName?: string,
    language: string = 'en'
  ): Promise<RegisterResponse> {
    const response = await api.post('/auth/register', {
      email,
      password,
      username: fullName,
      language
    });
    return response.data;
  }

  /**
   * 获取当前用户信息 - 🔥 现在依赖cookie中的token
   */
  async getCurrentUser(): Promise<UserResponse> {
    const response = await api.get('/auth/me');

    // 🔥 成功获取用户信息时，确保定时刷新已启动
    this.ensureRefreshTimerStarted();

    return response.data;
  }

  /**
   * 忘记密码
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  }

  /**
   * 重置密码
   */
  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const response = await api.post('/auth/reset-password', {
      token,
      new_password: newPassword
    });
    return response.data;
  }

  /**
   * 验证邮箱
   */
  async verifyEmail(token: string): Promise<{ message: string }> {
    const response = await api.post('/auth/verify-email', { token });
    return response.data;
  }

  /**
   * 重新发送验证邮件
   */
  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const response = await api.post('/auth/resend-verification', { email });
    return response.data;
  }

  /**
   * 刷新token - 🔥 现在通过API调用，依赖cookie中的refresh token
   */
  async refreshToken(): Promise<{ message: string }> {
    const response = await api.post('/auth/refresh');

    // 🔥 刷新成功后，确保定时刷新已启动
    this.ensureRefreshTimerStarted();

    return response.data;
  }

  /**
   * 用户退出登录 - 🔥 调用后端API清除cookie，并清除Redux状态
   */
  async logout(): Promise<void> {
    // 🔥 停止定时刷新机制
    this.stopTokenRefreshTimer();

    try {
      await api.post('/auth/logout');
      console.log('✅ 后端登出成功');
    } catch (error) {
      console.error('❌ 后端登出请求失败:', error);
      // 即使后端请求失败，仍然清除前端状态
    } finally {
      // 🔥 清除Redux状态
      const { store } = await import('../store');
      const { logout } = await import('../store/authSlice');
      store.dispatch(logout());
      console.log('✅ Redux状态已清除');
    }
  }

  /**
   * 检查是否已登录 - 🔥 通过API调用检查认证状态，而不是localStorage
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      await this.getCurrentUser();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * 🔥 新增：检查认证状态的静态方法（不依赖实例）
   */
  static async checkAuthStatus(): Promise<UserResponse | null> {
    try {
      const response = await api.get('/auth/me');
      return response.data;
    } catch (error) {
      return null;
    }
  }

  /**
   * 🔥 新增：启动定时刷新机制
   */
  startTokenRefreshTimer(): void {
    // 清除现有定时器
    this.stopTokenRefreshTimer();

    // 设置定时器，每7小时刷新一次token（Access Token 8小时过期，提前1小时刷新）
    const refreshInterval = 7 * 60 * 60 * 1000; // 7小时

    this.refreshTimer = setInterval(async () => {
      try {
        console.log('🔄 定时刷新token...');
        await this.refreshToken();
        console.log('✅ 定时刷新token成功');
      } catch (error) {
        console.error('❌ 定时刷新token失败:', error);
        // 定时刷新失败时不强制登出，让用户下次操作时再处理
      }
    }, refreshInterval);

    console.log('⏰ Token定时刷新已启动，间隔:', refreshInterval / 1000 / 60 / 60, '小时');
  }

  /**
   * 🔥 新增：停止定时刷新机制
   */
  stopTokenRefreshTimer(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
      console.log('⏰ Token定时刷新已停止');
    }
  }

  /**
   * 🔥 新增：确保定时刷新已启动（如果尚未启动）
   */
  ensureRefreshTimerStarted(): void {
    if (!this.refreshTimer) {
      console.log('🔄 检测到用户已认证，启动定时刷新机制');
      this.startTokenRefreshTimer();
    }
  }

  // 🔥 移除getAccessToken和getRefreshToken方法，因为现在使用httpOnly cookie
}

export const authService = new AuthService();
export default authService;
