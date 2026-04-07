import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/shared/ui/buttons';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { recordGlobalCheckIn } from '@/features/streaks/services/discipline';
import { FINANCE_CHECKIN_MESSAGES } from '@/features/finance/data/financeCopy';
import { getModeById } from '@/shared/data/modes';
import { theme } from '@/shared/theme/theme';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { colors, spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

function pickMessage(): string {
  const i = Math.floor(Math.random() * FINANCE_CHECKIN_MESSAGES.length);
  return FINANCE_CHECKIN_MESSAGES[i] ?? 'Checked in.';
}

export default function FinanceCheckInScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { recordFinanceActivity } = useFinance();
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const onCheckIn = useCallback(async () => {
    await recordFinanceActivity();
    await recordGlobalCheckIn(getTodayDateStr());
    setMsg(pickMessage());
    setDone(true);
  }, [recordFinanceActivity]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.close}>
          <MaterialIcons name="arrow-back" size={26} color={palette.text} />
        </Pressable>
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: palette.text }]}>Daily check-in</Text>
        <Text style={[styles.sub, { color: palette.textSecondary }]}>
          One honest look at your money counts. Tap when you&apos;ve actually shown up.
        </Text>

        {!done ? (
          <PrimaryButton title="Check in" onPress={onCheckIn} style={{ ...styles.btn, backgroundColor: ACCENT }} />
        ) : (
          <View style={[styles.card, { borderLeftColor: ACCENT, backgroundColor: palette.surfaceElevated }]}>
            <Text style={[styles.label, { color: ACCENT }]}>BULLY SAYS</Text>
            <Text style={[styles.message, { color: palette.text }]}>{msg}</Text>
            <PrimaryButton title="Done" onPress={() => router.back()} style={{ ...styles.btn, backgroundColor: ACCENT }} />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { alignItems: 'flex-end', paddingHorizontal: spacing.lg },
  close: { padding: spacing.sm },
  body: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.body, color: colors.textSecondary, marginTop: spacing.md, marginBottom: spacing.xl },
  btn: { marginTop: spacing.lg },
  card: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderLeftWidth: 5,
    marginTop: spacing.lg,
  },
  label: { ...typography.label, marginBottom: spacing.sm },
  message: { ...typography.bodyStrong, color: colors.text, lineHeight: 24, marginBottom: spacing.lg },
});
