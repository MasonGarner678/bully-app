/**
 * Gate screen: branded loading while checking onboarding, then redirect to onboarding or tabs.
 */

import { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { getOnboardingDone } from '@/shared/services/storage';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, typography } = theme;

export default function GateScreen() {
  const router = useRouter();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    let cancelled = false;
    getOnboardingDone()
      .then((done) => {
        if (cancelled) return;
        if (done) {
          router.replace('/(tabs)');
        } else {
          router.replace('/onboarding');
        }
      })
      .catch(() => {
        if (!cancelled) router.replace('/(tabs)');
      });
    return () => { cancelled = true; };
  }, [router]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bully</Text>
      <Text style={styles.slogan}>
        When motivation fails,{'\n'}discipline won&apos;t.
      </Text>
      <ActivityIndicator
        size="small"
        color={colors.textMuted}
        style={styles.spinner}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  title: {
    ...typography.hero,
    color: colors.text,
    marginBottom: spacing.md,
  },
  slogan: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  spinner: {
    marginTop: spacing.lg,
  },
});
