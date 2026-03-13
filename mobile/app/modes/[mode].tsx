import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/components/buttons';
import { BullyMessageCard } from '@/components/cards';
import { theme } from '@/lib/theme';
import { getModeById } from '@/data/modes';
import { setSelectedModeId } from '@/lib/storage';
import type { ModeId } from '@/data/modes';
import { getBullyMessageForDay } from '@/lib/bullyEngine';
import { useTodayTasks } from '@/hooks/useTodayTasks';
import { useStreak } from '@/hooks/useStreak';

const { colors, spacing, borderRadius, typography } = theme;

const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

export default function ModeDetailScreen() {
  const { mode: modeParam } = useLocalSearchParams<{ mode: string }>();
  const router = useRouter();
  const modeId = (modeParam ?? 'gym') as ModeId;
  const { streak } = useStreak();
  const { summary } = useTodayTasks(modeId);
  const mode = getModeById(modeId);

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
    <View style={styles.container}>
      <Pressable style={styles.backRow} onPress={() => router.back()}>
        <MaterialIcons name="arrow-back" size={24} color={colors.text} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={[styles.hero, { borderLeftColor: mode.color }]}>
        <View style={[styles.iconWrap, { backgroundColor: mode.color + '20' }]}>
          <MaterialIcons name={iconName} size={32} color={mode.color} />
        </View>
        <Text style={styles.modeTitle}>{mode.title}</Text>
        <Text style={styles.modeShort}>{mode.shortDescription}</Text>
      </View>

      <Text style={styles.body}>{mode.description}</Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>SAMPLE GOALS</Text>
        {mode.sampleGoals.map((goal, i) => (
          <View key={i} style={styles.goalRow}>
            <View style={[styles.bullet, { backgroundColor: mode.color }]} />
            <Text style={styles.goalText}>{goal}</Text>
          </View>
        ))}
      </View>

      <BullyMessageCard
        message={sampleBully.message}
        accentColor={mode.color}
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
    backgroundColor: colors.background,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.section,
    gap: spacing.sm,
  },
  backText: { ...typography.bodyStrong, color: colors.text },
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
  modeTitle: { ...typography.h1, color: colors.text },
  modeShort: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.section,
    lineHeight: 24,
  },
  section: { marginBottom: spacing.section },
  sectionLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  bullet: { width: 6, height: 6, borderRadius: 3 },
  goalText: { ...typography.body, color: colors.text },
  bullyCard: { marginBottom: spacing.section },
  cta: {},
});
