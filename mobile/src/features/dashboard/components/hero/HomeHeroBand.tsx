import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { RealityCheckMessage } from '@/features/dashboard/components/RealityCheckMessage';

const { spacing, borderRadius, typography } = theme;

export type HomeHeroBandProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onPressMode: () => void;
  modeTitle: string;
  modeIconName: React.ComponentProps<typeof MaterialIcons>['name'];
  /** Shown when `realitySlot` is not provided. */
  realityMessage: string;
  /** When set (e.g. finance rotating pool), replaces default Reality Check text. */
  realitySlot?: React.ReactNode;
  /** Optional block directly under Reality Check (e.g. finance budget summary). */
  postRealitySlot?: React.ReactNode;
  dateLabel: string;
  /** Gym: today's plan name */
  focusLine?: string;
  /** Gym: open exercise library from hero */
  onGymExerciseSearch?: () => void;
  streakSlot: React.ReactNode;
};

/**
 * Shared hero structure: Bully + mode + theme toggle, Reality Check line, streak strip.
 * Matches Student/Money hierarchy; works for Gym and default modes too.
 */
export function HomeHeroBand({
  palette,
  accentColor,
  isDark,
  onToggleTheme,
  onPressMode,
  modeTitle,
  modeIconName,
  realityMessage,
  realitySlot,
  postRealitySlot,
  dateLabel,
  focusLine,
  onGymExerciseSearch,
  streakSlot,
}: HomeHeroBandProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.bullyCol}>
          <Text style={[styles.bullyTitle, { color: palette.text }]}>Bully</Text>
          <Text style={[styles.heroDate, { color: palette.textMuted }]}>{dateLabel}</Text>
        </View>
        <View style={styles.rightCol}>
          <Pressable
            onPress={onPressMode}
            style={({ pressed }) => [
              styles.modePill,
              { borderColor: accentColor, backgroundColor: palette.card },
              pressed && styles.pressed,
              pressed && styles.pressedScale,
            ]}
          >
            <MaterialIcons name={modeIconName} size={16} color={accentColor} />
            <Text style={[styles.modePillLabel, { color: accentColor }]}>{modeTitle}</Text>
            <MaterialIcons name="expand-more" size={16} color={accentColor} />
          </Pressable>
          {onGymExerciseSearch ? (
            <Pressable
              onPress={onGymExerciseSearch}
              hitSlop={12}
              style={({ pressed }) => [styles.themeBtn, pressed && styles.pressed]}
              accessibilityLabel="Search exercises"
            >
              <MaterialIcons name="search" size={22} color={accentColor} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onToggleTheme}
            hitSlop={12}
            style={({ pressed }) => [styles.themeBtn, pressed && styles.pressed]}
            accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <MaterialIcons
              name={isDark ? 'wb-sunny' : 'brightness-3'}
              size={20}
              color={palette.textSecondary}
            />
          </Pressable>
        </View>
      </View>
      {realitySlot ?? <RealityCheckMessage message={realityMessage} accentColor={accentColor} />}
      {postRealitySlot}
      {focusLine ? (
        <Text style={[styles.focusLine, { color: accentColor }]} numberOfLines={2}>
          {focusLine}
        </Text>
      ) : null}
      {streakSlot}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  bullyCol: { flex: 1, minWidth: 0 },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 0,
  },
  bullyTitle: {
    ...typography.hero,
    letterSpacing: -1,
  },
  heroDate: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  focusLine: {
    ...typography.captionStrong,
    marginTop: -spacing.xs,
  },
  streakSurface: {
    borderRadius: borderRadius.lg,
    borderWidth: Platform.OS === 'ios' ? StyleSheet.hairlineWidth : 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
  },
  modePillLabel: {
    ...typography.captionStrong,
  },
  themeBtn: {
    padding: spacing.xs,
    borderRadius: borderRadius.full,
  },
  pressed: { opacity: 0.88 },
  pressedScale: { transform: [{ scale: 0.98 }] },
});
