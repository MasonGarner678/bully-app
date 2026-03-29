import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { GymWorkout, GymWorkoutCategory, GymExercise } from '@/data/gymWorkouts';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface GymDashboardSectionProps {
  accentColor: string;
  selectedCategory: GymWorkoutCategory;
  onSelectCategory: (category: GymWorkoutCategory) => void;
  workoutsForCategory: GymWorkout[];
  selectedWorkout: GymWorkout | null;
  onSelectWorkout: (id: string) => void;
  onStartWorkout: () => void;
  activeWorkoutSession: GymWorkout | null;
  sessionExerciseCompleted: boolean[];
  onToggleSessionExercise: (index: number) => void;
  onCloseSession: (outcome: 'completed' | 'abandoned') => void;
  customWorkout: GymWorkout;
  onCustomWorkoutChange: (workout: GymWorkout) => void;
  editingWorkoutId: string | null;
  workoutToEdit: GymWorkout | null;
  onOpenEdit: (workoutId: string) => void;
  onCloseEdit: () => void;
  onSaveEditedWorkout: (workoutId: string, workout: GymWorkout) => void;
  onResetWorkout: (workoutId: string) => void;
  getDefaultWorkout: (id: string | null) => GymWorkout | null;
}

const CATEGORY_LABELS: { id: GymWorkoutCategory; label: string }[] = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'legs', label: 'Legs' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'custom', label: 'Custom' },
];

function addExerciseToWorkout(w: GymWorkout, ex: GymExercise): GymWorkout {
  return { ...w, exercises: [...w.exercises, ex] };
}

function removeExerciseAt(w: GymWorkout, index: number): GymWorkout {
  return { ...w, exercises: w.exercises.filter((_, i) => i !== index) };
}

function updateExerciseAt(w: GymWorkout, index: number, ex: GymExercise): GymWorkout {
  const next = [...w.exercises];
  next[index] = ex;
  return { ...w, exercises: next };
}

function CustomWorkoutBuilder({
  workout,
  onChange,
  accentColor,
}: {
  workout: GymWorkout;
  onChange: (w: GymWorkout) => void;
  accentColor: string;
}) {
  const addEmpty = () => {
    onChange(addExerciseToWorkout(workout, { name: 'New exercise', sets: 3, reps: 10 }));
  };
  return (
    <View style={styles.exerciseList}>
      {workout.exercises.map((ex, i) => (
        <View key={`${i}-${ex.name}`} style={styles.customExerciseRow}>
          <TextInput
            style={[styles.customInput, { borderColor: accentColor }]}
            value={ex.name}
            onChangeText={(name) =>
              onChange(updateExerciseAt(workout, i, { ...ex, name }))
            }
            placeholder="Exercise"
            placeholderTextColor={colors.textMuted}
          />
          <TextInput
            style={[styles.customInputSmall, { borderColor: accentColor }]}
            value={String(ex.sets)}
            onChangeText={(t) =>
              onChange(updateExerciseAt(workout, i, { ...ex, sets: parseInt(t, 10) || 0 }))
            }
            keyboardType="numeric"
            placeholder="Sets"
            placeholderTextColor={colors.textMuted}
          />
          <TextInput
            style={[styles.customInputSmall, { borderColor: accentColor }]}
            value={String(ex.reps)}
            onChangeText={(t) =>
              onChange(updateExerciseAt(workout, i, { ...ex, reps: t || 0 }))
            }
            placeholder="Reps"
            placeholderTextColor={colors.textMuted}
          />
          <Pressable onPress={() => onChange(removeExerciseAt(workout, i))} hitSlop={8}>
            <MaterialIcons name="delete-outline" size={20} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      <Pressable
        style={[styles.addExerciseBtn, { borderColor: accentColor }]}
        onPress={addEmpty}
      >
        <MaterialIcons name="add" size={18} color={accentColor} />
        <Text style={[styles.addExerciseLabel, { color: accentColor }]}>Add exercise</Text>
      </Pressable>
    </View>
  );
}

function EditWorkoutModal({
  workout,
  onSave,
  onReset,
  onClose,
  accentColor,
  getDefault,
}: {
  workout: GymWorkout;
  onSave: (w: GymWorkout) => void;
  onReset: () => void;
  onClose: () => void;
  accentColor: string;
  getDefault: () => GymWorkout | null;
}) {
  const [editing, setEditing] = useState<GymWorkout>(workout);
  useEffect(() => {
    setEditing(workout);
  }, [workout]);
  const defaultWorkout = getDefault();

  const addEmpty = () => {
    setEditing((w) => addExerciseToWorkout(w, { name: 'New exercise', sets: 3, reps: 10 }));
  };
  const removeAt = (index: number) => {
    setEditing((w) => removeExerciseAt(w, index));
  };
  const updateAt = (index: number, ex: GymExercise) => {
    setEditing((w) => updateExerciseAt(w, index, ex));
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.modalContent}>
          <View style={styles.modalInner}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit workout</Text>
                <Pressable onPress={onClose} hitSlop={12}>
                  <MaterialIcons name="close" size={24} color={colors.text} />
                </Pressable>
              </View>
              <ScrollView style={styles.modalScroll}>
                {editing.exercises.map((ex, i) => (
                  <View key={`${i}-${ex.name}`} style={styles.customExerciseRow}>
                    <TextInput
                      style={[styles.customInput, { borderColor: accentColor }]}
                      value={ex.name}
                      onChangeText={(name) => updateAt(i, { ...ex, name })}
                      placeholder="Exercise"
                      placeholderTextColor={colors.textMuted}
                    />
                    <TextInput
                      style={[styles.customInputSmall, { borderColor: accentColor }]}
                      value={String(ex.sets)}
                      onChangeText={(t) =>
                        updateAt(i, { ...ex, sets: parseInt(t, 10) || 0 })
                      }
                      keyboardType="numeric"
                      placeholder="Sets"
                      placeholderTextColor={colors.textMuted}
                    />
                    <TextInput
                      style={[styles.customInputSmall, { borderColor: accentColor }]}
                      value={String(ex.reps)}
                      onChangeText={(t) => updateAt(i, { ...ex, reps: t || 0 })}
                      placeholder="Reps"
                      placeholderTextColor={colors.textMuted}
                    />
                    <Pressable onPress={() => removeAt(i)} hitSlop={8}>
                      <MaterialIcons name="delete-outline" size={20} color={colors.textMuted} />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  style={[styles.addExerciseBtn, { borderColor: accentColor }]}
                  onPress={addEmpty}
                >
                  <MaterialIcons name="add" size={18} color={accentColor} />
                  <Text style={[styles.addExerciseLabel, { color: accentColor }]}>Add exercise</Text>
                </Pressable>
              </ScrollView>
              <View style={styles.modalActions}>
                {defaultWorkout && (
                  <Pressable
                    style={[styles.resetBtn, { borderColor: accentColor }]}
                    onPress={() => {
                      onReset();
                      onClose();
                    }}
                  >
                    <Text style={[styles.resetBtnLabel, { color: accentColor }]}>
                      Reset to Default
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  style={[styles.primaryBtn, { backgroundColor: accentColor }]}
                  onPress={() => {
                    onSave(editing);
                    onClose();
                  }}
                >
                  <Text style={styles.primaryBtnLabel}>Save</Text>
                </Pressable>
              </View>
            </View>
        </View>
      </View>
    </Modal>
  );
}

export function GymDashboardSection({
  accentColor,
  selectedCategory,
  onSelectCategory,
  workoutsForCategory,
  selectedWorkout,
  onSelectWorkout,
  onStartWorkout,
  activeWorkoutSession,
  sessionExerciseCompleted,
  onToggleSessionExercise,
  onCloseSession,
  customWorkout,
  onCustomWorkoutChange,
  editingWorkoutId,
  workoutToEdit,
  onOpenEdit,
  onCloseEdit,
  onSaveEditedWorkout,
  onResetWorkout,
  getDefaultWorkout,
}: GymDashboardSectionProps) {
  const isCustom = selectedCategory === 'custom';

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

      {!isCustom && (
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
      )}

      <View style={styles.plannerCard}>
        <View style={styles.plannerHeader}>
          <View style={styles.plannerTitleRow}>
            <Text style={styles.plannerTitle}>
              {selectedWorkout ? selectedWorkout.name : 'Workout planner'}
            </Text>
            {selectedWorkout && selectedWorkout.category !== 'custom' && (
              <Pressable onPress={() => onOpenEdit(selectedWorkout.id)} hitSlop={12}>
                <MaterialIcons name="edit" size={20} color={accentColor} />
              </Pressable>
            )}
          </View>
          {selectedWorkout && (
            <Text style={styles.plannerSubtitle} numberOfLines={2}>
              {selectedWorkout.focus}
            </Text>
          )}
        </View>

        {isCustom ? (
          <CustomWorkoutBuilder
            workout={customWorkout}
            onChange={onCustomWorkoutChange}
            accentColor={accentColor}
          />
        ) : selectedWorkout ? (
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
        ) : null}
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

      {editingWorkoutId && workoutToEdit && (
        <EditWorkoutModal
          workout={workoutToEdit}
          onSave={(w) => onSaveEditedWorkout(editingWorkoutId, w)}
          onReset={() => onResetWorkout(editingWorkoutId)}
          onClose={onCloseEdit}
          accentColor={accentColor}
          getDefault={() => getDefaultWorkout(editingWorkoutId)}
        />
      )}

      {/* Workout session panel: directly below planner, same section */}
      {activeWorkoutSession && (
        <View style={styles.sessionCard}>
          <View style={styles.sessionHeader}>
            <Text style={styles.sessionTitle}>{activeWorkoutSession.name}</Text>
            <Pressable
              onPress={() => {
                Alert.alert(
                  'Leave workout?',
                  'Closing without finishing counts as quitting.',
                  [
                    { text: 'Stay', style: 'cancel' },
                    { text: 'Leave', style: 'destructive', onPress: () => onCloseSession('abandoned') },
                  ]
                );
              }}
              hitSlop={12}
            >
              <MaterialIcons name="close" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <Text style={styles.sessionSubtitle}>{activeWorkoutSession.focus}</Text>
          <View style={styles.sessionList}>
            {activeWorkoutSession.exercises.map((ex, i) => {
              const completed = sessionExerciseCompleted[i] === true;
              return (
                <Pressable
                  key={`${ex.name}-${i}`}
                  style={[styles.sessionRow, completed && styles.sessionRowCompleted]}
                  onPress={() => onToggleSessionExercise(i)}
                >
                  <Text
                    style={[
                      styles.sessionExercise,
                      completed && styles.sessionExerciseCompleted,
                    ]}
                    numberOfLines={1}
                  >
                    {ex.name}
                  </Text>
                  <Text
                    style={[
                      styles.sessionMeta,
                      completed && styles.sessionExerciseCompleted,
                    ]}
                  >
                    {ex.sets > 0 ? `${ex.sets} × ${ex.reps}` : String(ex.reps)}
                  </Text>
                  <View
                    style={[
                      styles.sessionCheckbox,
                      completed && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}
                  >
                    {completed && (
                      <MaterialIcons name="check" size={14} color={colors.text} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
          {activeWorkoutSession.exercises.length > 0 &&
            !sessionExerciseCompleted.every(Boolean) && (
              <Text style={styles.sessionHelperText}>
                Finish all exercises to complete workout.
              </Text>
            )}
          <View style={styles.sessionActions}>
            <Pressable
              style={[
                styles.primaryBtn,
                { backgroundColor: accentColor },
                (activeWorkoutSession.exercises.length === 0 ||
                  sessionExerciseCompleted.length !== activeWorkoutSession.exercises.length ||
                  !sessionExerciseCompleted.every(Boolean)) && styles.sessionBtnDisabled,
              ]}
              onPress={
                activeWorkoutSession.exercises.length > 0 &&
                sessionExerciseCompleted.length === activeWorkoutSession.exercises.length &&
                sessionExerciseCompleted.every(Boolean)
                  ? () => onCloseSession('completed')
                  : undefined
              }
              disabled={
                activeWorkoutSession.exercises.length === 0 ||
                sessionExerciseCompleted.length !== activeWorkoutSession.exercises.length ||
                !sessionExerciseCompleted.every(Boolean)
              }
            >
              <Text style={styles.primaryBtnLabel}>Complete workout</Text>
            </Pressable>
            <Pressable
              style={[styles.giveUpBtn, { borderColor: colors.textMuted }]}
              onPress={() => {
                Alert.alert(
                  'Give up?',
                  'Your muscles noticed.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Give up', style: 'destructive', onPress: () => onCloseSession('abandoned') },
                  ]
                );
              }}
            >
              <Text style={styles.giveUpBtnLabel}>Give up</Text>
            </Pressable>
          </View>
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
  plannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  plannerTitle: {
    ...typography.bodyStrong,
    color: colors.text,
    flex: 1,
  },
  customExerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    ...typography.caption,
    color: colors.text,
  },
  customInputSmall: {
    width: 52,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    ...typography.caption,
    color: colors.text,
  },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: borderRadius.md,
    marginTop: spacing.xs,
  },
  addExerciseLabel: {
    ...typography.captionStrong,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '80%',
  },
  modalInner: {
    padding: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
  },
  modalScroll: {
    maxHeight: 320,
    marginBottom: spacing.md,
  },
  modalActions: {
    gap: spacing.sm,
  },
  resetBtn: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  resetBtnLabel: {
    ...typography.bodyStrong,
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
    marginBottom: spacing.sm,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sessionRowCompleted: {
    opacity: 0.7,
  },
  sessionExercise: {
    ...typography.caption,
    color: colors.text,
    flex: 1,
  },
  sessionExerciseCompleted: {
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  sessionMeta: {
    ...typography.captionStrong,
    color: colors.textSecondary,
  },
  sessionCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionHelperText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  sessionActions: {
    gap: spacing.sm,
  },
  sessionBtnDisabled: {
    opacity: 0.5,
  },
  giveUpBtn: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  giveUpBtnLabel: {
    ...typography.body,
    color: colors.textMuted,
  },
});

