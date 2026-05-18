/**
 * FocusCard — Pomodoro/focus block surface for Student mode.
 *
 * Rebuilt on `@/components/primitives` and `@/theme`. Keeps the original prop
 * contract so callers (StudentDashboardSection, home screen) do not need to
 * change. `accentColor` from legacy callers is honoured for the progress bar
 * and active border glow; the new theme provides typography, spacing, surface
 * and elevation tokens.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppButton,
  AppCard,
  ProgressBar,
} from '@/components/primitives';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  accentColor: string;
  palette: AppearancePalette;
  isDark: boolean;
  progress: number;
  timeLabel: string;
  phaseLabel: string;
  sessionsToday: number;
  isRunning: boolean;
  showCompleteBanner: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
};

export function FocusCard({
  accentColor,
  progress,
  timeLabel,
  phaseLabel,
  sessionsToday,
  isRunning,
  showCompleteBanner,
  onStart,
  onPause,
  onReset,
}: Props) {
  const theme = useTheme();
  const isFocus = phaseLabel.toLowerCase().includes('focus');

  return (
    <AppCard
      variant="elevated"
      style={[
        styles.card,
        isRunning && {
          borderColor: accentColor,
          shadowColor: accentColor,
          shadowOpacity: 0.35,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 0 },
        },
      ]}
      contentStyle={styles.content}
    >
      <View style={styles.headerRow}>
        <Text
          style={[
            theme.typography.label,
            { color: accentColor, letterSpacing: 1.4 },
          ]}
        >
          {phaseLabel.toUpperCase()}
        </Text>
        <View
          style={[
            styles.sessionsPill,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.borderLight,
            },
          ]}
        >
          <MaterialIcons
            name="bolt"
            size={12}
            color={accentColor}
          />
          <Text
            style={[
              theme.typography.captionStrong,
              { color: theme.colors.textSecondary },
            ]}
          >
            {sessionsToday} today
          </Text>
        </View>
      </View>

      <Text
        style={[
          styles.time,
          {
            color: theme.colors.text,
            fontFamily: theme.fonts.displayBold,
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {timeLabel}
      </Text>

      <ProgressBar
        value={Math.min(100, Math.max(0, progress))}
        max={100}
        color={accentColor}
        animated
        height={10}
        style={styles.progress}
      />

      {showCompleteBanner ? (
        <Text
          style={[
            theme.typography.bodyStrong,
            { color: accentColor, marginTop: theme.spacing.xs },
          ]}
        >
          Focus block complete. Take the break you earned.
        </Text>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          variant="primary"
          size="lg"
          onPress={isRunning ? onPause : onStart}
          iconLeft={
            <MaterialIcons
              name={isRunning ? 'pause' : 'play-arrow'}
              size={22}
              color="#fafafa"
            />
          }
          hapticStrength={isRunning ? 'light' : 'medium'}
          style={styles.primary}
        >
          {isRunning
            ? isFocus
              ? 'Pause focus'
              : 'Pause break'
            : isFocus
              ? 'Start focus'
              : 'Start break'}
        </AppButton>
        <AppButton
          variant="ghost"
          size="lg"
          onPress={onReset}
          iconLeft={
            <MaterialIcons
              name="replay"
              size={20}
              color={theme.colors.text}
            />
          }
          hapticStrength="selection"
        >
          Reset
        </AppButton>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 16,
  },
  content: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sessionsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  time: {
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: -1.4,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  progress: {
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  primary: {
    flex: 1,
  },
});

export default FocusCard;
