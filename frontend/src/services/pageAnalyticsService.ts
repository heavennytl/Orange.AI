/**
 * 前端页面访问统计服务
 * 负责收集和发送页面访问数据到后端
 */

interface PageViewData {
  path: string;
  referrer?: string;
  user_agent?: string;
  timestamp?: string;
  user_id?: string;
  session_id?: string;
}

class PageAnalyticsService {
  private static instance: PageAnalyticsService;
  private sessionId: string;
  private userId: string | null = null;
  private isEnabled: boolean = true;

  // 排除的路径列表
  private excludePaths: string[] = [
    '/admin/',           // 管理后台
    '/api/',            // API接口
    '/docs',            // API文档
    '/health',          // 健康检查
    '/favicon.ico',     // 图标文件
    '/robots.txt',      // 爬虫文件
    '/sitemap.xml',     // 站点地图
  ];

  private constructor() {
    // 生成会话ID
    this.sessionId = this.generateSessionId();
    
    // 尝试从localStorage获取用户ID
    this.loadUserInfo();
    
    // 监听页面卸载事件，发送最后的统计数据
    this.setupUnloadHandler();
  }

  public static getInstance(): PageAnalyticsService {
    if (!PageAnalyticsService.instance) {
      PageAnalyticsService.instance = new PageAnalyticsService();
    }
    return PageAnalyticsService.instance;
  }

  /**
   * 设置用户ID
   */
  public setUserId(userId: string | null): void {
    this.userId = userId;
    if (userId) {
      localStorage.setItem('analytics_user_id', userId);
    } else {
      localStorage.removeItem('analytics_user_id');
    }
  }

  /**
   * 启用或禁用统计
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * 记录页面访问
   */
  public async trackPageView(path?: string): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    try {
      const currentPath = path || window.location.pathname;

      // 检查是否为排除路径
      if (this.shouldExcludePath(currentPath)) {
        console.debug('页面访问统计已跳过排除路径:', currentPath);
        return;
      }

      const pageViewData: PageViewData = {
        path: currentPath,
        referrer: document.referrer || undefined,
        user_agent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        user_id: this.userId || undefined,
        session_id: this.sessionId
      };

      await this.sendPageView(pageViewData);
    } catch (error) {
      console.warn('页面访问统计发送失败:', error);
    }
  }

  /**
   * 检查路径是否应该被排除
   */
  private shouldExcludePath(path: string): boolean {
    return this.excludePaths.some(excludePath => {
      if (excludePath.endsWith('/')) {
        // 目录路径：检查是否以该路径开头
        return path.startsWith(excludePath);
      } else {
        // 文件路径：精确匹配
        return path === excludePath;
      }
    });
  }

  /**
   * 发送页面访问数据到后端
   */
  private async sendPageView(data: PageViewData): Promise<void> {
    try {
      const response = await fetch('/api/v1/analytics/page-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        // 不需要认证，允许匿名统计
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      if (!result.success) {
        console.warn('页面访问统计记录失败:', result.message);
      }
    } catch (error) {
      // 静默失败，不影响用户体验
      console.debug('页面访问统计发送失败:', error);
    }
  }

  /**
   * 生成会话ID
   */
  private generateSessionId(): string {
    return 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
  }

  /**
   * 从localStorage加载用户信息
   */
  private loadUserInfo(): void {
    try {
      const storedUserId = localStorage.getItem('analytics_user_id');
      if (storedUserId) {
        this.userId = storedUserId;
      }
    } catch (error) {
      console.debug('加载用户信息失败:', error);
    }
  }

  /**
   * 设置页面卸载处理器
   */
  private setupUnloadHandler(): void {
    // 使用 sendBeacon API 在页面卸载时发送数据
    window.addEventListener('beforeunload', () => {
      if (!this.isEnabled) return;

      try {
        const data = JSON.stringify({
          path: window.location.pathname,
          user_id: this.userId,
          session_id: this.sessionId,
          timestamp: new Date().toISOString(),
          event_type: 'page_unload'
        });

        // 使用 sendBeacon 确保数据能够发送
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/v1/analytics/page-view', data);
        }
      } catch (error) {
        console.debug('页面卸载统计发送失败:', error);
      }
    });
  }
}

// 导出单例实例
export const pageAnalytics = PageAnalyticsService.getInstance();

// 导出类型
export type { PageViewData };

// 便捷函数
export const trackPageView = (path?: string) => pageAnalytics.trackPageView(path);
export const setAnalyticsUserId = (userId: string | null) => pageAnalytics.setUserId(userId);
export const setAnalyticsEnabled = (enabled: boolean) => pageAnalytics.setEnabled(enabled);
