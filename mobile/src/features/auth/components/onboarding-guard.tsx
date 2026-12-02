/**
 * Protects onboarding routes: if user has already completed onboarding, redirect to tabs.
 * Prevents accidentally re-entering onboarding (e.g. via deep link or back navigation).
 */

import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { getOnboardingDone } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';
import { theme } from '@/shared/theme/theme';

const { colors } = theme;

type Props = { children: React.ReactNode };

export function OnboardingGuard({ children }: Props) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    getOnboardingDone().then((done) => {
      if (cancelled) return;
      if (done) {
        router.replace('/(tabs)');
      } else {
        setAllowed(true);
      }
    }).catch((error) => {
      logger.warn('onboardingGuard.getOnboardingDone', error);
      if (cancelled) return;
      setAllowed(true);
    });
    return () => { cancelled = true; };
  }, [router]);

  if (allowed !== true) {
    return <View style={styles.block} />;
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  block: { flex: 1, backgroundColor: colors.background },
});
