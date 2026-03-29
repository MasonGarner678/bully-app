import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface FinanceWhyMattersRowProps {
  label: string;
  value: string;
  subLabel?: string;
  subValue?: string;
  accentColor: string;
}

export function FinanceWhyMattersRow({
  label,
  value,
  subLabel,
  subValue,
  accentColor,
}: FinanceWhyMattersRowProps) {
  return (
    <View style={[styles.card, cardShadow]}>
      <Text style={[styles.kicker, { color: accentColor }]}>WHY THIS MATTERS</Text>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
      </View>
      {subLabel != null && subValue != null ? (
        <View style={[styles.row, styles.subRow]}>
          <Text style={styles.label}>{subLabel}</Text>
          <Text style={styles.subValue}>{subValue}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kicker: { ...typography.label, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  subRow: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  label: { ...typography.caption, color: colors.textMuted, flex: 1 },
  value: { ...typography.bodyStrong, textAlign: 'right', flexShrink: 0 },
  subValue: { ...typography.captionStrong, color: colors.textSecondary, textAlign: 'right', flexShrink: 0 },
});
