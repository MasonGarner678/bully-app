import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { ProgressBar } from '@/shared/ui/primitives/ProgressBar';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

type Props = {
  completed: number;
  total: number;
  style?: ViewStyle;
  palette?: AppearancePalette;
  isDark?: boolean;
  accentColor?: string;
};

export function TodayProgressCard({
  completed,
  total,
  style,
  palette,
  isDark = true,
  accentColor = colors.accent,
}: Props) {
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
  const fill = rate >= 100 ? colors.success : accentColor;

  const inner = (
    <>
      <Text style={[styles.label, { color: palette?.textMuted ?? colors.textMuted }]}>TODAY</Text>
      <Text style={[styles.value, { color: palette?.text ?? colors.text }]}>{rate}%</Text>
      <ProgressBar
        progress={rate}
        fillColor={fill}
        backgroundColor={palette?.border ?? colors.border}
        style={styles.bar}
      />
      <Text style={[styles.subtitle, { color: palette?.textSecondary ?? colors.textSecondary }]}>
        {completed} of {total} tasks
      </Text>
    </>
  );

  if (palette) {
    return (
      <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark} style={style}>
        <View style={styles.pad}>{inner}</View>
      </ModeAccentCard>
    );
  }

  return <View style={[styles.card, style]}>{inner}</View>;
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
  pad: { padding: spacing.lg },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  value: {
    ...typography.h2,
  },
  bar: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.caption,
  },
});
