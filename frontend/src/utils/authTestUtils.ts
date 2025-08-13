/**
 * 认证测试工具函数
 * 用于测试和验证认证刷新机制
 */

import { authService } from '../services/authService';

export class AuthTestUtils {
  /**
   * 测试token刷新机制
   */
  static async testTokenRefresh(): Promise<boolean> {
    try {
      console.log('🧪 开始测试token刷新机制...');
      
      // 尝试刷新token
      await authService.refreshToken();
      console.log('✅ Token刷新测试成功');
      
      // 验证刷新后的认证状态
      const isAuth = await authService.isAuthenticated();
      console.log('✅ 刷新后认证状态:', isAuth);
      
      return isAuth;
    } catch (error) {
      console.error('❌ Token刷新测试失败:', error);
      return false;
    }
  }

  /**
   * 测试认证状态检查
   */
  static async testAuthCheck(): Promise<boolean> {
    try {
      console.log('🧪 开始测试认证状态检查...');
      
      const user = await authService.getCurrentUser();
      console.log('✅ 认证状态检查成功，用户:', user.email);
      
      return true;
    } catch (error) {
      console.error('❌ 认证状态检查失败:', error);
      return false;
    }
  }

  /**
   * 模拟token过期场景测试
   */
  static async simulateTokenExpiry(): Promise<void> {
    console.log('🧪 模拟token过期场景...');
    console.log('💡 提示：在浏览器开发者工具中删除access_token cookie来模拟token过期');
    console.log('💡 然后调用 AuthTestUtils.testTokenRefresh() 来测试自动刷新');
  }

  /**
   * 测试定时刷新机制
   */
  static testTimerRefresh(): void {
    console.log('🧪 测试定时刷新机制...');
    
    // 启动定时刷新（如果用户已登录）
    authService.startTokenRefreshTimer();
    console.log('✅ 定时刷新机制已启动');
    
    // 5秒后停止（仅用于测试）
    setTimeout(() => {
      authService.stopTokenRefreshTimer();
      console.log('⏹️ 定时刷新机制已停止（测试完成）');
    }, 5000);
  }

  /**
   * 完整的认证流程测试
   */
  static async runFullAuthTest(): Promise<void> {
    console.log('🧪 开始完整认证流程测试...');
    
    try {
      // 1. 测试认证状态检查
      const authCheck = await this.testAuthCheck();
      
      if (authCheck) {
        // 2. 测试token刷新
        await this.testTokenRefresh();
        
        // 3. 测试定时刷新
        this.testTimerRefresh();
        
        console.log('✅ 完整认证流程测试完成');
      } else {
        console.log('⚠️ 用户未登录，跳过刷新测试');
      }
    } catch (error) {
      console.error('❌ 完整认证流程测试失败:', error);
    }
  }
}

// 在开发环境下将测试工具挂载到window对象，方便调试
if (process.env.NODE_ENV === 'development') {
  (window as any).AuthTestUtils = AuthTestUtils;
  console.log('🔧 开发模式：AuthTestUtils 已挂载到 window 对象');
  console.log('🔧 使用方法：');
  console.log('   - window.AuthTestUtils.runFullAuthTest() // 完整测试');
  console.log('   - window.AuthTestUtils.testTokenRefresh() // 测试刷新');
  console.log('   - window.AuthTestUtils.testAuthCheck() // 测试认证检查');
}
