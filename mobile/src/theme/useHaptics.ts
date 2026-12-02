import * as Haptics from 'expo-haptics';
import { useCallback, useMemo } from 'react';
import { Platform } from 'react-native';
import { logger } from '@/shared/services/logger';

function runIfSupported(fn: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  void fn().catch((error) => logger.debug('useHaptics.runIfSupported', error));
}

export function useHaptics() {
  const light = useCallback(() => {
    runIfSupported(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
  }, []);

  const medium = useCallback(() => {
    runIfSupported(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
  }, []);

  const heavy = useCallback(() => {
    runIfSupported(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
  }, []);

  const success = useCallback(() => {
    runIfSupported(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  }, []);

  const warning = useCallback(() => {
    runIfSupported(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
  }, []);

  const error = useCallback(() => {
    runIfSupported(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
  }, []);

  const selection = useCallback(() => {
    runIfSupported(() => Haptics.selectionAsync());
  }, []);

  return useMemo(
    () => ({ light, medium, heavy, success, warning, error, selection }),
    [light, medium, heavy, success, warning, error, selection]
  );
}
