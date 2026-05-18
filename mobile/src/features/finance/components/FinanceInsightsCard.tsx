/** TODO: AI + rule-based insights card. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, typography } from '@/shared/theme/theme';

type Props = { title?: string; body?: string };

export function FinanceInsightsCard({ title = 'Insight', body = 'Log expenses to unlock insights.' }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.md, gap: 4 },
  title: { ...typography.bodyStrong, color: '#fafafa' },
  body: { ...typography.caption, color: '#a1a1aa' },
});
