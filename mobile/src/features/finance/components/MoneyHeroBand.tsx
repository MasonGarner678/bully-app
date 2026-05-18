/** TODO: Full money hero band layout. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, typography } from '@/shared/theme/theme';

type Props = { children?: React.ReactNode };

export function MoneyHeroBand({ children }: Props) {
  return <View style={styles.wrap}>{children ?? <Text style={styles.placeholder}>Money mode</Text>}</View>;
}

export function MoneyModePill() {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillLabel}>MONEY</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  placeholder: { ...typography.caption, color: '#71717a' },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(34,197,94,0.2)',
  },
  pillLabel: { ...typography.label, fontSize: 10, color: '#22c55e' },
});
