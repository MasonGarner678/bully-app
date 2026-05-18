/**
 * HeroStat — large number/stat display with label, sublabel and trend.
 *
 * Example:
 *   <HeroStat value={86} suffix="%" label="Discipline" trend="up" trendValue="+4 this week" />
 */
import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

export type HeroStatTrend = 'up' | 'down' | 'flat';
export type HeroStatAlign = 'left' | 'center';

export type HeroStatProps = {
  value: string | number;
  prefix?: string;
  suffix?: string;
  label?: string;
  sublabel?: string;
  trend?: HeroStatTrend;
  trendValue?: string;
  align?: HeroStatAlign;
  color?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  valueStyle?: StyleProp<TextStyle>;
  testID?: string;
};

const TREND_ARROW: Record<HeroStatTrend, string> = {
  up: '▲',
  down: '▼',
  flat: '–',
};

export function HeroStat({
  value,
  prefix,
  suffix,
  label,
  sublabel,
  trend,
  trendValue,
  align = 'left',
  color,
  compact = false,
  style,
  valueStyle,
  testID,
}: HeroStatProps) {
  const theme = useTheme();
  const resolvedColor = color ?? theme.colors.text;

  const trendColor =
    trend === 'up'
      ? theme.colors.success
      : trend === 'down'
        ? theme.colors.error
        : theme.colors.textSecondary;

  return (
    <View
      style={[
        styles.container,
        { alignItems: align === 'center' ? 'center' : 'flex-start' },
        style,
      ]}
      testID={testID}
    >
      {label ? (
        <Text
          style={{
            ...theme.typography.label,
            color: theme.colors.textMuted,
            marginBottom: 6,
          }}
          numberOfLines={1}
        >
          {label}
        </Text>
      ) : null}

      <View style={styles.valueRow}>
        {prefix ? (
          <Text
            style={[
              styles.affix,
              {
                ...theme.typography.h2,
                color: theme.colors.textSecondary,
              },
            ]}
          >
            {prefix}
          </Text>
        ) : null}
        <Text
          style={[
            compact ? theme.typography.h1 : theme.typography.hero,
            { color: resolvedColor },
            valueStyle,
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>
        {suffix ? (
          <Text
            style={[
              styles.affix,
              {
                ...theme.typography.h2,
                color: theme.colors.textSecondary,
              },
            ]}
          >
            {suffix}
          </Text>
        ) : null}
      </View>

      {sublabel ? (
        <Text
          style={{
            ...theme.typography.caption,
            color: theme.colors.textSecondary,
            marginTop: 4,
            textAlign: align,
          }}
          numberOfLines={2}
        >
          {sublabel}
        </Text>
      ) : null}

      {trend || trendValue ? (
        <View style={[styles.trendRow, { marginTop: 6 }]}>
          {trend ? (
            <Text
              style={{
                ...theme.typography.captionStrong,
                color: trendColor,
              }}
            >
              {TREND_ARROW[trend]}
            </Text>
          ) : null}
          {trendValue ? (
            <Text
              style={{
                ...theme.typography.captionStrong,
                color: trendColor,
              }}
              numberOfLines={1}
            >
              {trendValue}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexShrink: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  affix: {
    marginBottom: 4,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});

export default HeroStat;
