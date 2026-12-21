import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

/** Inline status line with an icon, so the meaning never relies on color alone. */
export function FormMessage({ kind, text }: { kind: 'error' | 'success'; text: string | null }) {
  const theme = useTheme();
  if (!text) return null;
  const color = kind === 'error' ? theme.colors.error : theme.colors.success;
  return (
    <View style={[styles.row, { gap: theme.spacing.sm }]} accessibilityLiveRegion="polite">
      <MaterialIcons name={kind === 'error' ? 'error-outline' : 'check-circle'} size={18} color={color} />
      <Text style={[theme.typography.caption, { color, flex: 1 }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
