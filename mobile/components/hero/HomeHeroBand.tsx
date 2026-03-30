import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';

const { spacing, borderRadius, typography } = theme;

export type HomeHeroBandProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onPressMode: () => void;
  modeTitle: string;
  modeIconName: React.ComponentProps<typeof MaterialIcons>['name'];
  sloganLine: string;
  dateLabel: string;
  /** Gym: today's plan name */
  focusLine?: string;
  /** Gym: open exercise library from hero */
  onGymExerciseSearch?: () => void;
  streakSlot: React.ReactNode;
};

/**
 * Shared hero structure: Bully + mode + theme toggle, slogan, streak strip.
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
  sloganLine,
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
      <Text style={[styles.slogan, { color: accentColor }]} numberOfLines={2}>
        {sloganLine}
      </Text>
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
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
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
  },
  heroDate: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  slogan: {
    ...typography.body,
    fontWeight: '600',
    lineHeight: 22,
    minHeight: 44,
  },
  focusLine: {
    ...typography.captionStrong,
    marginTop: -spacing.xs,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  modePillLabel: {
    ...typography.captionStrong,
  },
  themeBtn: {
    padding: spacing.xs,
    borderRadius: borderRadius.full,
  },
  pressed: { opacity: 0.88 },
});
