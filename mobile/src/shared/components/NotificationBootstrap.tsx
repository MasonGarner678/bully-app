import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { configureNotificationHandler, refreshNotificationSchedule } from '@/shared/services/notificationService';
import { registerExpoPushTokenWithBackend } from '@/services/notifications/pushRegistration';

/**
 * Registers notification presentation handler and reschedules when app becomes active.
 */
export function NotificationBootstrap() {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    configureNotificationHandler();
    void refreshNotificationSchedule();
    void registerExpoPushTokenWithBackend();

    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        void refreshNotificationSchedule();
        void registerExpoPushTokenWithBackend();
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, []);

  return null;
}
