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
      '2 lifetime video generations',
      'Basic AI models',
      'Standard resolution (720P)',
      'Watermark on videos',
      'Community support'
    ],
    features_zh: [
      '终身2次视频生成',
      '基础AI模型',
      '标准分辨率 (720P)',
      '视频水印',
      '社区支持'
    ],
    lifetime_quota: 2,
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
    price_monthly: 29,
    price_yearly: 299,
    credits_monthly: 300,
    credits_yearly: 3600,
    max_concurrent_tasks: 3,
    priority: 'normal',
    features: [
      '300 credits per month (10 videos)',
      'All AI models available',
      'Up to 1080P resolution',
      'No watermark',
      'Priority processing',
      'Email support'
    ],
    features_zh: [
      '每月300积分 (10个视频)',
      '所有AI模型可用',
      '最高1080P分辨率',
      '无水印',
      '优先处理',
      '邮件支持'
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
    price_monthly: 59,
    price_yearly: 599,
    credits_monthly: 750,
    credits_yearly: 9000,
    max_concurrent_tasks: 5,
    priority: 'high',
    features: [
      '750 credits per month (25 videos)',
      'Latest AI models & features',
      'Up to 4K resolution',
      'Advanced camera movements',
      'Batch processing',
      'Priority support',
      'Analytics dashboard'
    ],
    features_zh: [
      '每月750积分 (25个视频)',
      '最新AI模型和功能',
      '最高4K分辨率',
      '高级运镜功能',
      '批量处理',
      '优先支持',
      '数据分析面板'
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
    price_monthly: 149,
    price_yearly: 1499,
    credits_monthly: 2250,
    credits_yearly: 27000,
    max_concurrent_tasks: 10,
    priority: 'highest',
    features: [
      '2250 credits per month (75 videos)',
      'Exclusive beta features',
      'Custom AI model training',
      'White-label options',
      'API access',
      'Dedicated support',
      'Custom integrations',
      'Advanced analytics'
    ],
    features_zh: [
      '每月2250积分 (75个视频)',
      '专享Beta功能',
      '自定义AI模型训练',
      '白标选项',
      'API访问',
      '专属支持',
      '自定义集成',
      '高级数据分析'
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
