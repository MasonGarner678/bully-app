import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string;
  style?: ViewStyle;
  /** When set, label/value/subtitle follow shell colors (light/dark mode). */
  palette?: AppearancePalette;
}

export function StatCard({ label, value, subtitle, accentColor, style, palette }: StatCardProps) {
  const labelColor = accentColor ?? (palette?.textMuted ?? colors.textMuted);
  const valueColor = palette?.text ?? colors.text;
  const subColor = palette?.textSecondary ?? colors.textSecondary;
  return (
    <View style={[styles.card, style]}>
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: subColor }]}>{subtitle}</Text> : null}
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
