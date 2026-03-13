import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { GymWorkout, GymWorkoutCategory } from '@/data/gymWorkouts';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface GymDashboardSectionProps {
  accentColor: string;
  selectedCategory: GymWorkoutCategory;
  onSelectCategory: (category: GymWorkoutCategory) => void;
  workoutsForCategory: GymWorkout[];
  selectedWorkout: GymWorkout | null;
  onSelectWorkout: (id: string) => void;
  onStartWorkout: () => void;
  /** When set, show session panel directly below Workout Planner */
  activeWorkoutSession: GymWorkout | null;
  onCloseSession: () => void;
}

const CATEGORY_LABELS: { id: GymWorkoutCategory; label: string }[] = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'legs', label: 'Legs' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'cardio', label: 'Cardio' },
];

export function GymDashboardSection({
  accentColor,
  selectedCategory,
  onSelectCategory,
  workoutsForCategory,
  selectedWorkout,
  onSelectWorkout,
  onStartWorkout,
  activeWorkoutSession,
  onCloseSession,
}: GymDashboardSectionProps) {
  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>Suggested workouts</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        {CATEGORY_LABELS.map((cat) => {
          const active = cat.id === selectedCategory;
          return (
            <Pressable
              key={cat.id}
              onPress={() => onSelectCategory(cat.id)}
              style={[
                styles.categoryChip,
                active && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
              ]}
            >
              <Text
                style={[
                  styles.categoryChipLabel,
                  active && { color: accentColor },
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.workoutRow}
      >
        {workoutsForCategory.map((workout) => {
          const active = selectedWorkout?.id === workout.id;
          return (
            <Pressable
              key={workout.id}
              onPress={() => onSelectWorkout(workout.id)}
              style={[
                styles.workoutCard,
                active && { borderColor: accentColor, backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Text style={styles.workoutName}>{workout.name}</Text>
              <Text style={styles.workoutFocus} numberOfLines={2}>
                {workout.focus}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.plannerCard}>
        <View style={styles.plannerHeader}>
          <Text style={styles.plannerTitle}>
            {selectedWorkout ? selectedWorkout.name : 'Workout planner'}
          </Text>
          {selectedWorkout && (
            <Text style={styles.plannerSubtitle} numberOfLines={2}>
              {selectedWorkout.focus}
            </Text>
          )}
        </View>
        {selectedWorkout && (
          <View style={styles.exerciseList}>
            {selectedWorkout.exercises.map((ex) => (
              <View key={ex.name} style={styles.exerciseRow}>
                <Text style={styles.exerciseName}>{ex.name}</Text>
                <Text style={styles.exerciseMeta}>
                  {ex.sets > 0 ? `${ex.sets} × ${ex.reps}` : String(ex.reps)}
                </Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.plannerActions}>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: accentColor }]}
            onPress={onStartWorkout}
          >
            <MaterialIcons name="play-arrow" size={18} color={colors.text} />
            <Text style={styles.primaryBtnLabel}>Start workout</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn}>
            <MaterialIcons name="edit" size={16} color={colors.textSecondary} />
            <Text style={styles.secondaryBtnLabel}>Log exercises</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn}>
            <MaterialIcons name="checklist" size={16} color={colors.textSecondary} />
            <Text style={styles.secondaryBtnLabel}>Track sets</Text>
          </Pressable>
        </View>
      </View>

      {/* Workout session panel: directly below planner, same section */}
      {activeWorkoutSession && (
        <View style={styles.sessionCard}>
          <View style={styles.sessionHeader}>
            <Text style={styles.sessionTitle}>{activeWorkoutSession.name}</Text>
            <Pressable onPress={onCloseSession} hitSlop={12}>
              <MaterialIcons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <Text style={styles.sessionSubtitle}>{activeWorkoutSession.focus}</Text>
          <View style={styles.sessionList}>
            {activeWorkoutSession.exercises.map((ex) => (
              <View key={ex.name} style={styles.sessionRow}>
                <Text style={styles.sessionExercise}>{ex.name}</Text>
                <Text style={styles.sessionMeta}>
                  {ex.sets > 0 ? `${ex.sets} × ${ex.reps}` : String(ex.reps)}
                </Text>
              </View>
            ))}
          </View>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: accentColor }]}
            onPress={onCloseSession}
          >
            <Text style={styles.primaryBtnLabel}>Complete workout</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.section,
  },
  sectionTitle: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  categoryChipLabel: {
    ...typography.captionStrong,
    color: colors.textSecondary,
  },
  workoutRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  workoutCard: {
    width: 220,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  workoutName: {
    ...typography.bodyStrong,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  workoutFocus: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  plannerCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  plannerHeader: {
    marginBottom: spacing.md,
  },
  plannerTitle: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  plannerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  exerciseList: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  exerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exerciseName: {
    ...typography.caption,
    color: colors.text,
  },
  exerciseMeta: {
    ...typography.captionStrong,
    color: colors.textSecondary,
  },
  plannerActions: {
    gap: spacing.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.xs,
  },
  primaryBtnLabel: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  secondaryBtnLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sessionCard: {
    marginTop: spacing.md,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sessionTitle: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  sessionSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  sessionList: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sessionExercise: {
    ...typography.caption,
    color: colors.text,
  },
  sessionMeta: {
    ...typography.captionStrong,
    color: colors.textSecondary,
  },
});

