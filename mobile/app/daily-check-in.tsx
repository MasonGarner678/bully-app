/**
 * Global daily check-in modal.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard } from '@/components/primitives';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import {
  hasGlobalCheckInForDate,
  recordGlobalCheckIn,
} from '@/features/streaks/services/discipline';
import { useTheme } from '@/theme';

export default function DailyCheckInScreen() {
  const router = useRouter();
  const theme = useTheme();
  const today = getTodayDateStr();
  const [loading, setLoading] = useState(true);
  const [checkedIn, setCheckedIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void hasGlobalCheckInForDate(today).then((done) => {
      if (!cancelled) {
        setCheckedIn(done);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [today]);

  const onCheckIn = useCallback(async () => {
    setSubmitting(true);
    try {
      await recordGlobalCheckIn(today);
      setCheckedIn(true);
      router.back();
    } finally {
      setSubmitting(false);
    }
  }, [router, today]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.colors.background }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="close" size={26} color={theme.colors.text} />
        </Pressable>
        <Text style={[theme.typography.h2, { color: theme.colors.text, flex: 1 }]}>
          Daily check-in
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.accent} />
        </View>
      ) : (
        <View style={styles.body}>
          <AppCard variant="elevated">
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
              {checkedIn ? 'Already checked in today.' : 'Show up. Log the day.'}
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary, marginTop: 8 },
              ]}
            >
              {checkedIn
                ? 'You already locked in. Don\u2019t get comfortable — finish your list.'
                : 'One tap. Streak credit. No performance theater.'}
            </Text>
            {!checkedIn ? (
              <AppButton
                variant="primary"
                size="lg"
                fullWidth
                loading={submitting}
                onPress={() => void onCheckIn()}
                style={styles.cta}
                hapticStrength="heavy"
              >
                Check in now
              </AppButton>
            ) : (
              <AppButton
                variant="secondary"
                size="md"
                fullWidth
                onPress={() => router.back()}
                style={styles.cta}
              >
                Back to home
              </AppButton>
            )}
          </AppCard>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  body: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cta: { marginTop: 16 },
});
