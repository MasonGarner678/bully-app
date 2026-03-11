import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface BullyMessageCardProps {
  message: string;
  accentColor?: string;
  style?: ViewStyle;
}

export function BullyMessageCard({ message, accentColor, style }: BullyMessageCardProps) {
  const borderColor = accentColor ?? colors.accent;
  return (
    <View style={[styles.card, { borderLeftColor: borderColor }, style]}>
      <Text style={[styles.label, { color: borderColor }]}>TODAY'S REALITY CHECK</Text>
      <Text style={styles.message}>{message}</Text>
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
    color: colors.text,
    lineHeight: 24,
  },
});
