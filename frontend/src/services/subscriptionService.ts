import api from './api';
import {
  AllTiersResponse,
  Subscription,
  SubscriptionStats,
  SubscriptionUpgradeRequest,
  PayPalUpgradeResponse,
  SubscriptionTierConfig,
  SubscriptionTier
} from '../types/subscription';
import { SUBSCRIPTION_TIERS } from '../constants/subscriptionTiers';

export const subscriptionService = {
  // 获取所有套餐配置
  getAllTiers: async (): Promise<AllTiersResponse> => {
    try {
      // 尝试获取用户当前套餐
      const userStats = await subscriptionService.getSubscriptionStats();
      return {
        tiers: SUBSCRIPTION_TIERS,
        current_user_tier: userStats?.current_tier || SubscriptionTier.FREE
      };
    } catch (error) {
      // 如果用户未登录或获取失败，返回默认配置
      return {
        tiers: SUBSCRIPTION_TIERS,
        current_user_tier: SubscriptionTier.FREE
      };
    }
  },

  // 获取用户当前订阅
  getCurrentSubscription: async (): Promise<Subscription | null> => {
    try {
      const response = await api.get('/subscriptions/current');
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  // 获取用户订阅统计
  getSubscriptionStats: async (): Promise<SubscriptionStats> => {
    const response = await api.get('/subscriptions/stats');
    return response.data;
  },

  // 升级订阅（返回PayPal支付链接）
  upgradeSubscription: async (
    data: SubscriptionUpgradeRequest
  ): Promise<PayPalUpgradeResponse> => {
    const response = await api.post('/subscriptions/upgrade', data);

    // 🔥 添加详细调试日志
    console.log('🔍 API原始响应:', response);
    console.log('🔍 response.data:', response.data);
    console.log('🔍 response.data.data:', response.data.data);

    // 🔥 修复：后端返回包装格式，需要返回response.data.data
    return response.data.data;
  },

  // 取消订阅
  cancelSubscription: async (reason?: string): Promise<boolean> => {
    const response = await api.post('/subscriptions/cancel', {
      reason,
      cancel_at_period_end: true
    });
    return response.data.success;
  },

  // 重新激活订阅
  reactivateSubscription: async (): Promise<boolean> => {
    const response = await api.post('/subscriptions/reactivate');
    return response.data.success;
  },

  // 获取特定套餐配置
  getTierConfig(tier: SubscriptionTier): SubscriptionTierConfig | undefined {
    return SUBSCRIPTION_TIERS.find(config => config.tier === tier);
  }
};

export default subscriptionService;
