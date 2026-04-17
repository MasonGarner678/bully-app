import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface FinanceRealityCheckCardProps {
  messages: string[];
  accentColor: string;
  rotateMs?: number;
  style?: ViewStyle;
  /** When set, card background and text follow light/dark palette. */
  palette?: AppearancePalette;
  isDark?: boolean;
  /** Section kicker (e.g. Student mode). */
  kicker?: string;
}

export function FinanceRealityCheckCard({
  messages,
  accentColor,
  rotateMs = 8000,
  style,
  palette,
  isDark = true,
  kicker = 'REALITY CHECK',
}: FinanceRealityCheckCardProps) {
  const [i, setI] = useState(0);
  const safe = messages.length ? messages : ['Stay honest with the numbers.'];
  const message = safe[i % safe.length];
  const lift = palette ? getCardShadow(isDark) : cardShadow;
  const bg = palette?.surfaceElevated ?? colors.surfaceElevated;
  const fg = palette?.text ?? colors.text;

  useEffect(() => {
    if (safe.length <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % safe.length), rotateMs);
    return () => clearInterval(t);
  }, [safe.length, rotateMs]);

  return (
    <View style={[styles.card, { borderLeftColor: accentColor, backgroundColor: bg }, style, lift]}>
      <Text style={[styles.label, { color: accentColor }]}>{kicker}</Text>
      <Text style={[styles.message, { color: fg }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderLeftWidth: 5,
  },
  label: { ...typography.label, marginBottom: spacing.sm },
  message: { ...typography.bodyStrong, lineHeight: 24 },
});
