import { useEffect, useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { typography } = theme;

interface FinanceRotatingSublineProps {
  lines: string[];
  accentColor: string;
  intervalMs?: number;
}

export function FinanceRotatingSubline({
  lines,
  accentColor,
  intervalMs = 4000,
}: FinanceRotatingSublineProps) {
  const [i, setI] = useState(0);
  const safe = lines.length ? lines : ['Stay on it.'];
  useEffect(() => {
    if (safe.length <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % safe.length), intervalMs);
    return () => clearInterval(t);
  }, [safe.length, intervalMs]);

  return (
    <Text style={[styles.text, { color: accentColor }]} numberOfLines={2}>
      {safe[i % safe.length]}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    ...typography.body,
    marginTop: 4,
    lineHeight: 22,
  },
});
