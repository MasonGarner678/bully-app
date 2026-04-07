import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, typography } = theme;

type Props = { step: number; total: number };

export function OnboardingStepDots({ step, total }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i + 1 === step && styles.dotActive,
          ]}
        />
      ))}
      <Text style={styles.label}>
        {step} of {total}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.accent,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
});
