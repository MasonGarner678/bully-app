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
import { darkPalette } from '@/lib/appearancePalette';
import type { AppearancePalette } from '@/lib/appearancePalette';
import { getCardShadow } from '@/lib/cardElevation';

const { spacing, borderRadius, typography } = theme;

interface GymDashboardSectionProps {
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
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
  onOpenExerciseSearch?: () => void;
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
  palette,
}: {
  workout: GymWorkout;
  onChange: (w: GymWorkout) => void;
  accentColor: string;
  palette: AppearancePalette;
}) {
  const textMuted = palette.textMuted;
  const addEmpty = () => {
    onChange(addExerciseToWorkout(workout, { name: 'New exercise', sets: 3, reps: 10 }));
  };
  return (
    <View style={styles.exerciseList}>
      {workout.exercises.map((ex, i) => (
        <View key={`${i}-${ex.name}`} style={styles.customExerciseRow}>
          <TextInput
            style={[
              styles.customInput,
              {
                borderColor: accentColor,
                color: palette.text,
                backgroundColor: palette.surface,
              },
            ]}
            value={ex.name}
            onChangeText={(name) =>
              onChange(updateExerciseAt(workout, i, { ...ex, name }))
            }
            placeholder="Exercise"
            placeholderTextColor={textMuted}
          />
          <TextInput
            style={[
              styles.customInputSmall,
              { borderColor: accentColor, color: palette.text, backgroundColor: palette.surface },
            ]}
            value={String(ex.sets)}
            onChangeText={(t) =>
              onChange(updateExerciseAt(workout, i, { ...ex, sets: parseInt(t, 10) || 0 }))
            }
            keyboardType="numeric"
            placeholder="Sets"
            placeholderTextColor={textMuted}
          />
          <TextInput
            style={[
              styles.customInputSmall,
              { borderColor: accentColor, color: palette.text, backgroundColor: palette.surface },
            ]}
            value={String(ex.reps)}
            onChangeText={(t) =>
              onChange(updateExerciseAt(workout, i, { ...ex, reps: t || 0 }))
            }
            placeholder="Reps"
            placeholderTextColor={textMuted}
          />
          <Pressable onPress={() => onChange(removeExerciseAt(workout, i))} hitSlop={8}>
            <MaterialIcons name="delete-outline" size={20} color={textMuted} />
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
  palette,
}: {
  workout: GymWorkout;
  onSave: (w: GymWorkout) => void;
  onReset: () => void;
  onClose: () => void;
  accentColor: string;
  getDefault: () => GymWorkout | null;
  palette: AppearancePalette;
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
        <View
          style={[
            styles.modalContent,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.modalInner}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: palette.text }]}>Edit workout</Text>
                <Pressable onPress={onClose} hitSlop={12}>
                  <MaterialIcons name="close" size={24} color={palette.text} />
                </Pressable>
              </View>
              <ScrollView style={styles.modalScroll}>
                {editing.exercises.map((ex, i) => (
                  <View key={`${i}-${ex.name}`} style={styles.customExerciseRow}>
                    <TextInput
                      style={[
                        styles.customInput,
                        {
                          borderColor: accentColor,
                          color: palette.text,
                          backgroundColor: palette.surface,
                        },
                      ]}
                      value={ex.name}
                      onChangeText={(name) => updateAt(i, { ...ex, name })}
                      placeholder="Exercise"
                      placeholderTextColor={palette.textMuted}
                    />
                    <TextInput
                      style={[
                        styles.customInputSmall,
                        {
                          borderColor: accentColor,
                          color: palette.text,
                          backgroundColor: palette.surface,
                        },
                      ]}
                      value={String(ex.sets)}
                      onChangeText={(t) =>
                        updateAt(i, { ...ex, sets: parseInt(t, 10) || 0 })
                      }
                      keyboardType="numeric"
                      placeholder="Sets"
                      placeholderTextColor={palette.textMuted}
                    />
                    <TextInput
                      style={[
                        styles.customInputSmall,
                        {
                          borderColor: accentColor,
                          color: palette.text,
                          backgroundColor: palette.surface,
                        },
                      ]}
                      value={String(ex.reps)}
                      onChangeText={(t) => updateAt(i, { ...ex, reps: t || 0 })}
                      placeholder="Reps"
                      placeholderTextColor={palette.textMuted}
                    />
                    <Pressable onPress={() => removeAt(i)} hitSlop={8}>
                      <MaterialIcons name="delete-outline" size={20} color={palette.textMuted} />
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
  palette: paletteProp,
  isDark: isDarkProp,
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
  onOpenExerciseSearch,
}: GymDashboardSectionProps) {
  const p = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;
  const lift = getCardShadow(isDark);
  const onAccentIcon = '#fafafa';
  const isCustom = selectedCategory === 'custom';

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: accentColor }]}>Suggested workouts</Text>
        {onOpenExerciseSearch ? (
          <Pressable
            onPress={onOpenExerciseSearch}
            hitSlop={12}
            accessibilityLabel="Search exercise library"
            style={styles.sectionSearchBtn}
          >
            <MaterialIcons name="search" size={22} color={accentColor} />
          </Pressable>
        ) : null}
      </View>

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
                { borderColor: p.border, backgroundColor: p.card },
                lift,
                active && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
              ]}
            >
              <Text
                style={[
                  styles.categoryChipLabel,
                  { color: p.textSecondary },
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
                  { backgroundColor: p.card, borderColor: p.border },
                  lift,
                  active && { borderColor: accentColor, backgroundColor: p.surfaceElevated },
                ]}
              >
                <Text style={[styles.workoutName, { color: p.text }]}>{workout.name}</Text>
                <Text style={[styles.workoutFocus, { color: p.textSecondary }]} numberOfLines={2}>
                  {workout.focus}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View
        style={[
          styles.plannerCard,
          { backgroundColor: p.card, borderColor: p.border },
          lift,
        ]}
      >
        <View style={styles.plannerHeader}>
          <View style={styles.plannerTitleRow}>
            <Text style={[styles.plannerTitle, { color: p.text }]}>
              {selectedWorkout ? selectedWorkout.name : 'Workout planner'}
            </Text>
            <View style={styles.plannerTitleActions}>
              {onOpenExerciseSearch ? (
                <Pressable onPress={onOpenExerciseSearch} hitSlop={12} accessibilityLabel="Search exercise library">
                  <MaterialIcons name="search" size={20} color={accentColor} />
                </Pressable>
              ) : null}
              {selectedWorkout && selectedWorkout.category !== 'custom' && (
                <Pressable onPress={() => onOpenEdit(selectedWorkout.id)} hitSlop={12}>
                  <MaterialIcons name="edit" size={20} color={accentColor} />
                </Pressable>
              )}
            </View>
          </View>
          {selectedWorkout && (
            <Text style={[styles.plannerSubtitle, { color: p.textSecondary }]} numberOfLines={2}>
              {selectedWorkout.focus}
            </Text>
          )}
        </View>

        {isCustom ? (
          <CustomWorkoutBuilder
            workout={customWorkout}
            onChange={onCustomWorkoutChange}
            accentColor={accentColor}
            palette={p}
          />
        ) : selectedWorkout ? (
          <View style={styles.exerciseList}>
            {selectedWorkout.exercises.map((ex) => (
              <View key={ex.name} style={styles.exerciseRow}>
                <Text style={[styles.exerciseName, { color: p.text }]}>{ex.name}</Text>
                <Text style={[styles.exerciseMeta, { color: p.textSecondary }]}>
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
            <MaterialIcons name="play-arrow" size={18} color={onAccentIcon} />
            <Text style={styles.primaryBtnLabel}>Start workout</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn}>
            <MaterialIcons name="edit" size={16} color={p.textSecondary} />
            <Text style={[styles.secondaryBtnLabel, { color: p.textSecondary }]}>Log exercises</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn}>
            <MaterialIcons name="checklist" size={16} color={p.textSecondary} />
            <Text style={[styles.secondaryBtnLabel, { color: p.textSecondary }]}>Track sets</Text>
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
          palette={p}
        />
      )}

      {/* Workout session panel: directly below planner, same section */}
      {activeWorkoutSession && (
        <View
          style={[
            styles.sessionCard,
            { backgroundColor: p.card, borderColor: p.border },
            lift,
          ]}
        >
          <View style={styles.sessionHeader}>
            <Text style={[styles.sessionTitle, { color: p.text }]}>{activeWorkoutSession.name}</Text>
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
              <MaterialIcons name="close" size={20} color={p.textSecondary} />
            </Pressable>
          </View>
          <Text style={[styles.sessionSubtitle, { color: p.textSecondary }]}>
            {activeWorkoutSession.focus}
          </Text>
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
                      { color: completed ? p.textMuted : p.text },
                      completed && { textDecorationLine: 'line-through' },
                    ]}
                    numberOfLines={1}
                  >
                    {ex.name}
                  </Text>
                  <Text
                    style={[
                      styles.sessionMeta,
                      {
                        color: completed ? p.textMuted : p.textSecondary,
                      },
                      completed && { textDecorationLine: 'line-through' },
                    ]}
                  >
                    {ex.sets > 0 ? `${ex.sets} × ${ex.reps}` : String(ex.reps)}
                  </Text>
                  <View
                    style={[
                      styles.sessionCheckbox,
                      { borderColor: p.border },
                      completed && { backgroundColor: accentColor, borderColor: accentColor },
                    ]}
                  >
                    {completed && (
                      <MaterialIcons name="check" size={14} color={onAccentIcon} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
          {activeWorkoutSession.exercises.length > 0 &&
            !sessionExerciseCompleted.every(Boolean) && (
              <Text style={[styles.sessionHelperText, { color: p.textSecondary }]}>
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
              style={[styles.giveUpBtn, { borderColor: p.textMuted }]}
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
              <Text style={[styles.giveUpBtnLabel, { color: p.textMuted }]}>Give up</Text>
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.label,
    flex: 1,
  },
  sectionSearchBtn: {
    padding: spacing.xs,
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
  },
  categoryChipLabel: {
    ...typography.captionStrong,
  },
  workoutRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  workoutCard: {
    width: 220,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  workoutName: {
    ...typography.bodyStrong,
    marginBottom: spacing.xs,
  },
  workoutFocus: {
    ...typography.caption,
  },
  plannerCard: {
    marginTop: spacing.lg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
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
    flex: 1,
  },
  plannerTitleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  },
  customInputSmall: {
    width: 52,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    ...typography.caption,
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
    borderRadius: borderRadius.lg,
    borderWidth: 1,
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
  },
  exerciseMeta: {
    ...typography.captionStrong,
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
    color: '#fafafa',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  secondaryBtnLabel: {
    ...typography.caption,
  },
  sessionCard: {
    marginTop: spacing.md,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sessionTitle: {
    ...typography.bodyStrong,
  },
  sessionSubtitle: {
    ...typography.caption,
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
    flex: 1,
  },
  sessionMeta: {
    ...typography.captionStrong,
  },
  sessionCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionHelperText: {
    ...typography.caption,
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
  },
});

