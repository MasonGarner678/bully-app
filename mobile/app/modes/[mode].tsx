import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/shared/ui/buttons';
import { BullyMessageCard } from '@/shared/ui/cards';
import { theme } from '@/shared/theme/theme';
import { getModeById } from '@/shared/data/modes';
import { setSelectedModeId } from '@/shared/services/storage';
import type { ModeId } from '@/shared/data/modes';
import { getBullyMessageForDay } from '@/shared/services/bullyEngine';
import { useTodayTasks } from '@/features/dashboard/hooks/useTodayTasks';
import { useStreak } from '@/features/streaks/hooks/useStreak';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { checkSubscription } from '@/features/plus/services/plusService';

const { colors, spacing, borderRadius, typography } = theme;

const PLUS_ONLY_MODES: ModeId[] = ['discipline', 'confidence'];

const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

export default function ModeDetailScreen() {
  const { palette } = useAppearance();
  const { mode: modeParam } = useLocalSearchParams<{ mode: string }>();
  const router = useRouter();
  const modeId = (modeParam ?? 'gym') as ModeId;
  const { streak } = useStreak();
  const { summary } = useTodayTasks(modeId);
  const mode = getModeById(modeId);
  const [plusGateReady, setPlusGateReady] = useState(!PLUS_ONLY_MODES.includes(modeId));

  useEffect(() => {
    if (!PLUS_ONLY_MODES.includes(modeId)) {
      setPlusGateReady(true);
      return;
    }
    let cancelled = false;
    void checkSubscription().then((s) => {
      if (cancelled) return;
      if (!s.isPlus) {
        router.replace('/plus?trigger=modes');
        return;
      }
      setPlusGateReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [modeId, router]);

  if (!plusGateReady) {
    return (
      <View style={[styles.container, { backgroundColor: palette.background, justifyContent: 'center' }]}>
        <ActivityIndicator color={palette.tabActive} />
      </View>
    );
  }

  if (!mode) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mode not found</Text>
        <PrimaryButton title="Back to modes" onPress={() => router.back()} />
      </View>
    );
  }

  const iconName = ICON_MAP[mode.icon] ?? 'circle';

  const sampleBully = getBullyMessageForDay({
    modeId,
    intensity: 'medium',
    currentStreak: streak.current,
    completedToday: summary.completed,
    totalToday: summary.total,
  });

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <Pressable style={styles.backRow} onPress={() => router.back()}>
        <MaterialIcons name="arrow-back" size={24} color={palette.text} />
        <Text style={[styles.backText, { color: palette.text }]}>Back</Text>
      </Pressable>

      <View style={[styles.hero, { borderLeftColor: mode.color }]}>
        <View style={[styles.iconWrap, { backgroundColor: mode.color + '20' }]}>
          <MaterialIcons name={iconName} size={32} color={mode.color} />
        </View>
        <Text style={[styles.modeTitle, { color: palette.text }]}>{mode.title}</Text>
        <Text style={[styles.modeShort, { color: palette.textSecondary }]}>{mode.shortDescription}</Text>
      </View>

      <Text style={[styles.body, { color: palette.textSecondary }]}>{mode.description}</Text>

      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>SAMPLE GOALS</Text>
        {mode.sampleGoals.map((goal, i) => (
          <View key={i} style={styles.goalRow}>
            <View style={[styles.bullet, { backgroundColor: mode.color }]} />
            <Text style={[styles.goalText, { color: palette.text }]}>{goal}</Text>
          </View>
        ))}
      </View>

      <BullyMessageCard
        message={sampleBully.message}
        accentColor={mode.color}
        surfaceColor={palette.surfaceElevated}
        textColor={palette.text}
        style={styles.bullyCard}
      />

      <PrimaryButton
        title="Set as focus mode"
        onPress={async () => {
          await setSelectedModeId(modeId);
          router.back();
        }}
        style={styles.cta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.section,
    gap: spacing.sm,
  },
  backText: { ...typography.bodyStrong },
  hero: {
    borderLeftWidth: 4,
    paddingLeft: spacing.lg,
    marginBottom: spacing.section,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  modeTitle: { ...typography.h1 },
  title: { ...typography.h1, color: colors.text },
  modeShort: {
    ...typography.body,
    marginTop: spacing.xs,
  },
  body: {
    ...typography.body,
    marginBottom: spacing.section,
    lineHeight: 24,
  },
  section: { marginBottom: spacing.section },
  sectionLabel: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  bullet: { width: 6, height: 6, borderRadius: 3 },
  goalText: { ...typography.body },
  bullyCard: { marginBottom: spacing.section },
  cta: {},
});
