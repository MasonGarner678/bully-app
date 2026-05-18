/** TODO: Rotating sublines for finance hero. */
import React, { useEffect, useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import { typography } from '@/shared/theme/theme';

type Props = { messages: string[]; accentColor?: string; rotateMs?: number };

export function FinanceRotatingSubline({ messages, accentColor = '#22c55e', rotateMs = 6000 }: Props) {
  const safe = messages.length ? messages : ['Stay honest with the numbers.'];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (safe.length <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % safe.length), rotateMs);
    return () => clearInterval(t);
  }, [safe.length, rotateMs]);
  return <Text style={[styles.text, { color: accentColor }]}>{safe[i]}</Text>;
}

const styles = StyleSheet.create({ text: { ...typography.caption, lineHeight: 18 } });
