import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface BullyMessageCardProps {
  message: string;
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
  style?: ViewStyle;
}

export function BullyMessageCard({
  message,
  accentColor,
  surfaceColor,
  textColor,
  style,
}: BullyMessageCardProps) {
  const borderColor = accentColor ?? colors.accent;
  return (
    <View
      style={[
        styles.card,
        { borderLeftColor: borderColor, backgroundColor: surfaceColor ?? colors.surfaceElevated },
        style,
      ]}
    >
      <Text style={[styles.label, { color: borderColor }]}>TODAY'S REALITY CHECK</Text>
      <Text style={[styles.message, { color: textColor ?? colors.text }]}>{message}</Text>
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
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  message: {
    ...typography.bodyStrong,
    lineHeight: 24,
  },
});
