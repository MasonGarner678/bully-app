import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { TaskCard, BullyMessageCard } from '@/components/cards';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { WeeklyPlanner } from '@/components/ui/WeeklyPlanner';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { GymDashboardSection } from '@/components/mode/GymDashboardSection';
import { FinanceDashboardSection } from '@/components/mode/FinanceDashboardSection';
import { StudentDashboardSection } from '@/components/mode/StudentDashboardSection';
import { theme } from '@/lib/theme';
import { getHeroGradientColors } from '@/lib/heroGradient';
import { getModeById } from '@/data/modes';
import { LinearGradient } from 'expo-linear-gradient';
import { getTodayLabel } from '@/lib/utils';
import { getBullyMessageForDay } from '@/lib/bullyEngine';
import { useStoredPreferences } from '@/hooks/useStoredPreferences';
import { useTodayTasks } from '@/hooks/useTodayTasks';
import { useStreak } from '@/hooks/useStreak';
import {
  getPlanForDate,
  getWorkoutById,
  getWorkoutsByCategory,
  createEmptyCustomWorkout,
  type GymWorkout,
  type GymWorkoutCategory,
} from '@/data/gymWorkouts';

const { colors, spacing, typography, borderRadius, cardShadow } = theme;

const SLOGANS = [
  'No excuses.',
  'Do the work.',
  'Earn it.',
  'Results only.',
  'Still behind.',
];

const MODE_ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

function getModeAccent(mode: ReturnType<typeof getModeById>): string {
  return mode?.primaryColor ?? mode?.color ?? colors.accent;
}

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const tasksSectionY = useRef(0);
  const [sloganIndex, setSloganIndex] = useState(0);
  const [addTaskVisible, setAddTaskVisible] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [selectedGymCategory, setSelectedGymCategory] = useState<GymWorkoutCategory>('chest');
  const [activeWorkoutSession, setActiveWorkoutSession] = useState<GymWorkout | null>(null);
  const [sessionExerciseCompleted, setSessionExerciseCompleted] = useState<boolean[]>([]);
  const [customWorkout, setCustomWorkout] = useState<GymWorkout>(() => createEmptyCustomWorkout());
  const [editedWorkouts, setEditedWorkouts] = useState<Record<string, GymWorkout>>({});
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const hasSeededGymTasks = useRef(false);

  const { selectedModeId, bullyIntensity, isLoading } = useStoredPreferences();
  const mode = getModeById(selectedModeId ?? undefined);
  const accent = getModeAccent(mode);
  const isGym = selectedModeId === 'gym';

  const gymDayPlan = isGym ? getPlanForDate(selectedDate) : null;
  const displayWorkout: GymWorkout | null = isGym
    ? selectedGymCategory === 'custom'
      ? customWorkout
      : (editedWorkouts[selectedWorkoutId ?? ''] ?? getWorkoutById(selectedWorkoutId) ?? null)
    : null;
  const workoutsForCategory: GymWorkout[] = isGym
    ? getWorkoutsByCategory(selectedGymCategory)
    : [];

  const dateStrOverride = isGym
    ? selectedDate.toISOString().slice(0, 10)
    : null;
  const { tasks, summary, toggleTask, addTask, removeTask, isLoading: tasksLoading } = useTodayTasks(
    selectedModeId ?? null,
    dateStrOverride
  );
  const { streak, updateFromCompletion } = useStreak();

  const rate = summary.completionRate;

  // Rotating slogan
  useEffect(() => {
    const id = setInterval(() => {
      setSloganIndex((i) => (i + 1) % SLOGANS.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // Sync selected workout and reset per-day seed when gym day changes.
  useEffect(() => {
    if (isGym && gymDayPlan) {
      setSelectedWorkoutId(gymDayPlan.defaultWorkoutId);
      const workout = getWorkoutById(gymDayPlan.defaultWorkoutId);
      if (workout) {
        setSelectedGymCategory(workout.category);
      }
      hasSeededGymTasks.current = false;
    }
  }, [isGym, gymDayPlan?.defaultWorkoutId, dateStrOverride]);

  // Update streak when today's completion changes (once per day in storage)
  const prevSummary = useRef({ completed: 0, total: 0 });
  useEffect(() => {
    if (summary.total !== prevSummary.current.total || summary.completed !== prevSummary.current.completed) {
      prevSummary.current = { completed: summary.completed, total: summary.total };
      updateFromCompletion(rate, summary.total);
    }
  }, [summary.completed, summary.total, rate, updateFromCompletion]);

  // Seed gym checklist for the selected day when that day has no tasks yet.
  useEffect(() => {
    if (!isGym || !gymDayPlan) return;
    if (tasksLoading) return;
    if (tasks.length > 0) return;
    if (hasSeededGymTasks.current) return;
    hasSeededGymTasks.current = true;
    (async () => {
      for (const title of gymDayPlan.checklistTemplate) {
        await addTask(title);
      }
    })();
  }, [isGym, gymDayPlan, tasksLoading, tasks.length, addTask]);

  const bullyOutput = React.useMemo(
    () =>
      getBullyMessageForDay({
        modeId: selectedModeId ?? 'gym',
        intensity: bullyIntensity ?? 'medium',
        currentStreak: streak.current,
        completedToday: summary.completed,
        totalToday: summary.total,
      }),
    [selectedModeId, bullyIntensity, streak.current, summary.completed, summary.total]
  );

  const handleAddTask = useCallback(async () => {
    const title = newTaskTitle.trim();
    if (title) {
      await addTask(title);
      setNewTaskTitle('');
      setAddTaskVisible(false);
    }
  }, [newTaskTitle, addTask]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={accent} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const heroHeight = 190;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero header: soft gradient fade per mode */}
          <View style={[styles.hero, { height: heroHeight }]}>
            <LinearGradient
              colors={getHeroGradientColors(selectedModeId ?? undefined)}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroContent}>
              <View style={styles.heroTopRow}>
                <View>
                  <Text style={styles.heroTitle}>Bully</Text>
                  <Text style={[styles.heroSlogan, { color: accent }]}>
                    {SLOGANS[sloganIndex]}
                  </Text>
                  <Text style={styles.heroDate}>{getTodayLabel()}</Text>
                  {isGym && gymDayPlan && (
                    <Text style={[styles.heroFocus, { color: accent }]}>
                      Today&apos;s focus: {gymDayPlan.name}
                    </Text>
                  )}
                </View>
                {mode && (
                  <View style={styles.heroRight}>
                    {/* Compact mode switch */}
                    <Pressable
                      style={({ pressed }) => [
                        styles.modePill,
                        { borderColor: accent },
                        pressed && styles.pressed,
                      ]}
                      onPress={() => router.push('/modes')}
                    >
                      <MaterialIcons
                        name={MODE_ICON_MAP[mode.icon] ?? 'circle'}
                        size={16}
                        color={accent}
                      />
                      <Text style={[styles.modePillLabel, { color: accent }]}>{mode.title}</Text>
                      <MaterialIcons name="expand-more" size={16} color={accent} />
                    </Pressable>
                    {/* Compact streak widget for gym */}
                    {isGym && (
                      <View style={styles.heroStreak}>
                        <MaterialIcons
                          name="local-fire-department"
                          size={18}
                          color={accent}
                        />
                        <View>
                          <Text style={styles.heroStreakLabel}>Gym streak</Text>
                          <Text style={styles.heroStreakValue}>
                            {streak.current} day{streak.current === 1 ? '' : 's'}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Cards: overlap hero */}
          <View style={[styles.cardsWrap, { marginTop: -24 }]}>
            {/* Weekly planner (gym uses it as workout calendar) */}
            {isGym && (
              <View style={[styles.sectionCard, styles.card]}>
                <WeeklyPlanner
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  accentColor={accent}
                />
              </View>
            )}

            {/* 1. Reality Check */}
            <BullyMessageCard
              message={bullyOutput.message}
              accentColor={accent}
              style={styles.card}
            />

            {/* 2. Streak (full card for non-gym modes) */}
            {!isGym && (
            <View style={[styles.streakCard, styles.card]}>
              <View style={styles.streakHeaderRow}>
                <Text style={[styles.streakLabel, { color: accent }]}>Streak</Text>
                <Text style={styles.streakMeta}>
                  {streak.current} day{streak.current === 1 ? '' : 's'} in a row
                </Text>
              </View>
              <View style={styles.streakRow}>
                <ProgressRing
                  progress={
                    streak.longest > 0 ? Math.round((streak.current / streak.longest) * 100) : 0
                  }
                  size={68}
                  strokeWidth={6}
                  fillColor={accent}
                />
                <View style={styles.streakTextCol}>
                  <View style={styles.streakInline}>
                    <MaterialIcons name="local-fire-department" size={20} color={accent} />
                    <Text style={styles.streakValue}>{streak.current}</Text>
                    <Text style={styles.streakSub}>current</Text>
                  </View>
                  <View style={styles.streakInline}>
                    <Text style={styles.streakValue}>{streak.longest}</Text>
                    <Text style={styles.streakSub}>longest</Text>
                  </View>
                </View>
              </View>
            </View>
            )}

            {/* Focus mode row (non-gym only; gym uses compact pill in header) */}
            {mode && !isGym && (
              <Pressable
                style={({ pressed }) => [
                  styles.modeCard,
                  { borderColor: accent },
                  pressed && styles.pressed,
                ]}
                onPress={() => router.push('/modes')}
              >
                <View style={[styles.modeIconWrap, { backgroundColor: `${accent}22` }]}>
                  <MaterialIcons
                    name={MODE_ICON_MAP[mode.icon] ?? 'circle'}
                    size={24}
                    color={accent}
                  />
                </View>
                <View style={styles.modeText}>
                  <Text style={styles.modeLabel}>FOCUS MODE</Text>
                  <Text style={[styles.modeTitle, { color: accent }]}>{mode.title}</Text>
                  <Text style={styles.modeDesc}>{mode.shortDescription}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
              </Pressable>
            )}

            {/* 3. Checklist */}
            <View
              style={styles.section}
              onLayout={(e) => {
                tasksSectionY.current = e.nativeEvent.layout.y;
              }}
            >
              <View style={[styles.sectionCard, styles.card]}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: accent }]}>
                    {isGym && gymDayPlan ? `Checklist – ${gymDayPlan.name}` : 'CHECKLIST'}
                  </Text>
                  <Text style={styles.sectionMeta}>
                    {summary.completed}/{summary.total}
                  </Text>
                </View>
                <ProgressBar
                  progress={rate}
                  fillColor={rate >= 100 ? colors.success : accent}
                  style={styles.sectionBar}
                />
                {tasksLoading ? (
                  <View style={styles.tasksLoading}>
                    <ActivityIndicator size="small" color={accent} />
                    <Text style={styles.tasksLoadingText}>Loading…</Text>
                  </View>
                ) : (
                  <>
                    {tasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onToggle={(t) => toggleTask(t)}
                        onDelete={removeTask}
                        style={styles.taskCard}
                      />
                    ))}
                    {addTaskVisible ? (
                      <View style={styles.addTaskRow}>
                        <TextInput
                          style={[styles.addTaskInput, { borderColor: accent }]}
                          placeholder="Task title"
                          placeholderTextColor={colors.textMuted}
                          value={newTaskTitle}
                          onChangeText={setNewTaskTitle}
                          onSubmitEditing={handleAddTask}
                          autoFocus
                          returnKeyType="done"
                        />
                        <Pressable
                          style={[styles.addTaskBtn, { backgroundColor: accent }]}
                          onPress={handleAddTask}
                        >
                          <Text style={styles.addTaskBtnText}>Add</Text>
                        </Pressable>
                        <Pressable onPress={() => setAddTaskVisible(false)} style={styles.cancelBtn}>
                          <Text style={styles.cancelBtnText}>Cancel</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        style={[styles.addTaskTrigger, { borderColor: accent }]}
                        onPress={() => setAddTaskVisible(true)}
                      >
                        <MaterialIcons name="add" size={20} color={accent} />
                        <Text style={[styles.addTaskTriggerText, { color: accent }]}>Add task</Text>
                      </Pressable>
                    )}
                  </>
                )}
              </View>
            </View>

            {/* Mode-specific mini-app sections */}
            {selectedModeId === 'gym' && (
              <GymDashboardSection
                accentColor={accent}
                selectedCategory={selectedGymCategory}
                onSelectCategory={(cat) => {
                  setSelectedGymCategory(cat);
                  if (cat === 'custom') {
                    setSelectedWorkoutId(null);
                  } else {
                    const list = getWorkoutsByCategory(cat);
                    setSelectedWorkoutId(list[0]?.id ?? null);
                  }
                }}
                workoutsForCategory={workoutsForCategory}
                selectedWorkout={displayWorkout}
                onSelectWorkout={(id) => setSelectedWorkoutId(id)}
                onStartWorkout={() => {
                  if (displayWorkout) {
                    setActiveWorkoutSession(displayWorkout);
                    setSessionExerciseCompleted(displayWorkout.exercises.map(() => false));
                  }
                }}
                activeWorkoutSession={activeWorkoutSession}
                sessionExerciseCompleted={sessionExerciseCompleted}
                onToggleSessionExercise={(index) => {
                  setSessionExerciseCompleted((prev) => {
                    const next = [...prev];
                    if (index >= 0 && index < next.length) next[index] = !next[index];
                    return next;
                  });
                }}
                onCloseSession={() => {
                  setActiveWorkoutSession(null);
                  setSessionExerciseCompleted([]);
                }}
                customWorkout={customWorkout}
                onCustomWorkoutChange={setCustomWorkout}
                editingWorkoutId={editingWorkoutId}
                workoutToEdit={
                  editingWorkoutId
                    ? (editedWorkouts[editingWorkoutId] ?? getWorkoutById(editingWorkoutId) ?? null)
                    : null
                }
                onOpenEdit={(id) => setEditingWorkoutId(id)}
                onCloseEdit={() => setEditingWorkoutId(null)}
                onSaveEditedWorkout={(id, workout) => {
                  setEditedWorkouts((prev) => ({ ...prev, [id]: workout }));
                  setEditingWorkoutId(null);
                }}
                onResetWorkout={(id) => {
                  setEditedWorkouts((prev) => {
                    const next = { ...prev };
                    delete next[id];
                    return next;
                  });
                  setEditingWorkoutId(null);
                }}
                getDefaultWorkout={getWorkoutById}
              />
            )}
            {selectedModeId === 'money' && <FinanceDashboardSection accentColor={accent} />}
            {selectedModeId === 'school' && <StudentDashboardSection accentColor={accent} />}

            {/* Quick actions */}
            <View style={styles.actions}>
              <PrimaryButton
                title="Check in"
                onPress={() => {
                  scrollRef.current?.scrollTo({
                    y: tasksSectionY.current - 24,
                    animated: true,
                  });
                }}
                style={StyleSheet.flatten([styles.primaryAction, { backgroundColor: accent }])}
              />
              <View style={styles.secondaryRow}>
                <SecondaryButton
                  title="View progress"
                  onPress={() => router.push('/(tabs)/progress')}
                  style={StyleSheet.flatten([styles.secondaryAction, { borderColor: accent }])}
                />
                <SecondaryButton
                  title="Change mode"
                  onPress={() => router.push('/modes')}
                  style={StyleSheet.flatten([styles.secondaryAction, { borderColor: accent }])}
                />
              </View>
            </View>

            <View style={styles.bottomSpacer} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  keyboard: { flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  loadingText: { ...typography.body, color: colors.textMuted },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  pressed: { opacity: 0.92 },

  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  heroContent: {
    zIndex: 1,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  heroTitle: {
    ...typography.hero,
    color: colors.text,
  },
  heroSlogan: {
    ...typography.body,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  heroDate: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
  heroFocus: {
    ...typography.captionStrong,
    marginTop: spacing.xs,
  },
  heroRight: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  heroStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
  },
  heroStreakLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  heroStreakValue: {
    ...typography.captionStrong,
    color: colors.text,
  },

  cardsWrap: { paddingHorizontal: spacing.lg },
  card: { marginBottom: spacing.md },

  streakCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  streakLabel: {
    ...typography.label,
  },
  streakHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  streakMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  streakRow: { flexDirection: 'row', alignItems: 'center' },
  streakTextCol: {
    flex: 1,
    marginLeft: spacing.md,
    gap: spacing.xs,
  },
  streakInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  streakValue: { ...typography.h2, color: colors.text },
  streakSub: { ...typography.caption, color: colors.textMuted },

  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    gap: spacing.md,
    ...cardShadow,
  },
  modeIconWrap: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: { flex: 1 },
  modeLabel: { ...typography.label, color: colors.textMuted, marginBottom: 4 },
  modeTitle: { ...typography.h3, marginBottom: 4 },
  modeDesc: { ...typography.caption, color: colors.textSecondary },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  modePillLabel: {
    ...typography.captionStrong,
  },

  section: { marginBottom: spacing.md },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  sectionTitle: { ...typography.label },
  sectionMeta: { ...typography.captionStrong, color: colors.textSecondary },
  sectionBar: { marginBottom: spacing.md },
  tasksLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  tasksLoadingText: { ...typography.caption, color: colors.textMuted },
  taskCard: { marginBottom: spacing.sm },
  addTaskTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
  },
  addTaskTriggerText: { ...typography.bodyStrong },
  addTaskRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  addTaskInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    color: colors.text,
  },
  addTaskBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  addTaskBtnText: { ...typography.bodyStrong, color: colors.text },
  cancelBtn: { paddingVertical: spacing.sm },
  cancelBtnText: { ...typography.caption, color: colors.textMuted },
  placeholderText: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },

  actions: { gap: spacing.md, marginTop: spacing.section },
  primaryAction: {},
  secondaryRow: { flexDirection: 'row', gap: spacing.md },
  secondaryAction: { flex: 1 },

  bottomSpacer: { height: spacing.xxl },
});
