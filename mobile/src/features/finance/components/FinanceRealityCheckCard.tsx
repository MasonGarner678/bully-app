import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface FinanceRealityCheckCardProps {
  messages: string[];
  accentColor: string;
  rotateMs?: number;
  style?: ViewStyle;
}

export function FinanceRealityCheckCard({
  messages,
  accentColor,
  rotateMs = 8000,
  style,
}: FinanceRealityCheckCardProps) {
  const [i, setI] = useState(0);
  const safe = messages.length ? messages : ['Stay honest with the numbers.'];
  const message = safe[i % safe.length];

  useEffect(() => {
    if (safe.length <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % safe.length), rotateMs);
    return () => clearInterval(t);
  }, [safe.length, rotateMs]);

  return (
    <View style={[styles.card, { borderLeftColor: accentColor }, style, cardShadow]}>
      <Text style={[styles.label, { color: accentColor }]}>REALITY CHECK</Text>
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
  },
  label: { ...typography.label, marginBottom: spacing.sm },
  message: { ...typography.bodyStrong, color: colors.text, lineHeight: 24 },
});
