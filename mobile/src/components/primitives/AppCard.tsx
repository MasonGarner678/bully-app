/**
 * AppCard — themed surface container.
 *
 * Variants: default | elevated | glass | accent
 * Optional title/subtitle header, rightSlot, and pressable behavior.
 *
 * Example:
 *   <AppCard variant="elevated" title="Today" subtitle="Discipline">
 *     <Text>…</Text>
 *   </AppCard>
 */
import React, { useCallback } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { useHaptics, useThemedStyles } from '@/theme';

export type AppCardVariant = 'default' | 'elevated' | 'glass' | 'accent';

export type AppCardProps = {
  children?: React.ReactNode;
  variant?: AppCardVariant;
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  onPress?: PressableProps['onPress'];
  disabled?: boolean;
  haptic?: boolean;
  padding?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  subtitleStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
};

export function AppCard({
  children,
  variant = 'default',
  title,
  subtitle,
  rightSlot,
  onPress,
  disabled,
  haptic = true,
  padding,
  style,
  contentStyle,
  titleStyle,
  subtitleStyle,
  accessibilityLabel,
  testID,
}: AppCardProps) {
  const haptics = useHaptics();
  const styles = useThemedStyles((theme) => {
    const pad = padding ?? theme.spacing.cardPad;

    const variantStyle: ViewStyle = (() => {
      switch (variant) {
        case 'elevated':
          return {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.borderLight,
            borderWidth: StyleSheet.hairlineWidth,
            ...theme.elevation.md,
          };
        case 'glass':
          return {
            backgroundColor:
              theme.scheme === 'dark'
                ? 'rgba(24,24,30,0.55)'
                : 'rgba(255,255,255,0.65)',
            borderColor: theme.colors.borderLight,
            borderWidth: StyleSheet.hairlineWidth,
            ...theme.elevation.sm,
          };
        case 'accent':
          return {
            backgroundColor: theme.colors.accentMuted,
            borderColor: theme.colors.accent,
            borderWidth: StyleSheet.hairlineWidth,
          };
        case 'default':
        default:
          return {
            backgroundColor: theme.colors.surfaceElevated,
            borderColor: theme.colors.border,
            borderWidth: StyleSheet.hairlineWidth,
          };
      }
    })();

    return StyleSheet.create({
      container: {
        borderRadius: theme.radii.xl,
        padding: pad,
        overflow: 'hidden',
        ...variantStyle,
      },
      header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: title || subtitle ? theme.spacing.sm : 0,
        gap: theme.spacing.sm,
      },
      headerText: {
        flex: 1,
      },
      title: {
        ...theme.typography.h3,
        color: variant === 'accent' ? theme.colors.accent : theme.colors.text,
      },
      subtitle: {
        ...theme.typography.caption,
        color: theme.colors.textSecondary,
        marginTop: 2,
      },
      pressed: {
        opacity: 0.85,
        transform: [{ scale: 0.99 }],
      },
    });
  });

  const handlePress = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      if (disabled) return;
      if (haptic) haptics.light();
      onPress?.(e);
    },
    [disabled, haptic, haptics, onPress]
  );

  const header =
    title || subtitle || rightSlot ? (
      <View style={styles.header}>
        <View style={styles.headerText}>
          {title ? <Text style={[styles.title, titleStyle]}>{title}</Text> : null}
          {subtitle ? <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text> : null}
        </View>
        {rightSlot ? <View>{rightSlot}</View> : null}
      </View>
    ) : null;

  const content = (
    <View style={contentStyle}>
      {header}
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        testID={testID}
        style={({ pressed }) => [styles.container, pressed && styles.pressed, style]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      style={[styles.container, style]}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {content}
    </View>
  );
}

export default AppCard;
