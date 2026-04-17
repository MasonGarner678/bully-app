import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';

const { spacing, borderRadius, typography } = theme;

export type FinanceStatusStripProps = {
  palette: AppearancePalette;
  accentColor: string;
  isDark: boolean;
  remainingMonth: number;
  spentToday: number;
  uncategorizedCount: number;
  subsDueSoon: number;
  shoppingOpenEstimate: number;
};

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function FinanceStatusStrip({
  palette,
  accentColor,
  isDark,
  remainingMonth,
  spentToday,
  uncategorizedCount,
  subsDueSoon,
  shoppingOpenEstimate,
}: FinanceStatusStripProps) {
  const lift = getCardShadow(isDark);
  const cells = [
    { icon: 'savings' as const, label: 'Left (mo)', value: money(remainingMonth) },
    { icon: 'today' as const, label: 'Today', value: money(spentToday) },
    { icon: 'label-off' as const, label: 'Untagged', value: String(uncategorizedCount) },
    { icon: 'repeat' as const, label: 'Subs 7d', value: String(subsDueSoon) },
    { icon: 'shopping-bag' as const, label: 'List est.', value: money(shoppingOpenEstimate) },
  ];

  return (
    <View style={[styles.wrap, { borderColor: palette.border, backgroundColor: palette.card }, lift]}>
      {cells.map((c) => (
        <View key={c.label} style={styles.cell}>
          <MaterialIcons name={c.icon} size={14} color={accentColor} />
          <Text style={[styles.val, { color: palette.text }]} numberOfLines={1}>
            {c.value}
          </Text>
          <Text style={[styles.cap, { color: palette.textMuted }]} numberOfLines={1}>
            {c.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  cell: {
    width: '18%',
    minWidth: 56,
    alignItems: 'center',
    gap: 2,
  },
  val: {
    ...typography.captionStrong,
    fontVariant: ['tabular-nums'],
  },
  cap: {
    ...typography.caption,
    fontSize: 9,
    textAlign: 'center',
  },
});
