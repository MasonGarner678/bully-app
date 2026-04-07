import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ExerciseLibraryCategory } from '@/features/gym/data/gymExerciseLibrary';
import { theme } from '@/shared/theme/theme';

const { borderRadius, typography } = theme;

/** Placeholder visuals; swap for Image when assets or URLs exist. */
const CATEGORY_VISUAL: Record<
  ExerciseLibraryCategory,
  { icon: React.ComponentProps<typeof MaterialIcons>['name']; tint: string }
> = {
  weights: { icon: 'fitness-center', tint: '#f97316' },
  bodyweight: { icon: 'accessibility-new', tint: '#38bdf8' },
  calisthenics: { icon: 'bolt', tint: '#a78bfa' },
  yoga: { icon: 'self-improvement', tint: '#34d399' },
  cardio: { icon: 'directions-run', tint: '#f43f5e' },
  mobility: { icon: 'open-in-full', tint: '#eab308' },
  stretching: { icon: 'airline-seat-recline-normal', tint: '#22d3ee' },
  recovery: { icon: 'spa', tint: '#94a3b8' },
};

type Props = {
  category: ExerciseLibraryCategory;
  name: string;
  size?: number;
  backgroundColor: string;
  borderColor: string;
};

export function ExerciseLibraryThumbnail({
  category,
  name,
  size = 56,
  backgroundColor,
  borderColor,
}: Props) {
  const v = CATEGORY_VISUAL[category];
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: borderRadius.md,
          backgroundColor,
          borderColor,
        },
      ]}
    >
      <MaterialIcons name={v.icon} size={Math.round(size * 0.38)} color={v.tint} />
      <Text style={[styles.initials, { fontSize: size * 0.2 }]} numberOfLines={1}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    ...typography.caption,
    position: 'absolute',
    bottom: 2,
    right: 3,
    fontWeight: '700',
    opacity: 0.35,
  },
});
