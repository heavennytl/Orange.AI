/**
 * 访问统计服务
 * 处理访问统计相关的API调用
 */

const API_BASE = '/api/v1/analytics';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  session_token?: string;
}

export interface StatsResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface OverviewStats {
  today: {
    pv: number;
    uv: number;
    page_ranking: Array<{ path: string; count: number }>;
  };
  yesterday: {
    pv: number;
    uv: number;
  };
  growth: {
    pv_growth: number;
    uv_growth: number;
  };
  recent_visits: Array<{
    timestamp: string;
    path: string;
    ip: string;
    user_agent: string;
    status_code: number;
  }>;
  last_updated: string;
}

export interface WeeklyStats {
  total_pv: number;
  total_uv: number;
  daily_data: Array<{
    date: string;
    pv: number;
    uv: number;
  }>;
}

export interface HourlyStats {
  hourly_distribution: Array<{
    hour: number;
    count: number;
  }>;
}

export interface DailyStats {
  date: string;
  pv: number;
  uv: number;
  page_ranking: Array<{ path: string; count: number }>;
}

export interface RecentVisits {
  visits: Array<{
    timestamp: string;
    path: string;
    ip: string;
    user_agent: string;
    status_code: number;
    process_time: number;
  }>;
}

export interface SystemStatus {
  system_status: string;
  redis_status: string;
  active_admin_sessions: number;
  current_user: string;
  last_activity: string;
  server_time: string;
}

class AnalyticsService {
  /**
   * 管理员登录
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(credentials),
    });

    return await response.json();
  }

  /**
   * 管理员注销
   */
  async logout(): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE}/logout`, {
      method: 'POST',
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 获取统计概览
   */
  async getOverview(): Promise<StatsResponse<OverviewStats>> {
    const response = await fetch(`${API_BASE}/overview`, {
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 获取指定日期的统计数据
   */
  async getDailyStats(date?: string): Promise<StatsResponse<DailyStats>> {
    const url = date ? `${API_BASE}/daily?date=${date}` : `${API_BASE}/daily`;
    const response = await fetch(url, {
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 获取指定日期的小时分布
   */
  async getHourlyStats(date?: string): Promise<StatsResponse<HourlyStats>> {
    const url = date ? `${API_BASE}/hourly?date=${date}` : `${API_BASE}/hourly`;
    const response = await fetch(url, {
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 获取最近7天统计
   */
  async getWeeklyStats(): Promise<StatsResponse<WeeklyStats>> {
    const response = await fetch(`${API_BASE}/weekly`, {
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 获取最近访问记录
   */
  async getRecentVisits(limit: number = 50): Promise<StatsResponse<RecentVisits>> {
    const response = await fetch(`${API_BASE}/recent?limit=${limit}`, {
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 获取系统状态
   */
  async getSystemStatus(): Promise<StatsResponse<SystemStatus>> {
    const response = await fetch(`${API_BASE}/status`, {
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 手动清理过期数据
   */
  async cleanupOldData(): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_BASE}/cleanup`, {
      method: 'POST',
      credentials: 'include',
    });

    return await response.json();
  }

  /**
   * 检查认证状态
   */
  async checkAuth(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/status`, {
        credentials: 'include',
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

// 导出单例实例
export const analyticsService = new AnalyticsService();
export default analyticsService;
