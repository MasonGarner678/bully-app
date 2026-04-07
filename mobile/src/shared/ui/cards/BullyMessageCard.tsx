import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface BullyMessageCardProps {
  message: string;
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
  style?: ViewStyle;
  palette?: AppearancePalette;
  isDark?: boolean;
}

export function BullyMessageCard({
  message,
  accentColor,
  surfaceColor,
  textColor,
  style,
  palette,
  isDark,
}: BullyMessageCardProps) {
  const borderColor = accentColor ?? colors.accent;
  const msgColor = textColor ?? colors.text;

  if (palette != null && isDark != null) {
    return (
      <ModeAccentCard palette={palette} accentColor={borderColor} isDark={isDark} style={style}>
        <View style={styles.padFrameless}>
          <Text style={[styles.label, { color: borderColor }]}>TODAY&apos;S REALITY CHECK</Text>
          <Text style={[styles.message, { color: msgColor }]}>{message}</Text>
        </View>
      </ModeAccentCard>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { borderLeftColor: borderColor, backgroundColor: surfaceColor ?? colors.surfaceElevated },
        style,
      ]}
    >
      <Text style={[styles.label, { color: borderColor }]}>TODAY&apos;S REALITY CHECK</Text>
      <Text style={[styles.message, { color: msgColor }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderLeftWidth: 5,
    ...cardShadow,
  },
  padFrameless: {
    padding: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  message: {
    ...typography.bodyStrong,
    lineHeight: 24,
  },
});
