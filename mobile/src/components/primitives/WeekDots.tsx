/**
 * WeekDots — 7-day completion dots.
 *
 * Accepts either an array of booleans or a sparse list of completed day
 * indices (0=Sun..6=Sat by default; override with `startDay`).
 *
 * Example:
 *   <WeekDots completed={[true, true, false, true, true, false, false]} />
 *   <WeekDots completed={[0, 1, 3, 4]} />
 */
import React, { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

export type WeekDotsProps = {
  completed?: boolean[] | number[];
  size?: number;
  gap?: number;
  showLabels?: boolean;
  /** Index (0-6) of the leftmost day in the week. Default 1 (Mon-first). */
  startDay?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Highlight today by index in the rendered row. */
  todayIndex?: number;
  accentColor?: string;
  trackColor?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function normalizeCompleted(input?: boolean[] | number[]): boolean[] {
  if (!input || input.length === 0) return Array.from({ length: 7 }, () => false);
  if (typeof input[0] === 'boolean') {
    const arr = input as boolean[];
    if (arr.length >= 7) return arr.slice(0, 7);
    return [...arr, ...Array.from({ length: 7 - arr.length }, () => false)];
  }
  const indices = new Set(input as number[]);
  return Array.from({ length: 7 }, (_, i) => indices.has(i));
}

export function WeekDots({
  completed,
  size = 14,
  gap = 8,
  showLabels = true,
  startDay = 1,
  todayIndex,
  accentColor,
  trackColor,
  style,
  testID,
}: WeekDotsProps) {
  const theme = useTheme();
  const flags = useMemo(() => normalizeCompleted(completed), [completed]);
  const resolvedAccent = accentColor ?? theme.colors.accent;
  const resolvedTrack = trackColor ?? theme.colors.border;

  const orderedLetters = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < 7; i++) {
      arr.push(DAY_LETTERS[(startDay + i) % 7] ?? '');
    }
    return arr;
  }, [startDay]);

  return (
    <View style={[styles.container, { gap }, style]} testID={testID}>
      {flags.map((done, i) => {
        const isToday = typeof todayIndex === 'number' && todayIndex === i;
        return (
          <View key={i} style={styles.col}>
            <View
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: done ? resolvedAccent : 'transparent',
                borderColor: done ? resolvedAccent : resolvedTrack,
                borderWidth: StyleSheet.hairlineWidth * 2,
                opacity: done ? 1 : 0.85,
                ...(isToday
                  ? {
                      shadowColor: resolvedAccent,
                      shadowOpacity: 0.6,
                      shadowRadius: 6,
                      shadowOffset: { width: 0, height: 0 },
                      elevation: 2,
                      transform: [{ scale: 1.15 }],
                    }
                  : null),
              }}
            />
            {showLabels ? (
              <Text
                style={{
                  ...theme.typography.label,
                  fontSize: 10,
                  marginTop: 6,
                  color: isToday ? theme.colors.text : theme.colors.textMuted,
                }}
              >
                {orderedLetters[i]}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  col: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default WeekDots;
