import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export function AccountHeader({ title }: { title: string }) {
  const router = useRouter();
  const theme = useTheme();
  return (
    <View style={[styles.row, { paddingHorizontal: theme.spacing.screenX, gap: theme.spacing.md }]}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <MaterialIcons name="arrow-back" size={26} color={theme.colors.text} />
      </Pressable>
      <Text
        accessibilityRole="header"
        style={[theme.typography.h2, { color: theme.colors.text, flex: 1 }]}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
});
