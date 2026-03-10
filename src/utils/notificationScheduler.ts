import * as Notifications from 'expo-notifications';
import { registerForPushNotificationsAsync, scheduleDailyReminder } from '@/services/notificationService';

const DAILY_INSULT_HOUR = 8;
const DAILY_INSULT_MINUTE = 0;

/**
 * Initialize notification scheduling based on user preferences.
 * Call after login when notifications_enabled is true.
 */
export async function scheduleNotifications(enabled: boolean): Promise<string | null> {
  if (!enabled) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return null;
  }
  return scheduleDailyReminder(DAILY_INSULT_HOUR, DAILY_INSULT_MINUTE);
}

/**
 * Request permission and get push token for server-sent notifications.
 */
export async function requestNotificationPermissionAndToken(): Promise<string | null> {
  return registerForPushNotificationsAsync();
}
