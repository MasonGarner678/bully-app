import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '@/shared/services/logger';

const ANALYTICS_KEY = '@bully/analyticsEventsV1';
const MAX_EVENTS = 200;

export type AnalyticsEvent = {
  name: string;
  at: string;
  props?: Record<string, string | number | boolean | null>;
};

export async function trackEvent(
  name: string,
  props?: Record<string, string | number | boolean | null>
): Promise<void> {
  const evt: AnalyticsEvent = { name, at: new Date().toISOString(), props };
  try {
    const raw = await AsyncStorage.getItem(ANALYTICS_KEY);
    const prev = raw ? ((JSON.parse(raw) as AnalyticsEvent[]) ?? []) : [];
    const next = [...prev, evt].slice(-MAX_EVENTS);
    await AsyncStorage.setItem(ANALYTICS_KEY, JSON.stringify(next));
  } catch (error) {
    logger.debug('analytics.trackEvent', error);
    // non-blocking telemetry
  }
}
