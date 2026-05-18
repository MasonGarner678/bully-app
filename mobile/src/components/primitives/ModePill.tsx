/**
 * ModePill — selectable accent chip for student / finance / gym.
 *
 * Accepts legacy mode ids ("school" => student, "money" => finance).
 *
 * Example:
 *   <ModePill mode="finance" selected onPress={() => setMode('finance')} />
 */
import React, { useCallback, useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { modeAccents, useHaptics, useTheme, type AppMode } from '@/theme';

export type ModePillInput = AppMode | 'school' | 'money';

export type ModePillProps = {
  mode: ModePillInput;
  label?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: PressableProps['onPress'];
  iconLeft?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const LEGACY_MAP: Record<string, AppMode> = {
  school: 'student',
  money: 'finance',
};

const DEFAULT_LABELS: Record<AppMode, string> = {
  student: 'Student',
  finance: 'Finance',
  gym: 'Gym',
};

function resolveMode(input: ModePillInput): AppMode {
  if (input === 'student' || input === 'finance' || input === 'gym') return input;
  return LEGACY_MAP[input] ?? 'student';
}

export function ModePill({
  mode,
  label,
  selected = false,
  disabled = false,
  onPress,
  iconLeft,
  style,
  testID,
}: ModePillProps) {
  const theme = useTheme();
  const haptics = useHaptics();
  const appMode = useMemo(() => resolveMode(mode), [mode]);
  const accent = modeAccents[appMode];
  const resolvedLabel = label ?? DEFAULT_LABELS[appMode];

  const handlePress = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      if (disabled) return;
      haptics.selection();
      onPress?.(e);
    },
    [disabled, haptics, onPress]
  );

  const containerStyle: ViewStyle = {
    backgroundColor: selected ? accent.primary : 'transparent',
    borderColor: selected ? accent.primary : theme.colors.border,
    borderRadius: theme.radii.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    opacity: disabled ? 0.5 : 1,
  };

  const textColor = selected ? '#ffffff' : theme.colors.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={resolvedLabel}
      onPress={handlePress}
      disabled={disabled}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        containerStyle,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      {iconLeft ? <View style={styles.icon}>{iconLeft}</View> : null}
      <Text
        style={[
          styles.label,
          {
            color: textColor,
            fontFamily: theme.fonts.sansSemiBold,
          },
        ]}
        numberOfLines={1}
      >
        {resolvedLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  pressed: {
    opacity: 0.85,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    letterSpacing: 0.2,
  },
});

export default ModePill;
