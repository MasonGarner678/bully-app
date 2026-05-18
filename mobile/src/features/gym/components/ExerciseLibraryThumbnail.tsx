/** TODO: Exercise preview images / Lottie. */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { spacing, typography } from '@/shared/theme/theme';

type Props = {
  category: string;
  name: string;
  backgroundColor: string;
  borderColor: string;
};

export function ExerciseLibraryThumbnail({ category, name, backgroundColor, borderColor }: Props) {
  return (
    <View style={[styles.wrap, { backgroundColor, borderColor }]}>
      <MaterialIcons name="fitness-center" size={28} color="#a1a1aa" />
      <Text style={styles.label} numberOfLines={1}>
        {category}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 72,
    height: 72,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginRight: spacing.sm,
  },
  label: { ...typography.caption, fontSize: 9, color: '#71717a', maxWidth: 64 },
});
