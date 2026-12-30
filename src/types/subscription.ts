export type SubscriptionCycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  billingCycle: SubscriptionCycle;
  nextBillingDate: string;
  category: string;
  status: SubscriptionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}