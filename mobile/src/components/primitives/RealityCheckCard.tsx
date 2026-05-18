/**
 * RealityCheckCard — signature Bully card.
 *
 * Dominant card with a subtle accent gradient/glow that signals severity.
 * - severity: 'chill' (calm), 'warning' (caution), 'savage' (intense red/orange)
 * - mode: optional accent override (student/finance/gym). When omitted, follows
 *   the active theme mode.
 *
 * Example:
 *   <RealityCheckCard
 *     title="You're slipping"
 *     message="3 days off the streak. Tap to recover today."
 *     severity="warning"
 *     ctaLabel="Recover"
 *     onPressCta={() => {}}
 *   />
 */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { modeAccents, useHaptics, useThemedStyles, type AppMode } from '@/theme';

import { AppButton } from './AppButton';

export type RealityCheckSeverity = 'chill' | 'warning' | 'savage';

export type RealityCheckCardProps = {
  title: string;
  message?: string;
  severity?: RealityCheckSeverity;
  mode?: AppMode;
  eyebrow?: string;
  ctaLabel?: string;
  onPressCta?: PressableProps['onPress'];
  onPress?: PressableProps['onPress'];
  rightSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type Tone = {
  gradient: readonly [string, string, string];
  glow: string;
  badge: string;
  badgeText: string;
};

function getTone(severity: RealityCheckSeverity, mode: AppMode): Tone {
  if (severity === 'savage') {
    const a = modeAccents.gym;
    return {
      gradient: a.gradient,
      glow: a.glow,
      badge: 'rgba(239, 68, 68, 0.18)',
      badgeText: '#ef4444',
    };
  }
  if (severity === 'warning') {
    return {
      gradient: ['#f59e0b', '#f97316', '#dc2626'] as const,
      glow: 'rgba(249, 115, 22, 0.32)',
      badge: 'rgba(249, 115, 22, 0.18)',
      badgeText: '#f97316',
    };
  }
  const a = modeAccents[mode];
  return {
    gradient: a.gradient,
    glow: a.glow,
    badge: a.muted,
    badgeText: a.primary,
  };
}

const SEVERITY_LABEL: Record<RealityCheckSeverity, string> = {
  chill: 'Heads up',
  warning: 'Warning',
  savage: 'Reality check',
};

export function RealityCheckCard({
  title,
  message,
  severity = 'chill',
  mode,
  eyebrow,
  ctaLabel,
  onPressCta,
  onPress,
  rightSlot,
  style,
  testID,
}: RealityCheckCardProps) {
  const haptics = useHaptics();
  const styles = useThemedStyles((theme) => {
    const resolvedMode: AppMode = mode ?? theme.mode;
    const tone = getTone(severity, resolvedMode);

    return {
      tone,
      sheet: StyleSheet.create({
        wrapper: {
          borderRadius: theme.radii.xl,
          overflow: 'hidden',
          backgroundColor: theme.colors.card,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.borderLight,
          ...theme.elevation.lg,
        },
        glow: {
          position: 'absolute',
          top: -40,
          right: -40,
          width: 180,
          height: 180,
          borderRadius: 90,
          backgroundColor: tone.glow,
          opacity: theme.scheme === 'dark' ? 0.55 : 0.4,
        },
        accentBar: {
          height: 4,
          width: '100%',
        },
        body: {
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.lg,
          paddingBottom: theme.spacing.md,
          gap: theme.spacing.sm,
        },
        headerRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        },
        eyebrowRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
        },
        badge: {
          alignSelf: 'flex-start',
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: theme.radii.full,
          backgroundColor: tone.badge,
        },
        badgeText: {
          ...theme.typography.label,
          color: tone.badgeText,
        },
        eyebrowText: {
          ...theme.typography.label,
          color: theme.colors.textMuted,
        },
        title: {
          ...theme.typography.h1,
          color: theme.colors.text,
        },
        message: {
          ...theme.typography.body,
          color: theme.colors.textSecondary,
        },
        ctaRow: {
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.lg,
          paddingTop: theme.spacing.xs,
        },
        rightSlot: {
          marginLeft: theme.spacing.sm,
        },
        pressed: {
          opacity: 0.94,
        },
      }),
    };
  });

  const handlePress = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      if (!onPress) return;
      if (severity === 'savage') haptics.heavy();
      else if (severity === 'warning') haptics.warning();
      else haptics.light();
      onPress(e);
    },
    [onPress, severity, haptics]
  );

  const inner = (
    <>
      <LinearGradient
        colors={styles.tone.gradient as unknown as readonly [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.sheet.accentBar}
      />
      <View pointerEvents="none" style={styles.sheet.glow} />
      <View style={styles.sheet.body}>
        <View style={styles.sheet.headerRow}>
          <View style={styles.sheet.eyebrowRow}>
            <View style={styles.sheet.badge}>
              <Text style={styles.sheet.badgeText}>
                {eyebrow ?? SEVERITY_LABEL[severity]}
              </Text>
            </View>
          </View>
          {rightSlot ? <View style={styles.sheet.rightSlot}>{rightSlot}</View> : null}
        </View>
        <Text style={styles.sheet.title} numberOfLines={3}>
          {title}
        </Text>
        {message ? (
          <Text style={styles.sheet.message}>
            {message}
          </Text>
        ) : null}
      </View>
      {ctaLabel ? (
        <View style={styles.sheet.ctaRow}>
          <AppButton
            variant={severity === 'savage' ? 'danger' : 'primary'}
            size="md"
            onPress={onPressCta}
            hapticStrength={severity === 'savage' ? 'heavy' : 'medium'}
            fullWidth
          >
            {ctaLabel}
          </AppButton>
        </View>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={handlePress}
        testID={testID}
        style={({ pressed }) => [styles.sheet.wrapper, pressed && styles.sheet.pressed, style]}
      >
        {inner}
      </Pressable>
    );
  }

  return (
    <View style={[styles.sheet.wrapper, style]} testID={testID}>
      {inner}
    </View>
  );
}

export default RealityCheckCard;
