import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getPrimaryCardShadow } from '@/shared/theme/cardElevation';
import type { StudyMission } from '@/features/student/services/studentStudyMission';

const { spacing, borderRadius, typography } = theme;

type Props = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  mission: StudyMission;
  onPressCta: (mission: StudyMission) => void;
};

export function StudentStudyMissionCard({ palette, accentColor, isDark, mission, onPressCta }: Props) {
  const lift = getPrimaryCardShadow(isDark);
  const onAccent = '#fafafa';

  return (
    <View style={[styles.shell, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }, lift]}>
      <View style={styles.kickerRow}>
        <Text style={[styles.kicker, { color: accentColor }]}>TODAY&apos;S STUDY MISSION</Text>
        <View style={[styles.streakPill, { borderColor: `${accentColor}55` }]}>
          <MaterialIcons
            name={mission.streakPreserving ? 'local-fire-department' : 'priority-high'}
            size={14}
            color={accentColor}
          />
          <Text style={[styles.streakPillText, { color: palette.textSecondary }]}>
            {mission.streakPreserving ? 'Streak-safe' : 'Urgent'}
          </Text>
        </View>
      </View>
      {mission.subjectLabel ? (
        <Text style={[styles.subject, { color: palette.textMuted }]} numberOfLines={1}>
          {mission.subjectLabel}
        </Text>
      ) : null}
      <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
        {mission.title}
      </Text>
      <Text style={[styles.subtitle, { color: palette.textSecondary }]} numberOfLines={2}>
        {mission.subtitle}
      </Text>
      <Text style={[styles.why, { color: palette.textMuted }]} numberOfLines={3}>
        {mission.urgency}
      </Text>
      <Text style={[styles.est, { color: accentColor }]}>~{mission.estMinutes} min focus</Text>
      <Pressable
        onPress={() => onPressCta(mission)}
        style={({ pressed }) => [
          styles.cta,
          { backgroundColor: accentColor, opacity: pressed ? 0.92 : 1 },
        ]}
      >
        <MaterialIcons name="play-circle-fill" size={22} color={onAccent} />
        <Text style={[styles.ctaLabel, { color: onAccent }]}>{mission.ctaLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: borderRadius.xxl,
    borderWidth: 1,
    padding: spacing.cardPad,
    gap: spacing.sm,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  kicker: {
    ...typography.label,
    letterSpacing: 1.1,
    fontSize: 11,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  streakPillText: {
    ...typography.captionStrong,
    fontSize: 11,
  },
  subject: {
    ...typography.captionStrong,
    marginTop: 2,
  },
  title: {
    ...typography.h2,
    marginTop: spacing.xs,
  },
  subtitle: {
    ...typography.body,
  },
  why: {
    ...typography.caption,
    lineHeight: 18,
  },
  est: {
    ...typography.captionStrong,
  },
  cta: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: borderRadius.xl,
  },
  ctaLabel: {
    ...typography.bodyStrong,
    fontSize: 16,
  },
});
