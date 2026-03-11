import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/lib/theme';
import { ProgressBar } from '@/components/ui/ProgressBar';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

type Props = {
  completed: number;
  total: number;
  style?: ViewStyle;
};

export function TodayProgressCard({ completed, total, style }: Props) {
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.label}>TODAY</Text>
      <Text style={styles.value}>{rate}%</Text>
      <ProgressBar progress={rate} fillColor={rate >= 100 ? colors.success : colors.accent} style={styles.bar} />
      <Text style={styles.subtitle}>
        {completed} of {total} tasks
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  value: {
    ...typography.h2,
    color: colors.text,
  },
  bar: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
