import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { savePushToken } from '@/services/data/userService';
import { logger } from '@/shared/services/logger';

/**
 * Registers Expo push token with Supabase when notification permission is granted.
 */
export async function registerExpoPushTokenWithBackend(): Promise<void> {
  if (Platform.OS === 'web') return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;
  try {
    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      (Constants as { easConfig?: { projectId?: string } }).easConfig?.projectId;
    const token = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    await savePushToken(token.data, Platform.OS === 'ios' ? 'ios' : 'android');
  } catch (error) {
    logger.warn('pushRegistration.registerExpoPushTokenWithBackend', error);
    // Missing project id in dev / simulator — non-fatal
  }
}
