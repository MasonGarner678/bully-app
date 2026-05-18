/** TODO: Hero budget summary for money mode landing. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, typography } from '@/shared/theme/theme';

type Props = { spent: number; cap: number; accentColor: string };

export function BudgetHeroCard({ spent, cap, accentColor }: Props) {
  const pct = cap > 0 ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: accentColor }]}>Budget</Text>
      <Text style={styles.body}>
        {pct}% of monthly cap used
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.md },
  title: { ...typography.label, fontSize: 10 },
  body: { ...typography.bodyStrong, color: '#fafafa' },
});
