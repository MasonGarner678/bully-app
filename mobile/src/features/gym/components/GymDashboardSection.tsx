import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Animated,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { GymWorkout, GymWorkoutCategory, GymExercise } from '@/features/gym/data/gymWorkouts';
import { darkPalette } from '@/shared/theme/appearancePalette';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';
import { ProgressBar } from '@/shared/ui/primitives/ProgressBar';
import { WorkoutDnaStrip } from '@/features/gym/components/WorkoutDnaStrip';
import { GymCoachMicroStrip } from '@/features/gym/components/GymCoachMicroStrip';
import { getWorkoutDnaForCategory } from '@/features/gym/data/workoutDnaMap';
import { gymExerciseKey } from '@/features/gym/services/gymExerciseKey';
import type { ExercisePerformanceRecord } from '@/features/gym/services/gymOsStorage';
import type { GymLastSessionSummary } from '@/features/gym/services/gymWorkspaceStorage';

import {
  AppButton,
  AppCard,
  HeroStat,
  ProgressBar as AppProgressBar,
  RealityCheckCard,
  StreakRing,
  WeekDots,
  type RealityCheckSeverity,
} from '@/components/primitives';
import { useTheme } from '@/theme';

const { spacing, borderRadius, typography } = theme;

function performanceHint(p?: ExercisePerformanceRecord): string | null {
  if (!p) return null;
  if (p.lastWeight != null && p.lastReps != null) {
    const pr =
      p.bestWeight != null && p.bestReps != null
        ? ` · PR ${p.bestWeight} kg × ${p.bestReps}`
        : '';
    return `Last: ${p.lastWeight} kg × ${p.lastReps}${pr}`;
  }
  if (p.lastReps != null) return `Last: ${p.lastReps} reps — add kg in session`;
  return null;
}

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
  /** Per-exercise set progress during an active session. */
  sessionSetsDone: number[];
  onIncrementSessionSet: (exerciseIndex: number) => void;
  onCloseSession: (outcome: 'completed' | 'abandoned') => void;
  completedWorkoutsAllTime: number;
  customWorkout: GymWorkout;
  onCustomWorkoutChange: (workout: GymWorkout) => void;
  savedCustomWorkouts: GymWorkout[];
  selectedCustomWorkoutId: string | null;
  onSelectCustomWorkout: (workoutId: string) => void;
  onCreateCustomWorkout: () => void;
  onSaveCustomWorkout: () => void;
  onDuplicateToCustom: () => void;
  favoriteWorkoutIds: string[];
  favoriteWorkouts: GymWorkout[];
  recentWorkouts: GymWorkout[];
  onToggleFavoriteWorkout: (workoutId: string) => void;
  editingWorkoutId: string | null;
  workoutToEdit: GymWorkout | null;
  onOpenEdit: (workoutId: string) => void;
  onCloseEdit: () => void;
  onSaveEditedWorkout: (workoutId: string, workout: GymWorkout) => void;
  onResetWorkout: (workoutId: string) => void;
  getDefaultWorkout: (id: string | null) => GymWorkout | null;
  onOpenExerciseSearch?: () => void;
  /** When false, stats live elsewhere (e.g. Today’s Mission / hero). */
  showProgressStrip?: boolean;
  /** When false, primary start is handled by Today’s Mission (avoid duplicate CTAs). */
  showPlannerPrimaryStart?: boolean;
  /** Compact coach strip (streak + lifetime finishes). */
  coachStreakDays?: number;
  /** Logged performance by `gymExerciseKey(workoutId, index)`. */
  exercisePerformances?: Record<string, ExercisePerformanceRecord>;
  /** Optional kg per exercise during live session. */
  exerciseWeightsKg?: (number | null)[];
  setExerciseWeightsKg?: React.Dispatch<React.SetStateAction<(number | null)[]>>;
  weeklyCompletions?: number;
  adaptiveSuggestion?: string;
  adaptiveWeightDeltaKg?: number | null;
  recentHistory?: Array<{
    date: string;
    workoutId: string;
    workoutName?: string;
    outcome: 'completed' | 'abandoned';
    durationSec: number;
    volume: number;
  }>;
  lastSessionSummary?: GymLastSessionSummary | null;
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

function moveExercise(w: GymWorkout, index: number, direction: -1 | 1): GymWorkout {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= w.exercises.length) return w;
  const next = [...w.exercises];
  const current = next[index];
  next[index] = next[nextIndex]!;
  next[nextIndex] = current!;
  return { ...w, exercises: next };
}

function updateExerciseAt(w: GymWorkout, index: number, ex: GymExercise): GymWorkout {
  const next = [...w.exercises];
  next[index] = ex;
  return { ...w, exercises: next };
}

function formatDurationSec(durationSec: number): string {
  const mins = Math.max(1, Math.round(durationSec / 60));
  return `${mins} min`;
}

function formatVolume(volume: number): string {
  if (volume <= 0) return 'Bodyweight / timed';
  return `${Math.round(volume).toLocaleString()} kg vol`;
}

function CustomWorkoutBuilder({
  workout,
  onChange,
  accentColor,
  palette,
  savedCustomWorkouts,
  selectedCustomWorkoutId,
  onSelectCustomWorkout,
  onCreateCustomWorkout,
  onSaveCustomWorkout,
  onDuplicateToCustom,
  onToggleFavoriteWorkout,
  isFavorite,
}: {
  workout: GymWorkout;
  onChange: (w: GymWorkout) => void;
  accentColor: string;
  palette: AppearancePalette;
  savedCustomWorkouts: GymWorkout[];
  selectedCustomWorkoutId: string | null;
  onSelectCustomWorkout: (workoutId: string) => void;
  onCreateCustomWorkout: () => void;
  onSaveCustomWorkout: () => void;
  onDuplicateToCustom: () => void;
  onToggleFavoriteWorkout: (workoutId: string) => void;
  isFavorite: boolean;
}) {
  const textMuted = palette.textMuted;
  const addEmpty = () => {
    onChange(addExerciseToWorkout(workout, { name: 'New exercise', sets: 3, reps: 10 }));
  };
  return (
    <View style={styles.exerciseList}>
      <View style={styles.customHeaderRow}>
        <TextInput
          style={[
            styles.customTitleInput,
            { borderColor: accentColor, color: palette.text, backgroundColor: palette.surface },
          ]}
          value={workout.name}
          onChangeText={(name) => onChange({ ...workout, name })}
          placeholder="Workout title"
          placeholderTextColor={textMuted}
        />
        <Pressable onPress={() => onToggleFavoriteWorkout(workout.id)} hitSlop={8}>
          <MaterialIcons name={isFavorite ? 'star' : 'star-border'} size={22} color={accentColor} />
        </Pressable>
      </View>
      <TextInput
        style={[
          styles.customSubtitleInput,
          { borderColor: accentColor, color: palette.text, backgroundColor: palette.surface },
        ]}
        value={workout.focus}
        onChangeText={(focus) => onChange({ ...workout, focus })}
        placeholder="Focus / subtitle"
        placeholderTextColor={textMuted}
      />
      {savedCustomWorkouts.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.savedTemplateRow}>
          {savedCustomWorkouts.map((item) => {
            const active = selectedCustomWorkoutId === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectCustomWorkout(item.id)}
                style={[
                  styles.savedTemplateChip,
                  { borderColor: active ? accentColor : palette.border, backgroundColor: palette.card },
                ]}
              >
                <Text style={[styles.savedTemplateName, { color: active ? accentColor : palette.text }]}>
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      <View style={styles.customQuickActions}>
        <Pressable style={[styles.inlineActionBtn, { borderColor: accentColor }]} onPress={onSaveCustomWorkout}>
          <MaterialIcons name="save" size={16} color={accentColor} />
          <Text style={[styles.inlineActionLabel, { color: accentColor }]}>Save template</Text>
        </Pressable>
        <Pressable style={[styles.inlineActionBtn, { borderColor: accentColor }]} onPress={onCreateCustomWorkout}>
          <MaterialIcons name="note-add" size={16} color={accentColor} />
          <Text style={[styles.inlineActionLabel, { color: accentColor }]}>New</Text>
        </Pressable>
        <Pressable style={[styles.inlineActionBtn, { borderColor: accentColor }]} onPress={onDuplicateToCustom}>
          <MaterialIcons name="content-copy" size={16} color={accentColor} />
          <Text style={[styles.inlineActionLabel, { color: accentColor }]}>Duplicate current</Text>
        </Pressable>
      </View>
      {workout.exercises.map((ex, i) => (
        <View key={`custom-ex-${i}`} style={styles.customExerciseRow}>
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
              onChange(updateExerciseAt(workout, i, { ...ex, reps: parseInt(t, 10) || 0 }))
            }
            placeholder="Reps"
            placeholderTextColor={textMuted}
          />
          <View style={styles.reorderCol}>
            <Pressable onPress={() => onChange(moveExercise(workout, i, -1))} hitSlop={8}>
              <MaterialIcons name="keyboard-arrow-up" size={18} color={textMuted} />
            </Pressable>
            <Pressable onPress={() => onChange(moveExercise(workout, i, 1))} hitSlop={8}>
              <MaterialIcons name="keyboard-arrow-down" size={18} color={textMuted} />
            </Pressable>
          </View>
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
                      onChangeText={(t) => updateAt(i, { ...ex, reps: parseInt(t, 10) || 0 })}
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
  sessionSetsDone,
  onIncrementSessionSet,
  onToggleSessionExercise,
  onCloseSession,
  completedWorkoutsAllTime,
  customWorkout,
  onCustomWorkoutChange,
  savedCustomWorkouts,
  selectedCustomWorkoutId,
  onSelectCustomWorkout,
  onCreateCustomWorkout,
  onSaveCustomWorkout,
  onDuplicateToCustom,
  favoriteWorkoutIds,
  favoriteWorkouts,
  recentWorkouts,
  onToggleFavoriteWorkout,
  editingWorkoutId,
  workoutToEdit,
  onOpenEdit,
  onCloseEdit,
  onSaveEditedWorkout,
  onResetWorkout,
  getDefaultWorkout,
  onOpenExerciseSearch,
  showProgressStrip = true,
  showPlannerPrimaryStart = true,
  coachStreakDays = 0,
  exercisePerformances = {},
  exerciseWeightsKg = [],
  setExerciseWeightsKg,
  weeklyCompletions = 0,
  adaptiveSuggestion,
  adaptiveWeightDeltaKg,
  recentHistory = [],
  lastSessionSummary = null,
}: GymDashboardSectionProps) {
  const p = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;
  const lift = getCardShadow(isDark);
  const onAccentIcon = '#fafafa';
  const isCustom = selectedCategory === 'custom';
  const sessionPulse = useRef(new Animated.Value(0)).current;
  const themeV2 = useTheme();

  // ---- Gym v2 hero derived state -----------------------------------------
  // Last 7 days of training (true if a completed session was logged on that day).
  const last7DotsCompleted = useMemo<boolean[]>(() => {
    const arr: boolean[] = new Array(7).fill(false);
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    const completedSet = new Set(
      recentHistory.filter((h) => h.outcome === 'completed').map((h) => h.date)
    );
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      arr[i] = completedSet.has(key);
    }
    return arr;
  }, [recentHistory]);

  // Severity-aware "Reality check" copy reacting to slacking signals.
  const gymReality = useMemo<{
    title: string;
    message?: string;
    severity: RealityCheckSeverity;
  }>(() => {
    const recentlyAbandoned = lastSessionSummary?.outcome === 'abandoned';
    const slackingAfterHistory =
      coachStreakDays === 0 && completedWorkoutsAllTime > 3 && weeklyCompletions === 0;
    if (recentlyAbandoned || slackingAfterHistory) {
      return {
        severity: 'savage',
        title: 'Muscles not building themselves.',
        message:
          weeklyCompletions === 0
            ? 'Zero sessions this week. That physique staying in your imagination.'
            : 'You quit last time. The mirror remembers.',
      };
    }
    if (weeklyCompletions === 0 && completedWorkoutsAllTime === 0) {
      return {
        severity: 'savage',
        title: 'Bro opened Gym mode just to spectate.',
        message: 'Lock in before your max becomes embarrassing.',
      };
    }
    if (weeklyCompletions < 2 || coachStreakDays === 0) {
      return {
        severity: 'warning',
        title: weeklyCompletions === 0 ? "Don\u2019t skip today." : 'Stack one more session.',
        message:
          weeklyCompletions === 0
            ? 'Showing up is the rep that builds the streak.'
            : 'A winning week is 3+. You\u2019re not there yet.',
      };
    }
    return {
      severity: 'chill',
      title: `${weeklyCompletions} session${weeklyCompletions === 1 ? '' : 's'} this week.`,
      message:
        coachStreakDays >= 7
          ? `${coachStreakDays}\u2011day streak. Boring is winning.`
          : 'Show up. That\u2019s the rep.',
    };
  }, [
    coachStreakDays,
    completedWorkoutsAllTime,
    weeklyCompletions,
    lastSessionSummary?.outcome,
  ]);

  const WEEKLY_TARGET = 3;
  const weeklyPct = Math.min(100, Math.round((weeklyCompletions / WEEKLY_TARGET) * 100));
  const isAllDone =
    !!activeWorkoutSession &&
    activeWorkoutSession.exercises.length > 0 &&
    sessionExerciseCompleted.length === activeWorkoutSession.exercises.length &&
    sessionExerciseCompleted.every(Boolean);

  useEffect(() => {
    if (!activeWorkoutSession) {
      sessionPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sessionPulse, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: false,
        }),
        Animated.timing(sessionPulse, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [activeWorkoutSession, sessionPulse]);

  const sessionBorderColor = sessionPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [p.border, accentColor],
  });

  return (
    <View style={styles.container}>
      {/* === Gym v2 hero: Reality + Training Command Center ================= */}
      <View style={v2styles.heroStack}>
        <RealityCheckCard
          mode="gym"
          severity={gymReality.severity}
          title={gymReality.title}
          message={gymReality.message}
          eyebrow={
            gymReality.severity === 'savage'
              ? 'Reality check'
              : gymReality.severity === 'warning'
                ? 'Show up'
                : 'Locked in'
          }
        />

        <AppCard
          variant="elevated"
          title="Training command center"
          subtitle={
            activeWorkoutSession
              ? `${activeWorkoutSession.name} \u00b7 in progress`
              : `Week target ${weeklyCompletions}/${WEEKLY_TARGET}`
          }
          rightSlot={
            <MaterialIcons
              name="fitness-center"
              size={20}
              color={themeV2.colors.accent}
            />
          }
        >
          <View style={v2styles.statsRow}>
            <StreakRing
              value={coachStreakDays}
              max={Math.max(7, coachStreakDays)}
              size={104}
              thickness={8}
              label={String(coachStreakDays)}
              sublabel={coachStreakDays === 1 ? 'day streak' : 'day streak'}
            />
            <View style={v2styles.statsColumn}>
              <HeroStat
                value={weeklyCompletions}
                suffix={`/${WEEKLY_TARGET}`}
                label="THIS WEEK"
                sublabel="completed sessions"
                compact
                color={
                  weeklyCompletions >= WEEKLY_TARGET
                    ? themeV2.colors.success
                    : themeV2.colors.text
                }
              />
              <HeroStat
                value={completedWorkoutsAllTime}
                label="ALL-TIME"
                sublabel="workouts finished"
                compact
              />
            </View>
          </View>

          <View style={v2styles.progressBlock}>
            <AppProgressBar
              value={weeklyCompletions}
              max={WEEKLY_TARGET}
              label="Weekly target"
              showPercent
              color={
                weeklyCompletions >= WEEKLY_TARGET
                  ? themeV2.colors.success
                  : accentColor
              }
              animated
            />
          </View>

          <View style={v2styles.weekBlock}>
            <Text
              style={[
                themeV2.typography.label,
                { color: themeV2.colors.textMuted, marginBottom: 6 },
              ]}
            >
              LAST 7 DAYS
            </Text>
            <WeekDots
              completed={last7DotsCompleted}
              todayIndex={6}
              showLabels
              accentColor={accentColor}
            />
          </View>

          {weeklyCompletions < WEEKLY_TARGET ? (
            <Text
              style={[
                themeV2.typography.caption,
                {
                  color: themeV2.colors.textMuted,
                  marginTop: 8,
                  fontStyle: 'italic',
                },
              ]}
            >
              {weeklyPct < 34
                ? 'Quitting writes the story you keep telling yourself.'
                : 'One more session = a winning week.'}
            </Text>
          ) : (
            <Text
              style={[
                themeV2.typography.caption,
                {
                  color: themeV2.colors.success,
                  marginTop: 8,
                  fontStyle: 'italic',
                },
              ]}
            >
              {'Target hit. Don\u2019t coast tomorrow.'}
            </Text>
          )}
        </AppCard>
      </View>

      {showProgressStrip ? (
        <AppCard variant="default" style={v2styles.legacyStrip}>
          <View style={v2styles.legacyStripRow}>
            <View>
              <Text
                style={[
                  themeV2.typography.hero,
                  { color: accentColor },
                ]}
              >
                {completedWorkoutsAllTime}
              </Text>
              <Text
                style={[
                  themeV2.typography.caption,
                  { color: themeV2.colors.textSecondary },
                ]}
              >
                workouts finished
              </Text>
            </View>
            <Text
              style={[
                themeV2.typography.caption,
                { color: themeV2.colors.textMuted, flex: 1 },
              ]}
            >
              Finish sessions clean. Quitting writes the story you keep telling yourself.
            </Text>
          </View>
        </AppCard>
      ) : null}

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

      {!showProgressStrip ? (
        <GymCoachMicroStrip
          palette={p}
          accentColor={accentColor}
          streakDays={coachStreakDays}
          completedWorkoutsAllTime={completedWorkoutsAllTime}
          weeklyCompletions={weeklyCompletions}
        />
      ) : null}

      {(favoriteWorkouts.length > 0 || recentWorkouts.length > 0) ? (
        <View style={styles.shortcutsBlock}>
          {favoriteWorkouts.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcutRow}>
              {favoriteWorkouts.slice(0, 5).map((workout) => (
                <Pressable
                  key={`fav-${workout.id}`}
                  onPress={() => onSelectWorkout(workout.id)}
                  style={[styles.shortcutChip, { borderColor: accentColor, backgroundColor: p.card }]}
                >
                  <MaterialIcons name="star" size={14} color={accentColor} />
                  <Text style={[styles.shortcutChipLabel, { color: p.text }]} numberOfLines={1}>
                    {workout.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          {recentWorkouts.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcutRow}>
              {recentWorkouts.slice(0, 5).map((workout) => (
                <Pressable
                  key={`recent-${workout.id}`}
                  onPress={() => onSelectWorkout(workout.id)}
                  style={[styles.shortcutChip, { borderColor: p.border, backgroundColor: p.surfaceElevated }]}
                >
                  <MaterialIcons name="history" size={14} color={accentColor} />
                  <Text style={[styles.shortcutChipLabel, { color: p.text }]} numberOfLines={1}>
                    {workout.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}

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
                <View style={styles.workoutCardTop}>
                  <Text style={[styles.workoutName, { color: p.text }]}>{workout.name}</Text>
                  <Pressable
                    onPress={() => onToggleFavoriteWorkout(workout.id)}
                    hitSlop={8}
                    style={styles.workoutFavoriteBtn}
                  >
                    <MaterialIcons
                      name={favoriteWorkoutIds.includes(workout.id) ? 'star' : 'star-border'}
                      size={18}
                      color={accentColor}
                    />
                  </Pressable>
                </View>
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
              {selectedWorkout ? selectedWorkout.name : 'Pick a workout. Stop scrolling.'}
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

        {selectedWorkout ? (
          <WorkoutDnaStrip
            rows={getWorkoutDnaForCategory(selectedWorkout.category)}
            accentColor={accentColor}
            palette={p}
          />
        ) : null}

        {isCustom ? (
          <CustomWorkoutBuilder
            workout={customWorkout}
            onChange={onCustomWorkoutChange}
            accentColor={accentColor}
            palette={p}
            savedCustomWorkouts={savedCustomWorkouts}
            selectedCustomWorkoutId={selectedCustomWorkoutId}
            onSelectCustomWorkout={onSelectCustomWorkout}
            onCreateCustomWorkout={onCreateCustomWorkout}
            onSaveCustomWorkout={onSaveCustomWorkout}
            onDuplicateToCustom={onDuplicateToCustom}
            onToggleFavoriteWorkout={onToggleFavoriteWorkout}
            isFavorite={favoriteWorkoutIds.includes(customWorkout.id)}
          />
        ) : selectedWorkout ? (
          <View style={styles.exerciseList}>
            {selectedWorkout.exercises.map((ex, idx) => {
              const hint = performanceHint(exercisePerformances[gymExerciseKey(selectedWorkout.id, idx)]);
              return (
                <View key={`planner-ex-${idx}`} style={styles.exerciseBlock}>
                  <View style={styles.exerciseRow}>
                    <Text style={[styles.exerciseName, { color: p.text }]}>{ex.name}</Text>
                    <Text style={[styles.exerciseMeta, { color: p.textSecondary }]}>
                      {ex.sets > 0 ? `${ex.sets} × ${ex.reps}` : String(ex.reps)}
                    </Text>
                  </View>
                  {hint ? (
                    <Text style={[styles.perfHint, { color: p.textMuted }]} numberOfLines={2}>
                      {hint}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}
        {showPlannerPrimaryStart ? (
          <View style={styles.plannerActions}>
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              disabled={!selectedWorkout}
              onPress={onStartWorkout}
              hapticStrength="heavy"
              iconLeft={
                <MaterialIcons name="play-arrow" size={20} color={onAccentIcon} />
              }
            >
              Start workout
            </AppButton>
            {adaptiveSuggestion ? (
              <Text style={[styles.adaptiveHint, { color: p.textMuted }]}>
                {adaptiveSuggestion}
                {adaptiveWeightDeltaKg
                  ? ` ${adaptiveWeightDeltaKg > 0 ? `Suggested load +${adaptiveWeightDeltaKg} kg.` : 'Suggested load -1.25 kg.'}`
                  : ''}
              </Text>
            ) : null}
          </View>
        ) : activeWorkoutSession ? (
          <Text style={[styles.plannerSecondaryHint, { color: p.textMuted }]}>
            Session in progress — track sets below.
          </Text>
        ) : (
          <Text style={[styles.plannerSecondaryHint, { color: p.textMuted }]}>
            Lock in from Today&apos;s Mission above. Muscles aren&apos;t built by spectating.
          </Text>
        )}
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

      {lastSessionSummary ? (
        <View style={[styles.summaryCard, { borderColor: p.border, backgroundColor: p.surfaceElevated }]}>
          <Text style={[styles.summaryTitle, { color: p.text }]}>Last outcome</Text>
          <Text style={[styles.summaryBody, { color: p.textSecondary }]}>
            {lastSessionSummary.workoutName} · {lastSessionSummary.outcome === 'completed' ? 'completed' : 'abandoned'} ·{' '}
            {formatDurationSec(lastSessionSummary.durationSec)}
          </Text>
          <Text style={[styles.summaryBody, { color: p.textMuted }]}>
            {lastSessionSummary.beatLastTime ? 'Beat last time.' : 'No gift points.'}{' '}
            {lastSessionSummary.newPrCount > 0 ? `${lastSessionSummary.newPrCount} PR hit.` : 'No new PR.'}
          </Text>
        </View>
      ) : null}

      {/* Workout session panel: directly below planner, same section */}
      {activeWorkoutSession && (
        <Animated.View
          style={[
            styles.sessionCard,
            { backgroundColor: p.card, borderColor: sessionBorderColor as unknown as string, borderWidth: 2 },
            lift,
          ]}
        >
          <View style={styles.sessionHeader}>
            <View style={styles.sessionTitleBlock}>
              <Text style={[styles.sessionTitle, { color: p.text }]}>{activeWorkoutSession.name}</Text>
              <View style={[styles.inProgressPill, { borderColor: `${accentColor}66` }]}>
                <Text style={[styles.inProgressPillText, { color: accentColor }]}>In progress</Text>
              </View>
            </View>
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
          {(() => {
            const n = activeWorkoutSession.exercises.length;
            const done = activeWorkoutSession.exercises.reduce(
              (acc, _, i) => acc + (sessionExerciseCompleted[i] === true ? 1 : 0),
              0
            );
            const pct = n > 0 ? Math.round((done / n) * 100) : 0;
            return (
              <View style={styles.sessionProgressBlock}>
                <View style={styles.sessionProgressTop}>
                  <Text style={[styles.sessionProgressLabel, { color: p.textMuted }]}>
                    Moves · {done}/{n}
                  </Text>
                  <Text style={[styles.sessionProgressPct, { color: accentColor }]}>{pct}%</Text>
                </View>
                <ProgressBar
                  progress={pct}
                  height={8}
                  backgroundColor={p.border}
                  fillColor={accentColor}
                />
              </View>
            );
          })()}
          <View style={styles.sessionList}>
            {activeWorkoutSession.exercises.map((ex, i) => {
              const completed = sessionExerciseCompleted[i] === true;
              const targetSets = typeof ex.sets === 'number' && ex.sets > 0 ? ex.sets : 1;
              const doneSets = Math.min(sessionSetsDone[i] ?? 0, targetSets);
              const kgVal = exerciseWeightsKg[i];
              return (
                <View key={`session-ex-${i}`} style={[styles.sessionRow, completed && styles.sessionRowCompleted]}>
                  <Pressable
                    style={styles.sessionRowMain}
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
                  {setExerciseWeightsKg ? (
                    <View style={styles.weightInputRow}>
                      <Text style={[styles.weightInputLabel, { color: p.textMuted }]}>kg</Text>
                      <TextInput
                        editable={!completed}
                        keyboardType="decimal-pad"
                        placeholder="—"
                        placeholderTextColor={p.textMuted}
                        value={kgVal != null && kgVal > 0 ? String(kgVal) : ''}
                        onChangeText={(t) => {
                          const n = parseFloat(t.replace(/,/g, '.'));
                          setExerciseWeightsKg((prev) => {
                            const next = [...prev];
                            while (next.length <= i) next.push(null);
                            next[i] = t.trim() === '' || Number.isNaN(n) ? null : n;
                            return next;
                          });
                        }}
                        style={[
                          styles.weightInput,
                          {
                            borderColor: p.border,
                            color: p.text,
                            backgroundColor: p.surface,
                          },
                        ]}
                      />
                    </View>
                  ) : null}
                  <Pressable
                    style={[styles.setStepper, { borderColor: p.border }]}
                    onPress={() => onIncrementSessionSet(i)}
                    disabled={completed}
                  >
                    <Text style={[styles.setStepperLabel, { color: accentColor }]}>
                      Sets {doneSets}/{targetSets}
                    </Text>
                    <MaterialIcons name="add" size={18} color={completed ? p.textMuted : accentColor} />
                  </Pressable>
                </View>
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
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              disabled={!isAllDone}
              onPress={isAllDone ? () => onCloseSession('completed') : undefined}
              hapticStrength="heavy"
              iconLeft={
                <MaterialIcons name="check-circle" size={20} color={onAccentIcon} />
              }
            >
              Complete workout
            </AppButton>
            <AppButton
              variant="ghost"
              size="md"
              fullWidth
              hapticStrength="medium"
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
              Give up
            </AppButton>
          </View>
        </Animated.View>
      )}

      {recentHistory.length > 0 ? (
        <View style={[styles.historyCard, { borderColor: p.border, backgroundColor: p.card }]}>
          <Text style={[styles.historyTitle, { color: p.text }]}>Recent history</Text>
          {recentHistory.map((log, index) => (
            <View key={`${log.date}-${log.workoutId}-${index}`} style={styles.historyRow}>
              <View style={styles.historyLeft}>
                <Text style={[styles.historyWorkout, { color: p.text }]} numberOfLines={1}>
                  {log.workoutName ?? 'Workout'}
                </Text>
                <Text style={[styles.historyMetaText, { color: p.textMuted }]}>
                  {log.date} · {formatDurationSec(log.durationSec)}
                </Text>
              </View>
              <View style={styles.historyRight}>
                <Text
                  style={[
                    styles.historyOutcome,
                    { color: log.outcome === 'completed' ? accentColor : p.textMuted },
                  ]}
                >
                  {log.outcome}
                </Text>
                <Text style={[styles.historyMetaText, { color: p.textMuted }]}>{formatVolume(log.volume)}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 0,
  },
  progressStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  progressStat: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minWidth: 100,
  },
  progressStatValue: {
    ...typography.h2,
  },
  progressStatLabel: {
    ...typography.caption,
  },
  progressHint: {
    ...typography.caption,
    flex: 1,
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
  shortcutsBlock: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  shortcutChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    maxWidth: 220,
  },
  shortcutChipLabel: {
    ...typography.captionStrong,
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
  workoutCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  workoutFavoriteBtn: {
    paddingTop: 2,
  },
  workoutName: {
    ...typography.bodyStrong,
    marginBottom: spacing.xs,
    flex: 1,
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
  customHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  customTitleInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...typography.bodyStrong,
  },
  customSubtitleInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...typography.caption,
  },
  savedTemplateRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  savedTemplateChip: {
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  savedTemplateName: {
    ...typography.captionStrong,
  },
  customQuickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  inlineActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  inlineActionLabel: {
    ...typography.captionStrong,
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
  reorderCol: {
    alignItems: 'center',
    justifyContent: 'center',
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
  exerciseBlock: {
    marginBottom: spacing.sm,
    gap: 2,
  },
  exerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  perfHint: {
    ...typography.caption,
    marginTop: 2,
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
  adaptiveHint: {
    ...typography.caption,
    textAlign: 'center',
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
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  sessionTitle: {
    ...typography.bodyStrong,
  },
  sessionTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  inProgressPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
  },
  inProgressPillText: {
    ...typography.captionStrong,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
  },
  plannerSecondaryHint: {
    ...typography.caption,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  summaryCard: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 4,
  },
  summaryTitle: {
    ...typography.captionStrong,
    textTransform: 'uppercase',
  },
  summaryBody: {
    ...typography.caption,
  },
  sessionSubtitle: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  sessionProgressBlock: {
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  sessionProgressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionProgressLabel: {
    ...typography.captionStrong,
  },
  sessionProgressPct: {
    ...typography.captionStrong,
    fontVariant: ['tabular-nums'],
  },
  sessionList: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  sessionRow: {
    flexDirection: 'column',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  weightInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
  },
  weightInputLabel: {
    ...typography.captionStrong,
    width: 22,
  },
  weightInput: {
    flex: 1,
    maxWidth: 100,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    ...typography.caption,
  },
  sessionRowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  setStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  setStepperLabel: {
    ...typography.captionStrong,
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
  historyCard: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  historyTitle: {
    ...typography.bodyStrong,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  historyLeft: {
    flex: 1,
    minWidth: 0,
  },
  historyRight: {
    alignItems: 'flex-end',
  },
  historyWorkout: {
    ...typography.captionStrong,
  },
  historyOutcome: {
    ...typography.captionStrong,
    textTransform: 'capitalize',
  },
  historyMetaText: {
    ...typography.caption,
  },
});

const v2styles = StyleSheet.create({
  heroStack: {
    gap: 14,
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 6,
  },
  statsColumn: {
    flex: 1,
    gap: 14,
  },
  progressBlock: {
    marginTop: 14,
  },
  weekBlock: {
    marginTop: 14,
  },
  legacyStrip: {
    marginBottom: spacing.md,
  },
  legacyStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});

