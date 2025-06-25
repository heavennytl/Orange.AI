export enum SubscriptionTier {
  FREE = 'free',
  STANDARD = 'standard',
  PRO = 'pro',
  ULTIMATE = 'ultimate'
}

export enum SubscriptionStatus {
  ACTIVE = 'active',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
  SUSPENDED = 'suspended',
  PENDING = 'pending'
}

export interface SubscriptionTierConfig {
  tier: SubscriptionTier;
  name: string;
  name_zh: string;
  description: string;
  description_zh: string;
  price_monthly: number;
  price_yearly: number;
  credits_monthly: number;
  credits_yearly: number;
  max_concurrent_tasks: number;
  priority: 'low' | 'normal' | 'high' | 'highest';
  features: string[];
  features_zh: string[];
  lifetime_quota: number | null;
  popular: boolean;
  paypal_plan_id_monthly: string;
  paypal_plan_id_yearly: string;
}

export interface UserQuota {
  id: number;
  user_id: number;
  subscription_id: number;
  total_credits: number;
  used_credits: number;
  remaining_credits: number;
  lifetime_video_count: number;
  lifetime_max_videos: number;
  credits_reset_date: string | null;
  last_reset_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: number;
  user_id: number;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  paypal_subscription_id: string | null;
  paypal_plan_id: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
  cancelled_at: string | null;
  quota: UserQuota | null;
}

export interface SubscriptionWithConfig extends Subscription {
  config: SubscriptionTierConfig;
}

export interface SubscriptionStats {
  user_id: number;
  current_tier: SubscriptionTier;
  current_status: SubscriptionStatus;
  total_credits: number;
  used_credits: number;
  remaining_credits: number;
  usage_percentage: number;
  days_until_reset: number | null;
  lifetime_video_count: number;
  can_generate_video: boolean;
  next_reset_date: string | null;
}

export interface AllTiersResponse {
  tiers: SubscriptionTierConfig[];
  current_user_tier?: SubscriptionTier;
}

export interface SubscriptionUpgradeRequest {
  new_tier: SubscriptionTier;
  billing_cycle: 'monthly' | 'yearly';
  paypal_plan_id?: string;
}

export interface PayPalUpgradeResponse {
  paypal_subscription_id: string;
  approval_url: string;
  payment_id: number;
  new_tier: string;
  amount: number;
  billing_cycle: string;
}
