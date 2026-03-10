/**
 * Stripe subscription service — Alpha
 * Uses Stripe React Native SDK; payment sheet for subscription.
 * Backend (Supabase Edge Function) should create Stripe Customer, Subscription,
 * and handle webhooks to update users.bully_plus_active / bully_plus_expiration.
 */

export const STRIPE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

export const PRICING = {
  monthly: { amount: 4.99, currency: 'usd', interval: 'month' as const },
  yearly: { amount: 39.99, currency: 'usd', interval: 'year' as const },
  trialDays: 7,
};

/**
 * Alpha: Placeholder for subscription flow.
 * In production:
 * 1. App calls Edge Function to create Stripe Checkout Session or PaymentIntent.
 * 2. Stripe SDK presents payment sheet.
 * 3. Webhook updates Supabase users table.
 */
export async function checkSubscriptionStatusFromStripe(_userId: string): Promise<{
  active: boolean;
  expiration: string | null;
}> {
  // Delegate to Supabase (updated by webhook)
  const { checkSubscriptionStatus } = await import('./api/subscriptionApi');
  return checkSubscriptionStatus(_userId);
}

/**
 * Start subscription flow — open Stripe payment sheet.
 * Requires backend to create subscription and return client secret or session URL.
 */
export async function startSubscriptionFlow(
  _userId: string,
  _plan: 'monthly' | 'yearly'
): Promise<{ success: boolean; error?: string }> {
  // Alpha: Simulate success; replace with Stripe + Edge Function
  return { success: true };
}
