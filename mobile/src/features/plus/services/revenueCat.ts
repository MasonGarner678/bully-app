/**
 * RevenueCat wrapper: App Store / Play Billing subscriptions for Bully Plus.
 *
 * - Configured with the Supabase user id as RevenueCat's appUserID, so the
 *   revenuecat-webhook edge function can write `entitlements` for that user.
 * - Public SDK keys only (EXPO_PUBLIC_REVENUECAT_IOS_KEY / _ANDROID_KEY). Never put the
 *   RevenueCat secret API key or webhook secret in the app.
 * - Real purchases need a development/production build and store products set up in
 *   RevenueCat; Expo Go and missing keys simply report "unavailable".
 */

import { Platform } from 'react-native';
import Purchases, {
  LOG_LEVEL,
  type CustomerInfo,
  type PurchasesPackage,
} from 'react-native-purchases';
import { logger } from '@/shared/services/logger';

/** Entitlement identifier configured in the RevenueCat dashboard. */
export const PLUS_ENTITLEMENT_ID = 'plus';

let configuredFor: string | null = null;

function apiKey(): string | null {
  const key =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
      : Platform.OS === 'android'
        ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY
        : undefined;
  return key ? key : null;
}

export function isPurchasesAvailable(): boolean {
  return configuredFor !== null;
}

/** Configure (or switch user) once a Supabase user id exists. Safe to call repeatedly. */
export async function configurePurchases(userId: string): Promise<void> {
  const key = apiKey();
  if (!key) return;
  try {
    if (configuredFor === null) {
      if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN);
      Purchases.configure({ apiKey: key, appUserID: userId });
    } else if (configuredFor !== userId) {
      await Purchases.logIn(userId);
    }
    configuredFor = userId;
  } catch (error) {
    logger.warn('revenueCat.configure', error);
  }
}

export function hasPlusEntitlement(info: CustomerInfo): boolean {
  return info.entitlements.active[PLUS_ENTITLEMENT_ID] !== undefined;
}

export type RcPlusState = { isPlus: boolean; plan: 'none' | 'monthly' | 'yearly'; renewsAt: string | null };

export function toRcPlusState(info: CustomerInfo): RcPlusState {
  const ent = info.entitlements.active[PLUS_ENTITLEMENT_ID];
  if (!ent) return { isPlus: false, plan: 'none', renewsAt: null };
  const id = ent.productIdentifier.toLowerCase();
  const plan = id.includes('year') || id.includes('annual') ? 'yearly' : 'monthly';
  return { isPlus: true, plan, renewsAt: ent.expirationDate ?? null };
}

/** Customer info from RevenueCat, or null when purchases aren't available. */
export async function getRcPlusState(): Promise<RcPlusState | null> {
  if (!isPurchasesAvailable()) return null;
  return toRcPlusState(await Purchases.getCustomerInfo());
}

export async function getPlusPackages(): Promise<PurchasesPackage[]> {
  if (!isPurchasesAvailable()) return [];
  const offerings = await Purchases.getOfferings();
  return offerings.current?.availablePackages ?? [];
}

export type PurchaseOutcome = 'purchased' | 'cancelled' | 'failed';

export async function purchasePlusPackage(pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return hasPlusEntitlement(customerInfo) ? 'purchased' : 'failed';
  } catch (error) {
    if ((error as { userCancelled?: boolean }).userCancelled) return 'cancelled';
    logger.error('revenueCat.purchase', error);
    return 'failed';
  }
}

export async function restorePlusPurchases(): Promise<boolean> {
  try {
    return hasPlusEntitlement(await Purchases.restorePurchases());
  } catch (error) {
    logger.error('revenueCat.restore', error);
    return false;
  }
}
