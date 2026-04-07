import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string;
  style?: ViewStyle;
  /** When set, label/value/subtitle follow shell colors (light/dark mode). */
  palette?: AppearancePalette;
  isDark?: boolean;
}

export function StatCard({
  label,
  value,
  subtitle,
  accentColor,
  style,
  palette,
  isDark = true,
}: StatCardProps) {
  const labelColor = accentColor ?? (palette?.textMuted ?? colors.textMuted);
  const valueColor = palette?.text ?? colors.text;
  const subColor = palette?.textSecondary ?? colors.textSecondary;
  const ringAccent = accentColor ?? colors.accent;

  const inner = (
    <>
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: subColor }]}>{subtitle}</Text> : null}
    </>
  );

  if (palette) {
    return (
      <ModeAccentCard
        palette={palette}
        accentColor={ringAccent}
        isDark={isDark}
        style={style}
      >
        <View style={styles.pad}>{inner}</View>
      </ModeAccentCard>
    );
  }

  return (
    <View style={[styles.card, style]}>
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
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
  subtitle: {
    ...typography.caption,
    marginTop: spacing.sm,
  },
});
