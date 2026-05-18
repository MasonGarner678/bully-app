/**
 * Finance daily check-in — logs global check-in + finance activity.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard } from '@/components/primitives';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { useFinance } from '@/features/finance/hooks/useFinance';
import {
  hasGlobalCheckInForDate,
  recordGlobalCheckIn,
} from '@/features/streaks/services/discipline';
import { getModeById } from '@/shared/data/modes';
import { useTheme } from '@/theme';

const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function FinanceCheckInScreen() {
  const router = useRouter();
  const theme = useTheme();
  const today = getTodayDateStr();
  const { recordFinanceActivity } = useFinance();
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
      await recordFinanceActivity();
      setCheckedIn(true);
      router.back();
    } finally {
      setSubmitting(false);
    }
  }, [recordFinanceActivity, router, today]);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.colors.background }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
        </Pressable>
        <Text style={[theme.typography.h2, { color: theme.colors.text, flex: 1 }]}>
          Money check-in
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : (
        <View style={styles.body}>
          <AppCard variant="elevated">
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
              {checkedIn ? 'Already checked in today.' : 'Face the numbers.'}
            </Text>
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary, marginTop: 8 },
              ]}
            >
              {checkedIn
                ? 'You logged in. Now log expenses before the story writes itself.'
                : 'Daily money check-in counts toward discipline and your finance streak.'}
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
                Check in
              </AppButton>
            ) : (
              <AppButton
                variant="secondary"
                size="md"
                fullWidth
                onPress={() => router.back()}
                style={styles.cta}
              >
                Done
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
