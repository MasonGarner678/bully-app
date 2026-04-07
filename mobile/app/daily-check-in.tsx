import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/shared/ui/buttons';
import { getModeById } from '@/shared/data/modes';
import { theme } from '@/shared/theme/theme';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { recordGlobalCheckIn } from '@/features/streaks/services/discipline';
import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { colors, spacing, borderRadius, typography } = theme;

const LINES = [
  'Accountability logged. Now execute.',
  "You're on the record. Make the day match.",
  'Check-in done. The rest is behavior.',
];

function pickLine(): string {
  return LINES[Math.floor(Math.random() * LINES.length)] ?? LINES[0];
}

export default function DailyCheckInScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { selectedModeId } = useStoredPreferences();
  const mode = getModeById(selectedModeId ?? undefined);
  const accent = mode?.primaryColor ?? mode?.color ?? colors.accent;

  const [done, setDone] = useState(false);
  const [line, setLine] = useState<string | null>(null);

  const onCheckIn = useCallback(async () => {
    await recordGlobalCheckIn(getTodayDateStr());
    setLine(pickLine());
    setDone(true);
  }, []);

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
          One tap. You&apos;re not hiding from the day — you&apos;re claiming it. Your discipline score
          tracks this.
        </Text>

        {!done ? (
          <PrimaryButton
            title="Check in"
            onPress={onCheckIn}
            style={{ ...styles.btn, backgroundColor: accent }}
          />
        ) : (
          <View style={[styles.card, { borderLeftColor: accent, backgroundColor: palette.surfaceElevated }]}>
            <Text style={[styles.label, { color: accent }]}>BULLY</Text>
            <Text style={[styles.message, { color: palette.text }]}>{line}</Text>
            <PrimaryButton
              title="Back to work"
              onPress={() => router.back()}
              style={{ ...styles.btn, backgroundColor: accent }}
            />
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
