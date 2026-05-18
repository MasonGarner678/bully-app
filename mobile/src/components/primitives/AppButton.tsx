/**
 * AppButton — themed Bully primitive button.
 *
 * Variants: primary | secondary | ghost | danger
 * Sizes:    sm | md | lg
 * Supports loading, disabled, leading/trailing icons and haptic press.
 *
 * Example:
 *   <AppButton variant="primary" size="md" onPress={() => {}}>Continue</AppButton>
 */
import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { useHaptics, useTheme, type ResolvedTheme } from '@/theme';

export type AppButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AppButtonSize = 'sm' | 'md' | 'lg';

export type AppButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  children?: React.ReactNode;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  loading?: boolean;
  disabled?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
  hapticStrength?: 'light' | 'medium' | 'heavy' | 'selection' | 'none';
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

type Tone = {
  bg: string;
  bgPressed: string;
  border: string;
  fg: string;
};

function getTone(theme: ResolvedTheme, variant: AppButtonVariant): Tone {
  const { colors } = theme;
  switch (variant) {
    case 'primary':
      return {
        bg: colors.accent,
        bgPressed: colors.accentSecondary,
        border: colors.accent,
        fg: '#ffffff',
      };
    case 'secondary':
      return {
        bg: colors.surfaceElevated,
        bgPressed: colors.surface,
        border: colors.border,
        fg: colors.text,
      };
    case 'ghost':
      return {
        bg: 'transparent',
        bgPressed: colors.accentMuted,
        border: 'transparent',
        fg: colors.text,
      };
    case 'danger':
      return {
        bg: colors.error,
        bgPressed: colors.error,
        border: colors.error,
        fg: '#ffffff',
      };
  }
}

const SIZE_MAP: Record<
  AppButtonSize,
  { paddingV: number; paddingH: number; fontSize: number; minHeight: number; gap: number }
> = {
  sm: { paddingV: 8, paddingH: 14, fontSize: 13, minHeight: 36, gap: 6 },
  md: { paddingV: 12, paddingH: 18, fontSize: 15, minHeight: 46, gap: 8 },
  lg: { paddingV: 16, paddingH: 22, fontSize: 16, minHeight: 54, gap: 10 },
};

export function AppButton({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  fullWidth = false,
  hapticStrength = 'light',
  style,
  textStyle,
  onPress,
  ...rest
}: AppButtonProps) {
  const theme = useTheme();
  const haptics = useHaptics();
  const tone = useMemo(() => getTone(theme, variant), [theme, variant]);
  const sizing = SIZE_MAP[size];

  const isDisabled = disabled || loading;

  const handlePress = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      if (isDisabled) return;
      if (hapticStrength !== 'none') {
        haptics[hapticStrength]();
      }
      onPress?.(e);
    },
    [isDisabled, hapticStrength, haptics, onPress]
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={handlePress}
      disabled={isDisabled}
      android_ripple={
        variant === 'ghost' || variant === 'secondary'
          ? { color: theme.colors.accentMuted }
          : undefined
      }
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed && !isDisabled ? tone.bgPressed : tone.bg,
          borderColor: tone.border,
          paddingVertical: sizing.paddingV,
          paddingHorizontal: sizing.paddingH,
          minHeight: sizing.minHeight,
          borderRadius: theme.radii.lg,
          opacity: isDisabled ? 0.5 : 1,
          width: fullWidth ? '100%' : undefined,
          gap: sizing.gap,
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'secondary' || variant === 'ghost' ? theme.colors.text : '#ffffff'}
        />
      ) : (
        <>
          {iconLeft ? <View style={styles.icon}>{iconLeft}</View> : null}
          {children !== undefined && children !== null ? (
            typeof children === 'string' ? (
              <Text
                style={[
                  styles.label,
                  {
                    color: tone.fg,
                    fontSize: sizing.fontSize,
                    fontFamily: theme.fonts.sansSemiBold,
                  },
                  textStyle,
                ]}
                numberOfLines={1}
              >
                {children}
              </Text>
            ) : (
              children
            )
          ) : null}
          {iconRight ? <View style={styles.icon}>{iconRight}</View> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    letterSpacing: 0.2,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AppButton;
