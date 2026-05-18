/** TODO: Context row for finance missions. */
import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { typography } from '@/shared/theme/theme';

type Props = { text: string; accentColor?: string };

export function FinanceWhyMattersRow({ text, accentColor = '#22c55e' }: Props) {
  return <Text style={[styles.text, { color: accentColor }]}>{text}</Text>;
}

const styles = StyleSheet.create({ text: { ...typography.caption, lineHeight: 18 } });
