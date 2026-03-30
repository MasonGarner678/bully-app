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
import { CollapsibleChecklist } from '@/components/ui/CollapsibleChecklist';
import { WeeklyPlanner } from '@/components/ui/WeeklyPlanner';
import { StudyCalendar } from '@/components/ui/StudyCalendar';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { GymDashboardSection } from '@/components/mode/GymDashboardSection';
import { HomeHeroBand } from '@/components/hero/HomeHeroBand';
import { MoneyHeroStreakStrip } from '@/components/hero/MoneyHeroStreakStrip';
import {
  GymHeroStreakStrip,
  SchoolHeroStreakStrip,
  DefaultHeroStreakStrip,
} from '@/components/hero/CompactHeroStreaks';
import { FinanceTrainerSection, FinanceRealityHeroCard } from '@/components/finance';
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
import { useStudyProgress } from '@/hooks/useStudyProgress';
import { useDeadlines } from '@/hooks/useDeadlines';
import { useFinance } from '@/hooks/useFinance';
import { useDisciplineScore } from '@/hooks/useDisciplineScore';
import { DisciplineScoreStrip } from '@/components/discipline/DisciplineScoreStrip';
import { recordGymExerciseCheckoff, recordWorkoutOutcome } from '@/lib/discipline';
import { getTodayDateStr } from '@/lib/taskStorage';
import { buildFinanceCoachReality } from '@/lib/financeInsights';
import { FINANCE_MODE_SUBLINES } from '@/data/financeCopy';
import {
  getPlanForDate,
  getWorkoutById,
  getWorkoutsByCategory,
  createEmptyCustomWorkout,
  type GymWorkout,
  type GymWorkoutCategory,
} from '@/data/gymWorkouts';
import { useAppearance } from '@/contexts/AppearanceContext';
import { setGymCustomWorkoutBridge } from '@/lib/gymCustomWorkoutBridge';
import { ModeAccentCard } from '@/components/ui/ModeAccentCard';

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
  const [moneySloganIndex, setMoneySloganIndex] = useState(0);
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
  const [selectedStudyDate, setSelectedStudyDate] = useState<Date>(new Date());
  const [workoutOutcomeRev, setWorkoutOutcomeRev] = useState(0);
  const hasSeededGymTasks = useRef(false);
  const customWorkoutRef = useRef(customWorkout);
  customWorkoutRef.current = customWorkout;

  const { selectedModeId, bullyIntensity, isLoading } = useStoredPreferences();
  const { palette, isDark, toggle: toggleAppearance } = useAppearance();
  const mode = getModeById(selectedModeId ?? undefined);
  const accent = getModeAccent(mode);
  const isGym = selectedModeId === 'gym';
  const isSchool = selectedModeId === 'school';
  const isMoney = selectedModeId === 'money';
  /** Hero shows compact mode pill + streak for gym, school, money; no big cards below */
  const heroModeLayout = isGym || isSchool || isMoney;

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
    : isSchool
      ? selectedStudyDate.toISOString().slice(0, 10)
      : null;
  const { tasks, summary, toggleTask, addTask, removeTask, isLoading: tasksLoading } = useTodayTasks(
    selectedModeId ?? null,
    dateStrOverride
  );
  const { streak, updateFromCompletion } = useStreak();
  const { state: financeState, derived: financeDerived } = useFinance();
  const {
    sessionsToday: studySessionsToday,
    recordSession: recordStudySession,
    getSessionsForDate: getStudySessionsForDate,
  } = useStudyProgress();
  const {
    deadlines,
    addDeadline,
    updateDeadline,
    deleteDeadline,
    getForDate: getDeadlinesForDate,
  } = useDeadlines();
  const disciplineActivityKey = [
    summary.completed,
    summary.total,
    studySessionsToday,
    workoutOutcomeRev,
  ].join('|');
  const {
    result: disciplineResult,
    weeklyAverage: disciplineWeekAvg,
    checkedInToday,
    isLoading: disciplineLoading,
    scoreIncreased,
    consumeScoreIncreased,
  } = useDisciplineScore(financeState, disciplineActivityKey);

  const heroSloganLine = isMoney
    ? FINANCE_MODE_SUBLINES[moneySloganIndex % FINANCE_MODE_SUBLINES.length]
    : SLOGANS[sloganIndex % SLOGANS.length];

  const heroStreakSlot = React.useMemo(() => {
    if (isMoney && financeState) {
      return (
        <MoneyHeroStreakStrip palette={palette} accentColor={accent} streak={financeState.streak} />
      );
    }
    if (isGym) {
      return <GymHeroStreakStrip palette={palette} accentColor={accent} streakDays={streak.current} />;
    }
    if (isSchool) {
      return (
        <SchoolHeroStreakStrip
          palette={palette}
          accentColor={accent}
          sessionsToday={studySessionsToday}
          streakDays={streak.current}
        />
      );
    }
    return <DefaultHeroStreakStrip palette={palette} accentColor={accent} streakDays={streak.current} />;
  }, [isMoney, isGym, isSchool, financeState, palette, accent, streak.current, studySessionsToday]);

  const rate = summary.completionRate;

  useEffect(() => {
    setGymCustomWorkoutBridge({
      getCustomWorkout: () => customWorkoutRef.current,
      setCustomWorkout,
      focusCustomWorkoutTab: () => {
        setSelectedGymCategory('custom');
        setSelectedWorkoutId(null);
      },
    });
    return () => setGymCustomWorkoutBridge(null);
  }, []);

  const openGymExerciseSearch = useCallback(() => {
    router.push('/gym-exercise-search');
  }, [router]);

  // Rotating slogan (non–money modes)
  useEffect(() => {
    if (isMoney) return;
    const id = setInterval(() => {
      setSloganIndex((i) => (i + 1) % SLOGANS.length);
    }, 3000);
    return () => clearInterval(id);
  }, [isMoney]);

  // Money mode: finance trainer lines in hero
  useEffect(() => {
    if (!isMoney) return;
    const id = setInterval(() => {
      setMoneySloganIndex((i) => (i + 1) % FINANCE_MODE_SUBLINES.length);
    }, 4000);
    return () => clearInterval(id);
  }, [isMoney]);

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
        checkedInToday: disciplineLoading ? true : checkedInToday,
        disciplineScore: disciplineLoading ? undefined : disciplineResult.score,
      }),
    [
      selectedModeId,
      bullyIntensity,
      streak.current,
      summary.completed,
      summary.total,
      checkedInToday,
      disciplineResult.score,
      disciplineLoading,
    ]
  );

  /** Money: ledger-driven coach copy updates when spend / tags change (behavior loop). */
  const realityCardMessage = React.useMemo(() => {
    if (isMoney && financeState && financeDerived) {
      return buildFinanceCoachReality(financeState, financeDerived.spentMonth);
    }
    return bullyOutput.message;
  }, [
    isMoney,
    financeState,
    financeDerived,
    bullyOutput.message,
    financeState?.expenses?.length,
    financeDerived?.spentMonth,
  ]);

  const handleAddTask = useCallback(async () => {
    const title = newTaskTitle.trim();
    if (title) {
      await addTask(title);
      setNewTaskTitle('');
      setAddTaskVisible(false);
    }
  }, [newTaskTitle, addTask]);

  const tasksChecklistContent = tasksLoading ? (
    <View style={styles.tasksLoading}>
      <ActivityIndicator size="small" color={accent} />
      <Text style={[styles.tasksLoadingText, { color: palette.textMuted }]}>Loading…</Text>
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
          palette={palette}
          isDark={isDark}
          accentColor={accent}
        />
      ))}
      {addTaskVisible ? (
        <View style={styles.addTaskRow}>
          <TextInput
                style={[styles.addTaskInput, { borderColor: accent, color: palette.text, backgroundColor: palette.card }]}
                placeholder="Task title"
                placeholderTextColor={palette.textMuted}
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                onSubmitEditing={handleAddTask}
                autoFocus
                returnKeyType="done"
              />
          <Pressable style={[styles.addTaskBtn, { backgroundColor: accent }]} onPress={handleAddTask}>
            <Text style={[styles.addTaskBtnText, { color: '#fafafa' }]}>Add</Text>
          </Pressable>
          <Pressable onPress={() => setAddTaskVisible(false)} style={styles.cancelBtn}>
            <Text style={[styles.cancelBtnText, { color: palette.textMuted }]}>Cancel</Text>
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
  );

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={accent} />
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const heroHeight = 200;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={[styles.keyboard, { backgroundColor: palette.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={[styles.scroll, { backgroundColor: palette.background }]}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.hero, { minHeight: heroHeight }]}>
            <LinearGradient
              colors={getHeroGradientColors(selectedModeId ?? undefined, isDark)}
              style={StyleSheet.absoluteFill}
            />
            {isMoney && (
              <LinearGradient
                colors={['rgba(34, 197, 94, 0.14)', 'transparent']}
                style={styles.moneyHeroGlow}
                pointerEvents="none"
              />
            )}
            <View style={styles.heroContent}>
              {mode ? (
                <HomeHeroBand
                  palette={palette}
                  accentColor={accent}
                  isDark={isDark}
                  onToggleTheme={toggleAppearance}
                  onPressMode={() => router.push('/modes')}
                  modeTitle={mode.title}
                  modeIconName={MODE_ICON_MAP[mode.icon] ?? 'circle'}
                  sloganLine={heroSloganLine}
                  dateLabel={getTodayLabel()}
                  focusLine={
                    isGym && gymDayPlan ? `Today's focus: ${gymDayPlan.name}` : undefined
                  }
                  onGymExerciseSearch={isGym ? openGymExerciseSearch : undefined}
                  streakSlot={heroStreakSlot}
                />
              ) : null}
            </View>
          </View>

          <View style={[styles.cardsWrap, { marginTop: -24 }]}>
            {/* Weekly planner */}
            {isGym && (
              <ModeAccentCard
                palette={palette}
                accentColor={accent}
                isDark={isDark}
                style={[styles.card, styles.section]}
              >
                <View style={styles.sectionCardPad}>
                  <WeeklyPlanner
                    selectedDate={selectedDate}
                    onSelectDate={setSelectedDate}
                    accentColor={accent}
                  />
                </View>
              </ModeAccentCard>
            )}

            {/* Mode-specific tools */}
            {selectedModeId === 'gym' && (
              <GymDashboardSection
                accentColor={accent}
                palette={palette}
                isDark={isDark}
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
                    void recordWorkoutOutcome(getTodayDateStr(), 'started').then(() =>
                      setWorkoutOutcomeRev((n) => n + 1)
                    );
                    setActiveWorkoutSession(displayWorkout);
                    setSessionExerciseCompleted(displayWorkout.exercises.map(() => false));
                  }
                }}
                activeWorkoutSession={activeWorkoutSession}
                sessionExerciseCompleted={sessionExerciseCompleted}
                onToggleSessionExercise={(index) => {
                  setSessionExerciseCompleted((prev) => {
                    const next = [...prev];
                    if (index >= 0 && index < next.length) {
                      const was = next[index];
                      next[index] = !next[index];
                      if (!was && next[index]) {
                        void recordGymExerciseCheckoff(getTodayDateStr()).then(() =>
                          setWorkoutOutcomeRev((n) => n + 1)
                        );
                      }
                    }
                    return next;
                  });
                }}
                onCloseSession={(outcome) => {
                  void recordWorkoutOutcome(
                    getTodayDateStr(),
                    outcome === 'completed' ? 'completed' : 'abandoned'
                  ).then(() => setWorkoutOutcomeRev((n) => n + 1));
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
                onOpenExerciseSearch={openGymExerciseSearch}
              />
            )}
            {selectedModeId === 'money' && (
              <FinanceTrainerSection accentColor={accent} palette={palette} isDark={isDark} />
            )}
            {selectedModeId === 'school' && (
              <StudentDashboardSection
                accentColor={accent}
                palette={palette}
                isDark={isDark}
                sessionsToday={studySessionsToday}
                onStudySessionComplete={(methodId) => recordStudySession(methodId)}
                selectedStudyDate={selectedStudyDate}
                deadlines={deadlines}
                onAddDeadline={addDeadline}
                onUpdateDeadline={updateDeadline}
                onDeleteDeadline={deleteDeadline}
              />
            )}

            {isSchool && (
              <ModeAccentCard
                palette={palette}
                accentColor={accent}
                isDark={isDark}
                style={[styles.card, styles.section]}
              >
                <View style={styles.sectionCardPad}>
                  <StudyCalendar
                    selectedDate={selectedStudyDate}
                    onSelectDate={setSelectedStudyDate}
                    accentColor={accent}
                    palette={palette}
                    getSessionsForDate={getStudySessionsForDate}
                    tasksCountForSelectedDay={summary.total}
                    deadlinesForSelectedDay={getDeadlinesForDate(
                      selectedStudyDate.toISOString().slice(0, 10)
                    )}
                  />
                </View>
              </ModeAccentCard>
            )}

            {mode && !heroModeLayout && (
              <ModeAccentCard
                palette={palette}
                accentColor={accent}
                isDark={isDark}
                style={[styles.card, styles.section]}
              >
                <View style={styles.streakCardPad}>
                  <View style={styles.streakHeaderRow}>
                    <Text style={[styles.streakLabel, { color: accent }]}>Streak</Text>
                    <Text style={[styles.streakMeta, { color: palette.textSecondary }]}>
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
                        <Text style={[styles.streakValue, { color: palette.text }]}>{streak.current}</Text>
                        <Text style={[styles.streakSub, { color: palette.textMuted }]}>current</Text>
                      </View>
                      <View style={styles.streakInline}>
                        <Text style={[styles.streakValue, { color: palette.text }]}>{streak.longest}</Text>
                        <Text style={[styles.streakSub, { color: palette.textMuted }]}>longest</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </ModeAccentCard>
            )}

            {mode && !heroModeLayout && (
              <ModeAccentCard palette={palette} accentColor={accent} isDark={isDark} style={styles.card}>
                <Pressable
                  style={({ pressed }) => [styles.modeCardInner, pressed && styles.pressed]}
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
                    <Text style={[styles.modeLabel, { color: palette.textMuted }]}>FOCUS MODE</Text>
                    <Text style={[styles.modeTitle, { color: accent }]}>{mode.title}</Text>
                    <Text style={[styles.modeDesc, { color: palette.textSecondary }]}>
                      {mode.shortDescription}
                    </Text>
                  </View>
                  <MaterialIcons name="chevron-right" size={20} color={palette.textMuted} />
                </Pressable>
              </ModeAccentCard>
            )}

            {!isMoney && (
              <View
                style={styles.section}
                onLayout={(e) => {
                  tasksSectionY.current = e.nativeEvent.layout.y;
                }}
              >
                <ModeAccentCard
                  palette={palette}
                  accentColor={accent}
                  isDark={isDark}
                  style={[styles.card, styles.section]}
                >
                  <View style={styles.sectionCardPad}>
                    <CollapsibleChecklist
                      title={
                        isGym && gymDayPlan
                          ? `Checklist – ${gymDayPlan.name}`
                          : isSchool
                            ? `Checklist – ${selectedStudyDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`
                            : 'CHECKLIST'
                      }
                      completedCount={summary.completed}
                      totalCount={summary.total}
                      progress={rate}
                      fillColor={accent}
                      accentColor={accent}
                      trackColor={palette.border}
                      metaColor={palette.textSecondary}
                      collapsible={isSchool || isGym}
                      defaultExpanded={!isSchool && !isGym}
                      animateCollapse={isGym}
                    >
                      {tasksChecklistContent}
                    </CollapsibleChecklist>
                  </View>
                </ModeAccentCard>
              </View>
            )}

            {isMoney && (
              <View
                style={[styles.section, styles.moneyChecklistSection]}
                onLayout={(e) => {
                  tasksSectionY.current = e.nativeEvent.layout.y;
                }}
              >
                <ModeAccentCard
                  palette={palette}
                  accentColor={accent}
                  isDark={isDark}
                  style={[styles.card, styles.section]}
                >
                  <View style={[styles.sectionCardPad, styles.moneyChecklistPad]}>
                    <CollapsibleChecklist
                      title="CHECKLIST"
                      completedCount={summary.completed}
                      totalCount={summary.total}
                      progress={rate}
                      fillColor={accent}
                      accentColor={accent}
                      trackColor={palette.border}
                      metaColor={palette.textSecondary}
                      collapsible
                      defaultExpanded={false}
                      animateCollapse
                    >
                      {tasksChecklistContent}
                    </CollapsibleChecklist>
                  </View>
                </ModeAccentCard>
              </View>
            )}

            {isMoney ? (
              <FinanceRealityHeroCard
                message={realityCardMessage}
                accentColor={accent}
                messageColor={palette.text}
                palette={palette}
                isDark={isDark}
              />
            ) : (
              <BullyMessageCard
                message={realityCardMessage}
                accentColor={accent}
                textColor={palette.text}
                palette={palette}
                isDark={isDark}
                style={styles.card}
              />
            )}

            {!disciplineLoading && mode && (
              <DisciplineScoreStrip
                score={disciplineResult.score}
                statusLabel={disciplineResult.statusLabel}
                accentColor={accent}
                streakDays={isMoney ? (financeState?.streak.current ?? 0) : streak.current}
                weeklyAverage={disciplineWeekAvg}
                didIncrease={scoreIncreased}
                onConsumeIncrease={consumeScoreIncreased}
                surfaceColor={palette.surfaceElevated}
                baseBorderColor={palette.border}
                titleColor={palette.textSecondary}
                statusColor={palette.textMuted}
                weekAvgColor={palette.textMuted}
                trackColor={palette.border}
              />
            )}

            {/* Quick actions */}
            <View style={styles.actions}>
              {isMoney ? (
                <>
                  <PrimaryButton
                    title="Check in"
                    onPress={() => router.push('/finance/check-in' as never)}
                    style={StyleSheet.flatten([styles.primaryAction, { backgroundColor: accent }])}
                  />
                  <View style={styles.secondaryRow}>
                    <SecondaryButton
                      title="View progress"
                      onPress={() => router.push('/(tabs)/progress')}
                      style={StyleSheet.flatten([styles.secondaryAction, { borderColor: accent }])}
                      labelColor={palette.text}
                    />
                    <SecondaryButton
                      title="Change mode"
                      onPress={() => router.push('/modes')}
                      style={StyleSheet.flatten([styles.secondaryAction, { borderColor: accent }])}
                      labelColor={palette.text}
                    />
                  </View>
                </>
              ) : (
                <>
                  <PrimaryButton
                    title="Check in"
                    onPress={() => router.push('/daily-check-in' as never)}
                    style={StyleSheet.flatten([styles.primaryAction, { backgroundColor: accent }])}
                  />
                  <View style={styles.secondaryRow}>
                    <SecondaryButton
                      title="View progress"
                      onPress={() => router.push('/(tabs)/progress')}
                      style={StyleSheet.flatten([styles.secondaryAction, { borderColor: accent }])}
                      labelColor={palette.text}
                    />
                    <SecondaryButton
                      title="Change mode"
                      onPress={() => router.push('/modes')}
                      style={StyleSheet.flatten([styles.secondaryAction, { borderColor: accent }])}
                      labelColor={palette.text}
                    />
                  </View>
                </>
              )}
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
  moneyHeroGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '52%',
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
  heroProgressCombined: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  heroProgressCombinedText: {
    ...typography.captionStrong,
  },

  cardsWrap: { paddingHorizontal: spacing.lg },
  card: { marginBottom: spacing.md },
  sectionCardPad: { padding: spacing.lg },
  streakCardPad: { padding: spacing.lg },
  moneyChecklistPad: { paddingVertical: spacing.md },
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

  modeCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.md,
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
  moneyChecklistSection: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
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
