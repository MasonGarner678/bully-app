/**
 * Gate screen: runs on app launch, checks onboarding, redirects to onboarding or tabs.
 * Renders nothing visible (same background as splash) and hides splash only when redirecting to avoid flicker.
 */

import { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { getOnboardingDone } from '@/lib/storage';
import { theme } from '@/lib/theme';

const { colors } = theme;

export default function GateScreen() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    getOnboardingDone()
      .then((done) => {
        if (cancelled) return;
        SplashScreen.hideAsync();
        if (done) {
          router.replace('/(tabs)');
        } else {
          router.replace('/onboarding');
        }
      })
      .catch(() => {
        if (!cancelled) {
          SplashScreen.hideAsync();
          router.replace('/(tabs)');
        }
      });
    return () => { cancelled = true; };
  }, [router]);

  return <View style={styles.container} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
