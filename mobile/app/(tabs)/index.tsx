import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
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
  LayoutAnimation,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { TaskCard } from '@/shared/ui/cards';
import { CollapsibleChecklist } from '@/features/dashboard/components/CollapsibleChecklist';
import { WeeklyPlanner } from '@/features/gym/components/WeeklyPlanner';
import { GymTodaysMissionCard } from '@/features/gym/components/GymTodaysMissionCard';
import { StudyCalendar } from '@/features/student/components/StudyCalendar';
import { GymDashboardSection } from '@/features/gym/components/GymDashboardSection';
import { HomeHeroBand } from '@/features/dashboard/components/hero/HomeHeroBand';
import { MoneyHeroStreakStrip } from '@/features/dashboard/components/hero/MoneyHeroStreakStrip';
import {
  GymHeroStreakStrip,
  SchoolHeroStreakStrip,
  DefaultHeroStreakStrip,
} from '@/features/dashboard/components/hero/CompactHeroStreaks';
import { FinanceTrainerSection } from '@/features/finance/components';
import { StudentDashboardSection } from '@/features/student/components/StudentDashboardSection';
import { theme } from '@/shared/theme/theme';
import {
  homeSectionGap,
  homeCardsOverlapHero,
  homeScrollBottomInset,
  homeScreenPadding,
  homeCardInnerPadding,
} from '@/shared/theme/homeLayout';
import { HomeSectionGroup } from '@/features/dashboard/components/HomeSectionGroup';
import { getHeroGradientSpec, getHeroSecondaryAccent } from '@/shared/theme/heroGradient';
import { HeroAmbientOrbs } from '@/features/dashboard/components/HeroAmbientOrbs';
import { getModeById } from '@/shared/data/modes';
import { LinearGradient } from 'expo-linear-gradient';
import { getTodayLabel } from '@/shared/utils/utils';
import { getRealityCheckMessage } from '@/shared/services/realityCheckEngine';
import { buildFinanceHeroRealityPool, buildMoneyRealityUserState } from '@/features/finance/services/financeHeroReality';
import { FinanceRotatingReality } from '@/features/finance/components/FinanceRotatingReality';
import { FinanceHeroSummary } from '@/features/finance/components/FinanceHeroSummary';
import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { useTodayTasks } from '@/features/dashboard/hooks/useTodayTasks';
import { useStreak } from '@/features/streaks/hooks/useStreak';
import { useStudyProgress } from '@/features/student/hooks/useStudyProgress';
import { useDeadlines } from '@/features/student/hooks/useDeadlines';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { useDisciplineScore } from '@/features/streaks/hooks/useDisciplineScore';
import { DisciplineScoreStrip } from '@/features/streaks/components/DisciplineScoreStrip';
import { recordGymExerciseCheckoff, recordWorkoutOutcome } from '@/features/streaks/services/discipline';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { addDaysToDateStr } from '@/features/dashboard/services/taskDateUtils';
import {
  getPlanForDate,
  getWorkoutById,
  getWorkoutsByCategory,
  createEmptyCustomWorkout,
  estimateWorkoutMinutes,
  getWorkoutKind,
  type GymWorkout,
  type GymWorkoutCategory,
} from '@/features/gym/data/gymWorkouts';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { setGymCustomWorkoutBridge } from '@/features/gym/services/gymCustomWorkoutBridge';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';
import { StreakWidget } from '@/features/streaks/components/StreakWidget';
import { getCompletedWorkoutsCount } from '@/features/gym/services/gymProgressStorage';
import { useGymOs } from '@/features/gym/contexts/GymOsContext';
import { weeklyCompletedWorkouts } from '@/features/gym/services/gymRealityCheck';
import { applyAdjustmentToWorkout, getAdaptiveSuggestion } from '@/features/gym/services/gymAdaptive';
import { getWorkoutDnaForCategory } from '@/features/gym/data/workoutDnaMap';
import type { TaskPriority, TaskRecurrence } from '@/shared/data/mock';
import { budgetPaceFromPercent } from '@/features/finance/services/financePace';
import {
  maybeNudgeNoActivity,
  notifyStreakAtRiskEvening,
  sendBehaviorNotification,
} from '@/shared/services/notificationService';
import { emitPlusPrompt } from '@/features/plus/plusEvents';
import {
  shouldOfferSevenDayPrompt,
  markSevenDayPromptConsumed,
  markPlusPromptShown,
} from '@/features/plus/services/plusPrompts';
import {
  loadGymWorkspaceState,
  pushRecentId,
  saveGymWorkspaceState,
  type GymLastSessionSummary,
} from '@/features/gym/services/gymWorkspaceStorage';
import { usePlusAccess } from '@/features/plus/hooks/usePlusAccess';
import {
  AppButton,
  AppCard,
  HeroStat,
  ProgressBar,
  RealityCheckCard,
  StreakRing,
  WeekDots,
  type RealityCheckSeverity,
} from '@/components/primitives';
import { useTheme } from '@/theme';
import type { RealityCheckCategory } from '@/shared/services/realityCheckEngine';

const { colors, spacing, typography, borderRadius } = theme;

function severityFromCategory(
  cat: RealityCheckCategory,
  streakDays: number,
  completionRate: number
): RealityCheckSeverity {
  if (cat === 'missed_lazy' || cat === 'regression') return 'savage';
  if (cat === 'warning') return 'warning';
  if (cat === 'progress' || cat === 'consistency') return 'chill';
  if (streakDays === 0 && completionRate < 0.25) return 'warning';
  return 'chill';
}

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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
  const [addTaskVisible, setAddTaskVisible] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [newTaskRecurrence, setNewTaskRecurrence] = useState<TaskRecurrence>('none');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [selectedGymCategory, setSelectedGymCategory] = useState<GymWorkoutCategory>('chest');
  const [gymCompletedAllTime, setGymCompletedAllTime] = useState(0);
  const [customWorkout, setCustomWorkout] = useState<GymWorkout>(() => createEmptyCustomWorkout());
  const [savedCustomWorkouts, setSavedCustomWorkouts] = useState<GymWorkout[]>([]);
  const [selectedCustomWorkoutId, setSelectedCustomWorkoutId] = useState<string | null>(null);
  const [editedWorkouts, setEditedWorkouts] = useState<Record<string, GymWorkout>>({});
  const [weeklyAssignments, setWeeklyAssignments] = useState<Partial<Record<number, string>>>({});
  const [favoriteWorkoutIds, setFavoriteWorkoutIds] = useState<string[]>([]);
  const [recentWorkoutIds, setRecentWorkoutIds] = useState<string[]>([]);
  const [gymLastSessionSummary, setGymLastSessionSummary] = useState<GymLastSessionSummary | null>(null);
  const [editingWorkoutId, setEditingWorkoutId] = useState<string | null>(null);
  const [selectedStudyDate, setSelectedStudyDate] = useState<Date>(new Date());
  const [scheduleExpanded, setScheduleExpanded] = useState(false);
  const [workoutOutcomeRev, setWorkoutOutcomeRev] = useState(0);
  const hasSeededGymTasks = useRef(false);
  const customWorkoutRef = useRef(customWorkout);
  customWorkoutRef.current = customWorkout;
  const gymWorkspaceHydrated = useRef(false);

  const gymOs = useGymOs();
  const { selectedModeId, isLoading } = useStoredPreferences();
  const { palette, isDark, toggle: toggleAppearance } = useAppearance();
  const themeV2 = useTheme();
  const { isPlus } = usePlusAccess();
  const mode = getModeById(selectedModeId ?? undefined);
  const accent = getModeAccent(mode);
  const isGym = selectedModeId === 'gym';
  const isSchool = selectedModeId === 'school';
  const isMoney = selectedModeId === 'money';
  /** Hero shows compact mode pill + streak for gym, school, money; no big cards below */
  const heroModeLayout = isGym || isSchool || isMoney;

  const gymDayPlan = isGym ? getPlanForDate(selectedDate) : null;
  const resolveWorkoutById = useCallback(
    (id: string | null | undefined): GymWorkout | null => {
      if (!id) return null;
      return (
        savedCustomWorkouts.find((workout) => workout.id === id) ??
        editedWorkouts[id] ??
        getWorkoutById(id) ??
        null
      );
    },
    [editedWorkouts, savedCustomWorkouts]
  );
  const displayWorkout: GymWorkout | null = isGym
    ? selectedGymCategory === 'custom'
      ? customWorkout
      : resolveWorkoutById(selectedWorkoutId)
    : null;
  const effectiveGymWorkout = useMemo(() => {
    if (!isGym || !displayWorkout) return null;
    return applyAdjustmentToWorkout(displayWorkout, gymOs.adjustments[displayWorkout.id]);
  }, [isGym, displayWorkout, gymOs.adjustments]);
  const gymMissionCanStart =
    !!effectiveGymWorkout &&
    (selectedGymCategory !== 'custom' || (effectiveGymWorkout.exercises?.length ?? 0) > 0);
  const gymWorkoutKind = getWorkoutKind(effectiveGymWorkout);
  const gymAdaptiveSuggestion = useMemo(
    () =>
      effectiveGymWorkout
        ? getAdaptiveSuggestion(gymOs.adjustments[effectiveGymWorkout.id])
        : { label: 'Pick a workout first.', suggestedWeightDeltaKg: null },
    [effectiveGymWorkout, gymOs.adjustments]
  );
  const weeklyGymCompletions = useMemo(
    () => (isGym ? weeklyCompletedWorkouts(gymOs.sessionLogs, getTodayDateStr()) : 0),
    [isGym, gymOs.sessionLogs]
  );
  const workoutsForCategory: GymWorkout[] = isGym
    ? getWorkoutsByCategory(selectedGymCategory)
    : [];
  const favoriteWorkouts = useMemo(
    () =>
      favoriteWorkoutIds
        .map((id) => resolveWorkoutById(id))
        .filter((workout): workout is GymWorkout => !!workout),
    [favoriteWorkoutIds, resolveWorkoutById]
  );
  const recentWorkouts = useMemo(
    () =>
      recentWorkoutIds
        .map((id) => resolveWorkoutById(id))
        .filter((workout): workout is GymWorkout => !!workout),
    [recentWorkoutIds, resolveWorkoutById]
  );

  const dateStrOverride = isGym
    ? selectedDate.toISOString().slice(0, 10)
    : isSchool
      ? selectedStudyDate.toISOString().slice(0, 10)
      : null;
  const {
    tasks,
    summary,
    toggleTask,
    addTask,
    removeTask,
    updateTaskMeta,
    isLoading: tasksLoading,
  } = useTodayTasks(selectedModeId ?? null, dateStrOverride);
  const { streak, updateFromCompletion } = useStreak();
  const { state: financeState, derived: financeDerived } = useFinance();
  const {
    sessionsToday: studySessionsToday,
    sessionsByDate: studySessionsByDate,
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
    last7Days: disciplineLast7Days,
  } = useDisciplineScore(financeState, disciplineActivityKey);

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
    void getCompletedWorkoutsCount().then(setGymCompletedAllTime);
  }, [workoutOutcomeRev, gymOs.activeWorkoutSession, gymOs.sessionLogs.length]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const workspace = await loadGymWorkspaceState();
      if (cancelled) return;
      setWeeklyAssignments(workspace.weeklyAssignments);
      setEditedWorkouts(workspace.editedWorkouts);
      setSavedCustomWorkouts(workspace.customWorkouts);
      setSelectedCustomWorkoutId(workspace.selectedCustomWorkoutId);
      setFavoriteWorkoutIds(workspace.favoriteWorkoutIds);
      setRecentWorkoutIds(workspace.recentWorkoutIds);
      setGymLastSessionSummary(workspace.lastSessionSummary);
      const savedSelected =
        workspace.selectedCustomWorkoutId != null
          ? workspace.customWorkouts.find((w) => w.id === workspace.selectedCustomWorkoutId)
          : null;
      if (savedSelected) setCustomWorkout(savedSelected);
      gymWorkspaceHydrated.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!gymWorkspaceHydrated.current) return;
    void (async () => {
      const current = await loadGymWorkspaceState();
      await saveGymWorkspaceState({
        ...current,
        weeklyAssignments,
        editedWorkouts,
        customWorkouts: savedCustomWorkouts,
        selectedCustomWorkoutId,
        favoriteWorkoutIds,
        recentWorkoutIds,
        lastSessionSummary: gymLastSessionSummary,
      });
    })();
  }, [
    weeklyAssignments,
    editedWorkouts,
    savedCustomWorkouts,
    selectedCustomWorkoutId,
    favoriteWorkoutIds,
    recentWorkoutIds,
    gymLastSessionSummary,
  ]);

  useEffect(() => {
    if (!gymOs.lastSessionSummary) return;
    setGymLastSessionSummary(gymOs.lastSessionSummary);
    setRecentWorkoutIds((prev) => pushRecentId(prev, gymOs.lastSessionSummary!.workoutId));
  }, [gymOs.lastSessionSummary]);

  useEffect(() => {
    setGymCustomWorkoutBridge({
      getBuilderWorkout: () =>
        editingWorkoutId
          ? (editedWorkouts[editingWorkoutId] ?? getWorkoutById(editingWorkoutId) ?? customWorkoutRef.current)
          : customWorkoutRef.current,
      setBuilderWorkout: (workout) => {
        if (editingWorkoutId) {
          setEditedWorkouts((prev) => ({ ...prev, [editingWorkoutId]: workout }));
          return;
        }
        setCustomWorkout(workout);
      },
      focusBuilderTab: () => {
        if (editingWorkoutId) return;
        setSelectedGymCategory('custom');
        setSelectedWorkoutId(null);
      },
      getBuilderLabel: () => (editingWorkoutId ? 'Edited workout' : 'Custom workout'),
    });
    return () => setGymCustomWorkoutBridge(null);
  }, [editingWorkoutId, editedWorkouts]);

  const openGymExerciseSearch = useCallback(() => {
    router.push('/gym-exercise-search');
  }, [router]);

  // Sync selected workout and reset per-day seed when gym day changes.
  useEffect(() => {
    if (!isGym || !gymDayPlan) return;
    const assignedId = weeklyAssignments[gymDayPlan.weekday] ?? gymDayPlan.defaultWorkoutId;
    const workout = resolveWorkoutById(assignedId) ?? getWorkoutById(gymDayPlan.defaultWorkoutId);
    if (workout?.category === 'custom') {
      setSelectedCustomWorkoutId(workout.id);
      setCustomWorkout(workout);
      setSelectedGymCategory('custom');
      setSelectedWorkoutId(null);
    } else if (workout) {
      setSelectedCustomWorkoutId(null);
      setSelectedWorkoutId(workout.id);
      setSelectedGymCategory(workout.category);
    }
    hasSeededGymTasks.current = false;
  }, [isGym, gymDayPlan?.defaultWorkoutId, gymDayPlan?.weekday, dateStrOverride, weeklyAssignments, resolveWorkoutById]);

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

  const calendarTodayStr = getTodayDateStr();
  const studyYesterdayStr = addDaysToDateStr(calendarTodayStr, -1);

  useEffect(() => {
    void notifyStreakAtRiskEvening({
      todayStr: calendarTodayStr,
      streakCurrent: streak.current,
      lastFullDayDate: streak.lastCompletedDate ?? null,
      completionRate: rate,
      totalTasks: summary.total,
    });
  }, [calendarTodayStr, streak.current, streak.lastCompletedDate, rate, summary.total]);

  useEffect(() => {
    const hourNow = new Date().getHours();
    void maybeNudgeNoActivity({
      todayStr: calendarTodayStr,
      hourNow,
      completed: summary.completed,
      total: summary.total,
    });
  }, [calendarTodayStr, summary.completed, summary.total]);

  useEffect(() => {
    if (!isMoney || !financeDerived) return;
    const pace = budgetPaceFromPercent(financeDerived.percentUsed);
    if (pace.key !== 'overspending') return;
    const hourNow = new Date().getHours();
    if (hourNow < 9) return;
    void sendBehaviorNotification('overspending', { todayStr: calendarTodayStr });
  }, [isMoney, financeDerived?.percentUsed, calendarTodayStr]);

  useEffect(() => {
    if (streak.current < 7) return;
    let cancelled = false;
    void (async () => {
      if (!(await shouldOfferSevenDayPrompt())) return;
      await markSevenDayPromptConsumed();
      await markPlusPromptShown();
      if (!cancelled) emitPlusPrompt('seven_day');
    })();
    return () => {
      cancelled = true;
    };
  }, [streak.current]);

  const studyDaysSinceLastSession = useMemo(() => {
    if (!isSchool) return 0;
    const keys = Object.entries(studySessionsByDate)
      .filter(([, v]) => (v?.sessions ?? 0) > 0)
      .map(([k]) => k)
      .sort((a, b) => b.localeCompare(a));
    if (keys.length === 0) return 999;
    const last = keys[0]!;
    if (last === calendarTodayStr) return 0;
    const t0 = new Date(`${calendarTodayStr}T12:00:00.000Z`).getTime();
    const t1 = new Date(`${last}T12:00:00.000Z`).getTime();
    return Math.max(0, Math.round((t0 - t1) / 86400000));
  }, [isSchool, studySessionsByDate, calendarTodayStr]);

  const overdueDeadlineCount = useMemo(
    () => deadlines.filter((d) => d.dateStr < calendarTodayStr).length,
    [deadlines, calendarTodayStr]
  );

  const studyHasHistory = useMemo(
    () => Object.values(studySessionsByDate).some((d) => (d?.sessions ?? 0) > 0),
    [studySessionsByDate]
  );

  const financeHeroRealityPool = useMemo(() => {
    if (!isMoney || !financeState || !financeDerived) return [];
    return buildFinanceHeroRealityPool(financeState, financeDerived.spentMonth, calendarTodayStr);
  }, [isMoney, financeState, financeDerived, calendarTodayStr]);

  const realityHeroResult = useMemo(() => {
    const modeId = selectedModeId ?? 'gym';
    const moneyStreak = financeState?.streak.current ?? 0;
    if (modeId === 'money' && financeState && financeDerived) {
      const u = buildMoneyRealityUserState(financeState, financeDerived.spentMonth, calendarTodayStr);
      return getRealityCheckMessage('money', u);
    }
    return getRealityCheckMessage(modeId, {
      todayStr: calendarTodayStr,
      streakDays: isMoney ? moneyStreak : streak.current,
      gymSessionLogs: isGym ? gymOs.sessionLogs : undefined,
      financeState: isMoney ? financeState : undefined,
      spentMonth: isMoney && financeDerived ? financeDerived.spentMonth : undefined,
      studySessionsToday: isSchool ? studySessionsToday : undefined,
      studySessionsYesterday: isSchool
        ? (studySessionsByDate[studyYesterdayStr]?.sessions ?? 0)
        : undefined,
      studyDaysSinceLastSession: isSchool ? studyDaysSinceLastSession : undefined,
      overdueDeadlineCount: isSchool ? overdueDeadlineCount : undefined,
      hasStudyHistory: isSchool ? studyHasHistory : undefined,
      tasksCompletedToday: !isGym && !isMoney ? summary.completed : undefined,
      tasksTotalToday: !isGym && !isMoney ? summary.total : undefined,
      overdueTaskBacklog: !isGym && !isMoney ? summary.overdueIncomplete : undefined,
    });
  }, [
    selectedModeId,
    calendarTodayStr,
    isMoney,
    financeDerived,
    isGym,
    isSchool,
    financeState,
    financeDerived,
    gymOs.sessionLogs,
    streak.current,
    studySessionsToday,
    studySessionsByDate,
    studyYesterdayStr,
    studyDaysSinceLastSession,
    overdueDeadlineCount,
    studyHasHistory,
    summary.completed,
    summary.total,
    summary.overdueIncomplete,
  ]);

  const assignWorkoutToDate = useCallback((date: Date, workoutId: string) => {
    const weekday = date.getDay();
    setWeeklyAssignments((prev) => ({ ...prev, [weekday]: workoutId }));
  }, []);

  const toggleFavoriteWorkout = useCallback((workoutId: string) => {
    setFavoriteWorkoutIds((prev) =>
      prev.includes(workoutId) ? prev.filter((id) => id !== workoutId) : [workoutId, ...prev]
    );
  }, []);

  const cycleAssignedWorkoutForDate = useCallback(
    (date: Date) => {
      const plan = getPlanForDate(date);
      const currentId = weeklyAssignments[plan.weekday] ?? plan.defaultWorkoutId;
      const current = resolveWorkoutById(currentId) ?? getWorkoutById(plan.defaultWorkoutId);
      if (!current) return;
      const variants =
        current.category === 'custom'
          ? savedCustomWorkouts
          : getWorkoutsByCategory(current.category).filter((w) => w.category === current.category);
      if (variants.length <= 1) return;
      const currentIndex = Math.max(
        0,
        variants.findIndex((workout) => workout.id === current.id)
      );
      const next = variants[(currentIndex + 1) % variants.length];
      if (!next) return;
      assignWorkoutToDate(date, next.id);
      setRecentWorkoutIds((prev) => pushRecentId(prev, next.id));
      if (date.toISOString().slice(0, 10) === selectedDate.toISOString().slice(0, 10)) {
        if (next.category === 'custom') {
          setSelectedGymCategory('custom');
          setSelectedCustomWorkoutId(next.id);
          setCustomWorkout(next);
          setSelectedWorkoutId(null);
        } else {
          setSelectedWorkoutId(next.id);
          setSelectedGymCategory(next.category);
        }
      }
    },
    [assignWorkoutToDate, resolveWorkoutById, savedCustomWorkouts, selectedDate, weeklyAssignments]
  );

  const saveCurrentCustomWorkout = useCallback(() => {
    setSavedCustomWorkouts((prev) => {
      const trimmedName = customWorkout.name.trim() || 'Custom mission';
      const trimmedFocus = customWorkout.focus.trim() || 'Built by you. No excuses.';
      const nextWorkout: GymWorkout = {
        ...customWorkout,
        name: trimmedName,
        focus: trimmedFocus,
        subtitle: customWorkout.subtitle?.trim() || 'Built for the day you actually have.',
        kind: 'custom',
      };
      const existingIndex = prev.findIndex((workout) => workout.id === nextWorkout.id);
      const next =
        existingIndex >= 0
          ? prev.map((workout, index) => (index === existingIndex ? nextWorkout : workout))
          : [nextWorkout, ...prev];
      setSelectedCustomWorkoutId(nextWorkout.id);
      setCustomWorkout(nextWorkout);
      assignWorkoutToDate(selectedDate, nextWorkout.id);
      return next;
    });
    setFavoriteWorkoutIds((prev) =>
      prev.includes(customWorkout.id) ? prev : [customWorkout.id, ...prev]
    );
  }, [assignWorkoutToDate, customWorkout, selectedDate]);

  const createNewCustomWorkout = useCallback(() => {
    const next = createEmptyCustomWorkout();
    setCustomWorkout(next);
    setSelectedCustomWorkoutId(next.id);
    setSelectedGymCategory('custom');
    setSelectedWorkoutId(null);
  }, []);

  const duplicateSelectedIntoCustom = useCallback(() => {
    if (!effectiveGymWorkout) return;
    const copy: GymWorkout = {
      ...effectiveGymWorkout,
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      category: 'custom',
      kind: 'custom',
      name: `${effectiveGymWorkout.name} Copy`,
      subtitle: 'Duplicated from your current mission.',
      exercises: effectiveGymWorkout.exercises.map((exercise) => ({ ...exercise })),
    };
    setCustomWorkout(copy);
    setSelectedCustomWorkoutId(copy.id);
    setSelectedGymCategory('custom');
    setSelectedWorkoutId(null);
  }, [effectiveGymWorkout]);

  const assignRecoveryMission = useCallback(() => {
    const currentCategory = effectiveGymWorkout?.category;
    const recoveryId =
      currentCategory === 'cardio' ? 'recovery_cardio' : currentCategory === 'legs' ? 'leg_recovery_flow' : currentCategory === 'back' ? 'back_recovery_mobility' : currentCategory === 'shoulders' ? 'shoulder_recovery_pump' : currentCategory === 'chest' ? 'chest_tris_recovery' : 'active_recovery_1';
    assignWorkoutToDate(selectedDate, recoveryId);
    const recoveryWorkout = resolveWorkoutById(recoveryId);
    if (recoveryWorkout?.category === 'custom') return;
    setSelectedGymCategory(recoveryWorkout?.category ?? 'chest');
    setSelectedWorkoutId(recoveryId);
  }, [assignWorkoutToDate, effectiveGymWorkout?.category, resolveWorkoutById, selectedDate]);

  const recentGymHistory = useMemo(
    () =>
      [...gymOs.sessionLogs]
        .slice(-5)
        .reverse()
        .map((log) => ({
          ...log,
          workoutName: log.workoutName ?? resolveWorkoutById(log.workoutId)?.name ?? 'Workout',
        })),
    [gymOs.sessionLogs, resolveWorkoutById]
  );

  const plannerDayStates = useMemo(() => {
    const start = new Date(selectedDate);
    start.setDate(selectedDate.getDate() - selectedDate.getDay());
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }).reduce<Record<string, { label: string; workoutName: string; status: 'active' | 'planned' | 'completed' | 'missed' | 'recovery' | 'rest' }>>((acc, _, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const key = date.toISOString().slice(0, 10);
      const plan = getPlanForDate(date);
      const workout = resolveWorkoutById(weeklyAssignments[plan.weekday] ?? plan.defaultWorkoutId) ?? getWorkoutById(plan.defaultWorkoutId);
      const logsForDate = gymOs.sessionLogs.filter((log) => log.date === key);
      const completed = logsForDate.some((log) => log.outcome === 'completed');
      const missed = logsForDate.some((log) => log.outcome === 'abandoned');
      const status =
        gymOs.activeWorkoutSession && key === calendarTodayStr
          ? 'active'
          : completed
            ? 'completed'
            : missed
              ? 'missed'
              : workout?.category === 'recovery'
                ? 'recovery'
                : workout?.category === 'rest'
                  ? 'rest'
                  : 'planned';
      acc[key] = {
        label: workout?.category === 'custom' ? 'Custom' : plan.name,
        workoutName: workout?.name ?? 'Unassigned',
        status,
      };
      return acc;
    }, {});
  }, [calendarTodayStr, gymOs.activeWorkoutSession, gymOs.sessionLogs, resolveWorkoutById, selectedDate, weeklyAssignments]);

  const handleAddTask = useCallback(async () => {
    const title = newTaskTitle.trim();
    if (title) {
      await addTask(title, { priority: newTaskPriority, recurrence: newTaskRecurrence });
      setNewTaskTitle('');
      setNewTaskPriority('medium');
      setNewTaskRecurrence('none');
      setAddTaskVisible(false);
    }
  }, [newTaskTitle, newTaskPriority, newTaskRecurrence, addTask]);

  const tasksChecklistContent = tasksLoading ? (
    <View style={styles.tasksLoading}>
      <ActivityIndicator size="small" color={accent} />
      <Text style={[styles.tasksLoadingText, { color: palette.textMuted }]}>Loading…</Text>
    </View>
  ) : (
    <>
      {tasks.map((task) => (
        <TaskCard
          key={`${task.id}:${task.sourceDate ?? task.dueDate}:${task.createdAt}`}
          task={task}
          onToggle={(t) => toggleTask(t)}
          onDelete={removeTask}
          onChangePriority={(t, p) => void updateTaskMeta(t, { priority: p })}
          style={styles.taskCard}
          palette={palette}
          isDark={isDark}
          accentColor={accent}
        />
      ))}
      {addTaskVisible ? (
        <View style={styles.addTaskWrap}>
          <TextInput
            style={[styles.addTaskInput, { borderColor: accent, color: palette.text, backgroundColor: palette.card }]}
            placeholder="What are you avoiding?"
            placeholderTextColor={palette.textMuted}
            value={newTaskTitle}
            onChangeText={setNewTaskTitle}
            onSubmitEditing={handleAddTask}
            autoFocus
            returnKeyType="done"
          />
          <Text style={[styles.addTaskHint, { color: palette.textMuted }]}>Priority</Text>
          <View style={styles.chipRow}>
            {(['low', 'medium', 'high'] as const).map((p) => (
              <Pressable
                key={p}
                onPress={() => setNewTaskPriority(p)}
                style={[
                  styles.chip,
                  { borderColor: palette.border },
                  newTaskPriority === p && { backgroundColor: `${accent}33`, borderColor: accent },
                ]}
              >
                <Text style={[styles.chipText, { color: newTaskPriority === p ? accent : palette.textSecondary }]}>
                  {p}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.addTaskHint, { color: palette.textMuted }]}>Repeat</Text>
          <View style={styles.chipRow}>
            {(
              [
                { id: 'none' as const, label: 'Once' },
                { id: 'daily' as const, label: 'Daily' },
                { id: 'weekly' as const, label: 'Weekly' },
              ] as const
            ).map((o) => (
              <Pressable
                key={o.id}
                onPress={() => setNewTaskRecurrence(o.id)}
                style={[
                  styles.chip,
                  { borderColor: palette.border },
                  newTaskRecurrence === o.id && { backgroundColor: `${accent}33`, borderColor: accent },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: newTaskRecurrence === o.id ? accent : palette.textSecondary }]}
                >
                  {o.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.addTaskRow}>
            <Pressable style={[styles.addTaskBtn, { backgroundColor: accent }]} onPress={handleAddTask}>
              <Text style={[styles.addTaskBtnText, { color: '#fafafa' }]}>Add</Text>
            </Pressable>
            <Pressable onPress={() => setAddTaskVisible(false)} style={styles.cancelBtn}>
              <Text style={[styles.cancelBtnText, { color: palette.textMuted }]}>Cancel</Text>
            </Pressable>
          </View>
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

  const heroGrad = getHeroGradientSpec(selectedModeId ?? undefined, isDark);
  const heroSecondary = getHeroSecondaryAccent(selectedModeId ?? undefined, isDark);
  const heroHeight = isMoney ? 340 : 248;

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
              colors={[heroGrad.colors[0], heroGrad.colors[1], heroGrad.colors[2]]}
              locations={[heroGrad.locations[0], heroGrad.locations[1], heroGrad.locations[2]]}
              style={StyleSheet.absoluteFill}
            />
            <HeroAmbientOrbs accentColor={accent} secondaryColor={heroSecondary} isDark={isDark} />
            {isMoney && (
              <LinearGradient
                colors={['rgba(34, 197, 94, 0.12)', 'transparent']}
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
                  realityMessage={realityHeroResult.message}
                  realitySlot={
                    isMoney && financeHeroRealityPool.length > 0 ? (
                      <FinanceRotatingReality messages={financeHeroRealityPool} accentColor={accent} />
                    ) : undefined
                  }
                  postRealitySlot={
                    isMoney && financeState && financeDerived ? (
                      <FinanceHeroSummary
                        palette={palette}
                        accentColor={accent}
                        monthlyCap={financeState.budget.monthlyTotal}
                        spentMonth={financeDerived.spentMonth}
                        remaining={financeDerived.remaining}
                        percentUsed={financeDerived.percentUsed}
                      />
                    ) : undefined
                  }
                  dateLabel={getTodayLabel()}
                  onGymExerciseSearch={isGym ? openGymExerciseSearch : undefined}
                  streakSlot={heroStreakSlot}
                />
              ) : null}
            </View>
          </View>

          <View style={[styles.cardsWrap, { marginTop: homeCardsOverlapHero }]}>
            {/* Bully v2 Command Stack — primitives-based dashboard upgrade. */}
            <View style={styles.commandStack}>
              {!isMoney ? (
                <RealityCheckCard
                  title={realityHeroResult.message}
                  severity={severityFromCategory(
                    realityHeroResult.category,
                    streak.current,
                    rate
                  )}
                  eyebrow={getTodayLabel()}
                  ctaLabel="Check in"
                  onPressCta={() =>
                    router.push((isMoney ? '/finance/check-in' : '/daily-check-in') as never)
                  }
                />
              ) : null}

              <AppCard
                variant="elevated"
                title="Today"
                subtitle={mode?.title ?? 'Discipline'}
              >
                <View style={styles.commandRow}>
                  <HeroStat
                    value={disciplineResult.score}
                    suffix="/100"
                    label="Discipline"
                    sublabel={disciplineResult.statusLabel}
                    trend={scoreIncreased ? 'up' : undefined}
                    trendValue={
                      disciplineWeekAvg != null ? `Avg ${disciplineWeekAvg}` : undefined
                    }
                    compact
                  />
                  <StreakRing
                    value={streak.current}
                    max={7}
                    size={96}
                    thickness={7}
                    sublabel="day streak"
                  />
                </View>

                <ProgressBar
                  value={summary.completed}
                  max={Math.max(1, summary.total)}
                  label={`${summary.completed}/${summary.total} tasks today`}
                  showPercent
                  style={styles.commandProgress}
                />

                <WeekDots
                  completed={disciplineLast7Days.map((d) => (d.score ?? 0) >= 50)}
                  todayIndex={6}
                  style={styles.commandWeek}
                />
              </AppCard>

              <AppCard
                variant={isPlus ? 'default' : 'accent'}
                title={isPlus ? 'Bully+ active' : 'Unlock Bully+'}
                subtitle={
                  isPlus
                    ? 'Your AI coach is on. Tap for insights.'
                    : 'AI coach, smarter check-ins, deeper insights.'
                }
                onPress={() => emitPlusPrompt('home_teaser')}
                rightSlot={
                  <MaterialIcons
                    name={isPlus ? 'verified' : 'chevron-right'}
                    size={20}
                    color={themeV2.colors.accent}
                  />
                }
              />
            </View>

            {isGym && (
              <View style={styles.section}>
                <GymTodaysMissionCard
                  palette={palette}
                  accentColor={accent}
                  isDark={isDark}
                  dayPlanName={gymDayPlan?.name}
                  workoutName={effectiveGymWorkout?.name ?? 'Pick a workout'}
                  missionSubtitle={effectiveGymWorkout?.subtitle ?? gymAdaptiveSuggestion.label}
                  workoutFocus={effectiveGymWorkout?.focus}
                  mainMuscleFocus={effectiveGymWorkout?.mainMuscles?.[0]}
                  estimatedMinutes={estimateWorkoutMinutes(effectiveGymWorkout)}
                  exerciseCount={effectiveGymWorkout?.exercises?.length ?? 0}
                  hasActiveSession={!!gymOs.activeWorkoutSession}
                  canStart={gymMissionCanStart}
                  streakProtected={gymWorkoutKind !== 'rest'}
                  workoutKind={gymWorkoutKind}
                  dnaRows={effectiveGymWorkout ? getWorkoutDnaForCategory(effectiveGymWorkout.category) : []}
                  onSwitchPlan={() => cycleAssignedWorkoutForDate(selectedDate)}
                  onEditPlan={() => {
                    if (!effectiveGymWorkout) return;
                    if (effectiveGymWorkout.category === 'custom') {
                      setSelectedGymCategory('custom');
                      return;
                    }
                    setEditingWorkoutId(effectiveGymWorkout.id);
                  }}
                  onRecoveryOption={assignRecoveryMission}
                  onStart={() => {
                    if (effectiveGymWorkout && gymMissionCanStart) {
                      setRecentWorkoutIds((prev) => pushRecentId(prev, effectiveGymWorkout.id));
                      void recordWorkoutOutcome(getTodayDateStr(), 'started').then(() =>
                        setWorkoutOutcomeRev((n) => n + 1)
                      );
                      gymOs.startWorkout(effectiveGymWorkout);
                    }
                  }}
                />
              </View>
            )}

            {isGym ? (
              <HomeSectionGroup
                title="Your training week"
                subtitle="Pick the day, then shape the workout in the planner below."
                accentColor={accent}
                palette={palette}
                style={styles.section}
              >
                <ModeAccentCard
                  palette={palette}
                  accentColor={accent}
                  isDark={isDark}
                  style={[styles.card, styles.cardStacked]}
                >
                  <View style={styles.sectionCardPad}>
                    <WeeklyPlanner
                      selectedDate={selectedDate}
                      onSelectDate={setSelectedDate}
                      accentColor={accent}
                      palette={palette}
                      dayStates={plannerDayStates}
                      onLongPressDate={cycleAssignedWorkoutForDate}
                    />
                  </View>
                </ModeAccentCard>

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
                    const nextId = list[0]?.id ?? null;
                    setSelectedWorkoutId(nextId);
                    if (nextId) assignWorkoutToDate(selectedDate, nextId);
                  }
                }}
                workoutsForCategory={workoutsForCategory}
                selectedWorkout={effectiveGymWorkout}
                onSelectWorkout={(id) => {
                  const workout = resolveWorkoutById(id);
                  if (workout?.category === 'custom') {
                    setSelectedGymCategory('custom');
                    setSelectedCustomWorkoutId(workout.id);
                    setCustomWorkout(workout);
                    setSelectedWorkoutId(null);
                  } else {
                    setSelectedWorkoutId(id);
                    if (workout) setSelectedGymCategory(workout.category);
                  }
                  assignWorkoutToDate(selectedDate, id);
                  setRecentWorkoutIds((prev) => pushRecentId(prev, id));
                }}
                onStartWorkout={() => {
                  if (effectiveGymWorkout && gymMissionCanStart) {
                    setRecentWorkoutIds((prev) => pushRecentId(prev, effectiveGymWorkout.id));
                    void recordWorkoutOutcome(getTodayDateStr(), 'started').then(() =>
                      setWorkoutOutcomeRev((n) => n + 1)
                    );
                    gymOs.startWorkout(effectiveGymWorkout);
                  }
                }}
                showProgressStrip={false}
                showPlannerPrimaryStart={false}
                activeWorkoutSession={gymOs.activeWorkoutSession}
                sessionExerciseCompleted={gymOs.sessionExerciseCompleted}
                sessionSetsDone={gymOs.sessionSetsDone}
                exercisePerformances={gymOs.performances}
                exerciseWeightsKg={gymOs.exerciseWeightsKg}
                setExerciseWeightsKg={gymOs.setExerciseWeightsKg}
                weeklyCompletions={weeklyGymCompletions}
                onIncrementSessionSet={(index) => {
                  const w = gymOs.activeWorkoutSession;
                  if (!w || index < 0 || index >= w.exercises.length) return;
                  const ex = w.exercises[index];
                  const cap = typeof ex.sets === 'number' && ex.sets > 0 ? ex.sets : 1;
                  gymOs.setSessionSetsDone((prevSets) => {
                    const nextSets = [...prevSets];
                    while (nextSets.length < w.exercises.length) nextSets.push(0);
                    const cur = nextSets[index] ?? 0;
                    if (cur >= cap) return prevSets;
                    nextSets[index] = cur + 1;
                    const reached = nextSets[index] >= cap;
                    if (reached) {
                      void recordGymExerciseCheckoff(getTodayDateStr()).then(() =>
                        setWorkoutOutcomeRev((n) => n + 1)
                      );
                    }
                    gymOs.setSessionExerciseCompleted((prevC) => {
                      const nc = [...prevC];
                      while (nc.length < w.exercises.length) nc.push(false);
                      if (reached) nc[index] = true;
                      return nc;
                    });
                    return nextSets;
                  });
                }}
                onToggleSessionExercise={(index) => {
                  gymOs.setSessionExerciseCompleted((prev) => {
                    const next = [...prev];
                    if (index >= 0 && index < next.length) {
                      const was = next[index];
                      next[index] = !next[index];
                      if (!was && next[index]) {
                        void recordGymExerciseCheckoff(getTodayDateStr()).then(() =>
                          setWorkoutOutcomeRev((n) => n + 1)
                        );
                        const w = gymOs.activeWorkoutSession;
                        if (w?.exercises[index]) {
                          const ex = w.exercises[index];
                          const cap = typeof ex.sets === 'number' && ex.sets > 0 ? ex.sets : 1;
                          gymOs.setSessionSetsDone((ps) => {
                            const ns = [...ps];
                            while (ns.length < w.exercises.length) ns.push(0);
                            ns[index] = cap;
                            return ns;
                          });
                        }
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
                  void gymOs.endWorkout(outcome).then(() => {
                    void getCompletedWorkoutsCount().then(setGymCompletedAllTime);
                  });
                }}
                completedWorkoutsAllTime={gymCompletedAllTime}
                customWorkout={customWorkout}
                onCustomWorkoutChange={(workout) => {
                  setCustomWorkout(workout);
                  if (workout.id) setSelectedCustomWorkoutId(workout.id);
                  assignWorkoutToDate(selectedDate, workout.id);
                }}
                savedCustomWorkouts={savedCustomWorkouts}
                selectedCustomWorkoutId={selectedCustomWorkoutId}
                onSelectCustomWorkout={(workoutId) => {
                  const next = savedCustomWorkouts.find((workout) => workout.id === workoutId);
                  if (!next) return;
                  setSelectedGymCategory('custom');
                  setSelectedCustomWorkoutId(next.id);
                  setCustomWorkout(next);
                  assignWorkoutToDate(selectedDate, next.id);
                }}
                onCreateCustomWorkout={createNewCustomWorkout}
                onSaveCustomWorkout={saveCurrentCustomWorkout}
                onDuplicateToCustom={duplicateSelectedIntoCustom}
                favoriteWorkoutIds={favoriteWorkoutIds}
                recentWorkouts={recentWorkouts}
                favoriteWorkouts={favoriteWorkouts}
                onToggleFavoriteWorkout={toggleFavoriteWorkout}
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
                  assignWorkoutToDate(selectedDate, id);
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
                coachStreakDays={streak.current}
                adaptiveSuggestion={gymAdaptiveSuggestion.label}
                adaptiveWeightDeltaKg={gymAdaptiveSuggestion.suggestedWeightDeltaKg}
                recentHistory={recentGymHistory}
                lastSessionSummary={gymLastSessionSummary}
              />
              </HomeSectionGroup>
            ) : null}
            {selectedModeId === 'money' && (
              <FinanceTrainerSection accentColor={accent} palette={palette} isDark={isDark} />
            )}
            {selectedModeId === 'school' ? (
              <HomeSectionGroup
                title="Study workspace"
                subtitle="Everything for one focused block — method, content, timer."
                accentColor={accent}
                palette={palette}
                style={styles.section}
              >
                <StudentDashboardSection
                  accentColor={accent}
                  palette={palette}
                  isDark={isDark}
                  sessionsToday={studySessionsToday}
                  sessionsByDate={studySessionsByDate}
                  disciplineStreakDays={streak.current}
                  onStudySessionComplete={(methodId) => recordStudySession(methodId)}
                  selectedStudyDate={selectedStudyDate}
                  deadlines={deadlines}
                  onAddDeadline={addDeadline}
                  onUpdateDeadline={updateDeadline}
                  onDeleteDeadline={deleteDeadline}
                />
              </HomeSectionGroup>
            ) : null}

            {isSchool && (
              <ModeAccentCard
                palette={palette}
                accentColor={accent}
                isDark={isDark}
                style={[styles.card, styles.section]}
              >
                <Pressable
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setScheduleExpanded((v) => !v);
                  }}
                  style={({ pressed }) => [
                    styles.scheduleToggle,
                    { borderBottomColor: palette.border },
                    pressed && { opacity: 0.92 },
                  ]}
                >
                  <View style={styles.scheduleToggleText}>
                    <Text style={[styles.scheduleToggleTitle, { color: accent }]}>Schedule & calendar</Text>
                    <Text style={[styles.scheduleToggleSub, { color: palette.textSecondary }]}>
                      Deadlines and study days — expand when you need them
                    </Text>
                  </View>
                  <MaterialIcons
                    name={scheduleExpanded ? 'expand-less' : 'expand-more'}
                    size={24}
                    color={accent}
                  />
                </Pressable>
                {scheduleExpanded ? (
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
                ) : null}
              </ModeAccentCard>
            )}

            {mode && !heroModeLayout && (
              <View style={styles.section}>
                <StreakWidget
                  current={streak.current}
                  longest={streak.longest}
                  accentColor={accent}
                  palette={palette}
                />
              </View>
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
                      subtitle={
                        isSchool && summary.overdueIncomplete > 0
                          ? `${summary.overdueIncomplete} overdue — stop hiding from the list.`
                          : undefined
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
                      checklistTitleSize="large"
                    >
                      {tasksChecklistContent}
                    </CollapsibleChecklist>
                  </View>
                </ModeAccentCard>
              </View>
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
                sparklineScores={isMoney ? disciplineLast7Days.map((d) => d.score) : undefined}
              />
            )}

            {/* Quick actions — rebuilt with primitives, routes preserved. */}
            <View style={styles.actions}>
              <AppButton
                variant="primary"
                size="lg"
                fullWidth
                onPress={() =>
                  router.push((isMoney ? '/finance/check-in' : '/daily-check-in') as never)
                }
              >
                Check in
              </AppButton>
              <View style={styles.secondaryRow}>
                <AppButton
                  variant="secondary"
                  size="md"
                  style={styles.secondaryAction}
                  onPress={() => router.push('/achievements')}
                >
                  View progress
                </AppButton>
                <AppButton
                  variant="secondary"
                  size="md"
                  style={styles.secondaryAction}
                  onPress={() => router.push('/modes')}
                >
                  Change mode
                </AppButton>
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
  scrollContent: { paddingBottom: homeScrollBottomInset },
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

  cardsWrap: { paddingHorizontal: homeScreenPadding },
  card: { marginBottom: spacing.md },
  /** Inside HomeSectionGroup; vertical rhythm comes from group `gap`. */
  cardStacked: { marginBottom: 0 },
  sectionCardPad: { padding: homeCardInnerPadding },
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

  section: { marginBottom: homeSectionGap },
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
  addTaskWrap: { marginTop: spacing.sm, gap: spacing.sm },
  addTaskHint: { ...typography.captionStrong, marginTop: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  chipText: { ...typography.captionStrong, textTransform: 'capitalize' },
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

  commandStack: {
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  commandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  commandProgress: {
    marginTop: spacing.md,
  },
  commandWeek: {
    marginTop: spacing.md,
  },

  bottomSpacer: { height: spacing.xxl },

  scheduleToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scheduleToggleText: { flex: 1, minWidth: 0, gap: 4 },
  scheduleToggleTitle: { ...typography.bodyStrong },
  scheduleToggleSub: { ...typography.caption },
});
