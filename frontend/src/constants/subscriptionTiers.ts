import { SubscriptionTier, SubscriptionTierConfig } from '../types/subscription';

/**
 * 订阅套餐配置
 * Orange.ai的4层订阅体系：Free/Standard/Pro/Ultimate
 */
export const SUBSCRIPTION_TIERS: SubscriptionTierConfig[] = [
  {
    tier: SubscriptionTier.FREE,
    name: 'Free',
    name_zh: '免费版',
    description: 'Perfect for trying out Orange.ai',
    description_zh: '完美的Orange.ai体验入门',
    price_monthly: 0,
    price_yearly: 0,
    credits_monthly: 0,
    credits_yearly: 0,
    max_concurrent_tasks: 1,
    priority: 'low',
    features: [
      '60 lifetime credits',
      '1 task in queue max',
      '1 concurrent processing',
      'Watermarked downloads'
    ],
    features_zh: [
      '生命周期60积分',
      '队列最多1个任务',
      '同时处理1个任务',
      '下载带水印'
    ],
    lifetime_quota: 60,
    popular: false,
    paypal_plan_id_monthly: '',
    paypal_plan_id_yearly: ''
  },
  {
    tier: SubscriptionTier.STANDARD,
    name: 'Standard',
    name_zh: '标准版',
    description: 'Great for regular content creators',
    description_zh: '常规内容创作者的理想选择',
    price_monthly: 12.99,
    price_yearly: 129.99,
    credits_monthly: 1000,
    credits_yearly: 12000,
    max_concurrent_tasks: 2,
    priority: 'normal',
    features: [
      '1000 credits per month',
      'Priority queue processing',
      '2 tasks in queue max',
      '2 concurrent processing',
      'No watermarks'
    ],
    features_zh: [
      '每月1000积分',
      '优先队列处理',
      '队列最多2个任务',
      '同时处理2个任务',
      '无水印下载'
    ],
    lifetime_quota: null,
    popular: false,
    paypal_plan_id_monthly: 'P-STANDARD-MONTHLY',
    paypal_plan_id_yearly: 'P-STANDARD-YEARLY'
  },
  {
    tier: SubscriptionTier.PRO,
    name: 'Pro',
    name_zh: '专业版',
    description: 'Best for professional creators',
    description_zh: '专业创作者的最佳选择',
    price_monthly: 44.99,
    price_yearly: 449.99,
    credits_monthly: 4500,
    credits_yearly: 54000,
    max_concurrent_tasks: 3,
    priority: 'high',
    features: [
      '4500 credits per month',
      'Priority queue processing',
      '3 tasks in queue max',
      '2 concurrent processing',
      'No watermarks'
    ],
    features_zh: [
      '每月4500积分',
      '优先队列处理',
      '队列最多3个任务',
      '同时处理2个任务',
      '无水印下载'
    ],
    lifetime_quota: null,
    popular: true,
    paypal_plan_id_monthly: 'P-PRO-MONTHLY',
    paypal_plan_id_yearly: 'P-PRO-YEARLY'
  },
  {
    tier: SubscriptionTier.ULTIMATE,
    name: 'Ultimate',
    name_zh: '旗舰版',
    description: 'For agencies and power users',
    description_zh: '企业和重度用户专享',
    price_monthly: 129.99,
    price_yearly: 1299.99,
    credits_monthly: 15000,
    credits_yearly: 180000,
    max_concurrent_tasks: 5,
    priority: 'highest',
    features: [
      '15000 credits per month',
      'Priority queue processing',
      '5 tasks in queue max',
      '2 concurrent processing',
      'No watermarks'
    ],
    features_zh: [
      '每月15000积分',
      '优先队列处理',
      '队列最多5个任务',
      '同时处理2个任务',
      '无水印下载'
    ],
    lifetime_quota: null,
    popular: false,
    paypal_plan_id_monthly: 'P-ULTIMATE-MONTHLY',
    paypal_plan_id_yearly: 'P-ULTIMATE-YEARLY'
  }
];

/**
 * 根据订阅层级获取套餐配置
 */
export const getTierConfig = (tier: SubscriptionTier): SubscriptionTierConfig | undefined => {
  return SUBSCRIPTION_TIERS.find(config => config.tier === tier);
};

/**
 * 计算年付节省的百分比
 */
export const calculateYearlySavings = (monthlyPrice: number, yearlyPrice: number): number => {
  if (monthlyPrice === 0) return 0;
  return Math.round(((monthlyPrice * 12 - yearlyPrice) / (monthlyPrice * 12)) * 100);
};

/**
 * 格式化价格显示
 */
export const formatPrice = (price: number): string => {
  return price === 0 ? 'Free' : `$${price}`;
};

/**
 * 获取套餐优先级数值
 */
export const getTierPriorityValue = (tier: SubscriptionTier): number => {
  const priorities = {
    [SubscriptionTier.FREE]: 0,
    [SubscriptionTier.STANDARD]: 1,
    [SubscriptionTier.PRO]: 2,
    [SubscriptionTier.ULTIMATE]: 3
  };
  return priorities[tier];
};

/**
 * 判断是否可以升级到目标套餐
 */
export const canUpgradeTo = (currentTier: SubscriptionTier, targetTier: SubscriptionTier): boolean => {
  return getTierPriorityValue(targetTier) > getTierPriorityValue(currentTier);
};

/**
 * 获取推荐的升级套餐
 */
export const getRecommendedUpgrade = (currentTier: SubscriptionTier): SubscriptionTier | null => {
  const currentPriority = getTierPriorityValue(currentTier);
  if (currentPriority >= getTierPriorityValue(SubscriptionTier.ULTIMATE)) {
    return null; // 已经是最高级
  }
  
  // 推荐下一个等级
  const nextTiers = [
    SubscriptionTier.STANDARD,
    SubscriptionTier.PRO,
    SubscriptionTier.ULTIMATE
  ];
  
  return nextTiers.find(tier => getTierPriorityValue(tier) > currentPriority) || null;
};
