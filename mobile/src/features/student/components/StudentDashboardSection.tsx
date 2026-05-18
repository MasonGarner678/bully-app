import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Animated,
  Modal,
  StyleSheet,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { usePomodoroTimer } from '@/features/student/hooks/usePomodoroTimer';
import {
  STUDY_METHOD_CATEGORIES,
  getStudyMethodsByCategory,
  getStudyMethodById,
  type StudyMethodCategory,
} from '@/features/student/data/studyMethods';
import { STUDY_CONTENT_LIBRARY } from '@/features/student/data/studyContentLibrary';
import { useStudyContent } from '@/features/student/hooks/useStudyContent';
import type { Deadline } from '@/features/student/services/deadlineStorage';
import { getUpcomingDeadlines } from '@/features/student/services/deadlineStorage';
import {
  getTodayDateStr,
  type DayStudyData,
  type StudySessionsMap,
} from '@/features/student/services/studyProgressStorage';
import { buildStudyMission } from '@/features/student/services/studentStudyMission';
import {
  consecutiveStudyDaysEndingAt,
  sessionsInRollingDays,
} from '@/features/student/services/studentStudyStreak';
import { buildStudentHeroRealityPool } from '@/features/student/services/studentHeroReality';
import { darkPalette } from '@/shared/theme/appearancePalette';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { createStudentDashboardStyles } from './studentDashboardStyles';
import { FocusCard } from '@/features/student/components/FocusCard';
import {
  AppButton,
  AppCard,
  HeroStat,
  ProgressBar,
  RealityCheckCard,
  StreakRing,
  WeekDots,
} from '@/components/primitives';
import {
  STUDY_SUBJECT_LABELS,
  type CustomStudySet,
  type StudyContentMode,
  type StudyContentSet,
  type StudyMasteryLevel,
  type StudySubject,
} from '@/features/student/types/studyContent';

function masteryHint(m?: StudyMasteryLevel): string {
  if (!m || m === 'not_started') return '';
  if (m === 'in_progress') return ' · in progress';
  if (m === 'reviewed') return ' · reviewed';
  return ' · strong';
}

function formatDeadlineDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function newCustomSetId(): string {
  return `custom-study-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const CONTENT_MODE_OPTIONS: { id: StudyContentMode; label: string }[] = [
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'guide', label: 'Study Guide' },
  { id: 'custom', label: 'Custom' },
];

const SUBJECT_OPTIONS: { id: StudySubject; label: string }[] = [
  { id: 'biology', label: 'Biology' },
  { id: 'chemistry', label: 'Chemistry' },
  { id: 'finance', label: 'Finance' },
  { id: 'history', label: 'History' },
  { id: 'math', label: 'Math' },
  { id: 'psychology', label: 'Psychology' },
  { id: 'computer_science', label: 'Computer Science' },
];

interface StudentDashboardSectionProps {
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
  sessionsToday?: number;
  sessionsByDate: StudySessionsMap;
  disciplineStreakDays: number;
  onStudySessionComplete?: (methodId?: string) => void;
  selectedStudyDate?: Date;
  deadlines: Deadline[];
  onAddDeadline: (d: Omit<Deadline, 'id'>) => Promise<Deadline>;
  onUpdateDeadline: (id: string, updates: Partial<Omit<Deadline, 'id'>>) => Promise<void>;
  onDeleteDeadline: (id: string) => Promise<void>;
}

export function StudentDashboardSection({
  accentColor,
  palette: paletteProp,
  isDark: isDarkProp,
  sessionsToday = 0,
  sessionsByDate,
  disciplineStreakDays,
  onStudySessionComplete,
  selectedStudyDate = new Date(),
  deadlines,
  onAddDeadline,
  onUpdateDeadline,
  onDeleteDeadline,
}: StudentDashboardSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<StudyMethodCategory>('pomodoro');
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>('pomodoro_classic');
  const [workMinutes, setWorkMinutes] = useState('25');
  const [breakMinutes, setBreakMinutes] = useState('5');
  const [showSessionCompleteMessage, setShowSessionCompleteMessage] = useState(false);
  const [editingDeadline, setEditingDeadline] = useState<Deadline | (Omit<Deadline, 'id'> & { id?: string }) | null>(null);
  const [deadlineTitle, setDeadlineTitle] = useState('');
  const [deadlineDateStr, setDeadlineDateStr] = useState('');
  const [deadlineNote, setDeadlineNote] = useState('');
  const [contentMode, setContentMode] = useState<StudyContentMode>('flashcards');
  const [contentSearch, setContentSearch] = useState('');
  const [contentSubject, setContentSubject] = useState<StudySubject | 'all'>('all');
  const [selectedContentId, setSelectedContentId] = useState<string | null>(null);
  const [flashReveal, setFlashReveal] = useState(false);
  const [flashIndex, setFlashIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [contentEditorOpen, setContentEditorOpen] = useState(false);
  const [editingCustomContent, setEditingCustomContent] = useState<CustomStudySet | null>(null);
  const [editorTitle, setEditorTitle] = useState('');
  const [editorTopic, setEditorTopic] = useState('');
  const [editorSubject, setEditorSubject] = useState<StudySubject>('biology');
  const [editorRaw, setEditorRaw] = useState('');
  const prevPhaseRef = useRef<'work' | 'break'>('work');
  const prevCompletedRef = useRef(0);
  const selectionScale = useRef(new Animated.Value(1)).current;
  const plannerOpacity = useRef(new Animated.Value(1)).current;
  const { customSets, upsertSet, removeSet } = useStudyContent();

  const selectedDateStr = selectedStudyDate.toISOString().slice(0, 10);
  const upcomingDeadlines = getUpcomingDeadlines(deadlines, selectedDateStr);
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;
  const styles = React.useMemo(
    () => createStudentDashboardStyles(palette, isDark),
    [palette, isDark]
  );

  const methodsForCategory = getStudyMethodsByCategory(selectedCategory);
  const selectedMethod = getStudyMethodById(selectedMethodId);
  const visiblePremade = STUDY_CONTENT_LIBRARY.filter((set) => {
    const modeMatch = contentMode === 'custom' ? false : set.mode === contentMode;
    const subjectMatch = contentSubject === 'all' ? true : set.subject === contentSubject;
    const q = contentSearch.trim().toLowerCase();
    const text = `${set.title} ${set.topic} ${set.subject} ${set.tags.join(' ')}`.toLowerCase();
    const searchMatch = q.length === 0 ? true : text.includes(q);
    return modeMatch && subjectMatch && searchMatch;
  });
  const visibleCustom = customSets.filter((set) => {
    const modeMatch = contentMode === 'custom' ? true : set.mode === contentMode;
    const subjectMatch = contentSubject === 'all' ? true : set.subject === contentSubject;
    const q = contentSearch.trim().toLowerCase();
    const text = `${set.title} ${set.topic} ${set.subject}`.toLowerCase();
    const searchMatch = q.length === 0 ? true : text.includes(q);
    return modeMatch && subjectMatch && searchMatch;
  });
  const selectedPremade = visiblePremade.find((s) => s.id === selectedContentId) ?? null;
  const selectedCustom = visibleCustom.find((s) => s.id === selectedContentId) ?? null;
  const selectedContent = (selectedCustom as CustomStudySet | null) ?? (selectedPremade as StudyContentSet | null);

  const todayStr = getTodayDateStr();
  const hasStudyHistory = useMemo(
    () => Object.values(sessionsByDate).some((d: DayStudyData) => (d?.sessions ?? 0) > 0),
    [sessionsByDate]
  );
  const overdueDeadlineCount = useMemo(
    () => deadlines.filter((d) => d.dateStr < todayStr).length,
    [deadlines, todayStr]
  );
  const dueSoonCount = useMemo(() => {
    const end = new Date(`${todayStr}T12:00:00`);
    end.setDate(end.getDate() + 3);
    const endStr = end.toISOString().slice(0, 10);
    return deadlines.filter((d) => d.dateStr >= todayStr && d.dateStr <= endStr).length;
  }, [deadlines, todayStr]);

  const studyMission = useMemo(
    () =>
      buildStudyMission({
        todayStr,
        deadlines,
        sessionsToday,
        sessionsByDate,
        continueTitle: selectedContent?.title,
        continueSubject: selectedContent?.subject,
      }),
    [
      todayStr,
      deadlines,
      sessionsToday,
      sessionsByDate,
      selectedContent?.title,
      selectedContent?.subject,
    ]
  );

  const studentRealityMessages = useMemo(
    () =>
      buildStudentHeroRealityPool({
        todayStr,
        disciplineStreakDays,
        sessionsByDate,
        overdueDeadlineCount,
        hasStudyHistory,
      }),
    [todayStr, disciplineStreakDays, sessionsByDate, overdueDeadlineCount, hasStudyHistory]
  );

  const weekSessionCount = useMemo(
    () => sessionsInRollingDays(sessionsByDate, todayStr, 7),
    [sessionsByDate, todayStr]
  );
  const studyStreakDays = useMemo(
    () => consecutiveStudyDaysEndingAt(sessionsByDate, todayStr),
    [sessionsByDate, todayStr]
  );
  const estMinutesWeek = weekSessionCount * 25;

  const { config, state, start, pause, reset, updateConfig, timeLabel } = usePomodoroTimer({
    workMinutes: selectedMethod?.timerConfig?.workMinutes ?? 25,
    breakMinutes: selectedMethod?.timerConfig?.breakMinutes ?? 5,
  });

  // Sync timer config when user selects a method with timerConfig
  useEffect(() => {
    if (selectedMethod?.timerConfig) {
      updateConfig(selectedMethod.timerConfig);
      setWorkMinutes(String(selectedMethod.timerConfig.workMinutes));
      setBreakMinutes(String(selectedMethod.timerConfig.breakMinutes));
    }
  }, [selectedMethod?.id]);

  useEffect(() => {
    setFlashIndex(0);
    setFlashReveal(false);
    setQuizIndex(0);
    setQuizCorrect(0);
    setQuizAnswered(false);
  }, [selectedContentId, contentMode]);

  // Detect work block completion: phase transition to break + completedWorkSessions increased
  useEffect(() => {
    const justCompleted =
      prevPhaseRef.current === 'work' &&
      state.phase === 'break' &&
      state.completedWorkSessions > prevCompletedRef.current;
    prevPhaseRef.current = state.phase;
    prevCompletedRef.current = state.completedWorkSessions;
    if (justCompleted) {
      onStudySessionComplete?.(selectedMethodId ?? undefined);
      const sc = selectedContent;
      if (sc && 'createdAt' in sc) {
        const set = sc as CustomStudySet;
        const n = (set.sessionCount ?? 0) + 1;
        const masteryLevel: StudyMasteryLevel = n >= 3 ? 'strong' : n >= 2 ? 'reviewed' : 'in_progress';
        const now = new Date().toISOString();
        void upsertSet({
          ...set,
          sessionCount: n,
          masteryLevel,
          lastStudiedAt: now,
          updatedAt: now,
        });
      }
      setShowSessionCompleteMessage(true);
      const t = setTimeout(() => setShowSessionCompleteMessage(false), 2200);
      return () => clearTimeout(t);
    }
  }, [
    state.phase,
    state.completedWorkSessions,
    selectedMethodId,
    onStudySessionComplete,
    selectedContent,
    upsertSet,
  ]);

  const applyCustomTimes = () => {
    const work = Number(workMinutes) || config.workMinutes;
    const br = Number(breakMinutes) || config.breakMinutes;
    updateConfig({ workMinutes: work, breakMinutes: br });
  };

  const totalForPhase =
    state.phase === 'work' ? config.workMinutes * 60 : config.breakMinutes * 60;
  const progress =
    totalForPhase === 0 ? 0 : Math.round(((totalForPhase - state.remainingSeconds) / totalForPhase) * 100);

  const isCustom = selectedCategory === 'custom';
  const showTimer = selectedMethod?.timerConfig != null || isCustom;
  const sessionActive = state.isRunning;
  const inFocusBlock = state.phase === 'work';

  const handleSelectMethod = (methodId: string) => {
    setSelectedMethodId(methodId);
    selectionScale.setValue(0);
    Animated.timing(selectionScale, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
    plannerOpacity.setValue(0.88);
    Animated.timing(plannerOpacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
  };

  const recommendedMethodId =
    contentMode === 'flashcards'
      ? 'review_flashcard'
      : contentMode === 'quiz'
        ? 'exam_timed'
        : contentMode === 'guide'
          ? 'deep_reading'
          : 'pomodoro_classic';

  const recommendedMethod = getStudyMethodById(recommendedMethodId);

  const applyRecommendedAndStart = () => {
    const rec = recommendedMethod;
    if (rec) {
      setSelectedCategory(rec.category);
      handleSelectMethod(rec.id);
      if (rec.timerConfig) {
        updateConfig(rec.timerConfig);
        setWorkMinutes(String(rec.timerConfig.workMinutes));
        setBreakMinutes(String(rec.timerConfig.breakMinutes));
      }
    }
    start();
  };

  const openCreateCustomSet = () => {
    setEditingCustomContent(null);
    setEditorTitle('');
    setEditorTopic('');
    setEditorSubject('biology');
    setEditorRaw('');
    setContentEditorOpen(true);
  };

  const openEditCustomSet = (set: CustomStudySet) => {
    setEditingCustomContent(set);
    setEditorTitle(set.title);
    setEditorTopic(set.topic);
    setEditorSubject(set.subject);
    if (set.mode === 'flashcards' && set.flashcards) {
      setEditorRaw(set.flashcards.map((c) => `${c.front}|${c.back}`).join('\n'));
    } else if (set.mode === 'quiz' && set.quiz) {
      setEditorRaw(
        set.quiz
          .map((q) => `${q.prompt}|${q.choices.join('|')}|${q.correctIndex + 1}`)
          .join('\n')
      );
    } else if (set.mode === 'guide' && set.guide) {
      setEditorRaw(set.guide.map((g) => `${g.heading}::${g.body}`).join('\n'));
    } else {
      setEditorRaw('');
    }
    setContentEditorOpen(true);
  };

  const saveCustomSet = async () => {
    const title = editorTitle.trim();
    if (!title) return;
    const lines = editorRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const now = new Date().toISOString();
    const base: CustomStudySet = {
      id: editingCustomContent?.id ?? newCustomSetId(),
      mode: contentMode,
      title,
      topic: editorTopic.trim() || title,
      subject: editorSubject,
      summary: `Custom ${contentMode} set`,
      createdAt: editingCustomContent?.createdAt ?? now,
      updatedAt: now,
    };
    if (contentMode === 'flashcards' || contentMode === 'custom') {
      base.flashcards = lines.map((line) => {
        const [front, back] = line.split('|');
        return { front: (front ?? '').trim(), back: (back ?? '').trim() };
      });
    } else if (contentMode === 'quiz') {
      base.quiz = lines
        .map((line) => {
          const parts = line.split('|').map((x) => x.trim());
          if (parts.length < 4) return null;
          const prompt = parts[0];
          const choiceParts = parts.slice(1, parts.length - 1);
          const rawCorrect = Number(parts[parts.length - 1]) || 1;
          return {
            prompt,
            choices: choiceParts,
            correctIndex: Math.max(0, Math.min(choiceParts.length - 1, rawCorrect - 1)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x != null);
    } else if (contentMode === 'guide') {
      base.guide = lines.map((line) => {
        const [heading, body] = line.split('::');
        return { heading: (heading ?? '').trim(), body: (body ?? '').trim() };
      });
    }
    await upsertSet(base);
    setSelectedContentId(base.id);
    setContentEditorOpen(false);
  };

  /* --- Student v2 hero metrics (read-only, derived from existing hooks) --- */
  const studyTodayGoal = 2;
  const last7DotsCompleted = useMemo(() => {
    const arr: boolean[] = [];
    const d = new Date(`${todayStr}T12:00:00`);
    d.setDate(d.getDate() - 6);
    for (let i = 0; i < 7; i++) {
      const key = d.toISOString().slice(0, 10);
      arr.push((sessionsByDate[key]?.sessions ?? 0) > 0);
      d.setDate(d.getDate() + 1);
    }
    return arr;
  }, [sessionsByDate, todayStr]);

  const heroRealityMessage = studentRealityMessages[0] ?? 'Open the book. Bully is watching.';
  const heroSeverity: 'savage' | 'warning' | 'chill' =
    overdueDeadlineCount > 0
      ? 'savage'
      : studyStreakDays === 0 && hasStudyHistory
        ? 'warning'
        : sessionsToday >= studyTodayGoal
          ? 'chill'
          : 'warning';

  return (
    <View style={styles.container}>
      {/* --- Student v2 hero: reality + stats row + start CTA --- */}
      <View style={studentHeroStyles.heroStack}>
        <RealityCheckCard
          title={heroRealityMessage}
          severity={heroSeverity}
          mode="student"
          eyebrow="STUDY REALITY"
          ctaLabel={showTimer ? 'Begin focus block' : undefined}
          onPressCta={showTimer ? () => start() : undefined}
        />

        <AppCard variant="elevated" title="Study rhythm" subtitle="Last 7 days · this week">
          <View style={studentHeroStyles.statsRow}>
            <StreakRing
              value={studyStreakDays}
              max={7}
              size={92}
              thickness={7}
              sublabel="study streak"
            />
            <View style={studentHeroStyles.statsCol}>
              <HeroStat
                value={weekSessionCount}
                label="Sessions /wk"
                sublabel={`~${estMinutesWeek} min focused`}
                compact
              />
              <HeroStat
                value={sessionsToday}
                label="Today"
                sublabel={
                  sessionsToday >= studyTodayGoal
                    ? 'Goal hit. Keep stacking.'
                    : sessionsToday === 0
                      ? 'Zero. Fix that.'
                      : `${studyTodayGoal - sessionsToday} to goal`
                }
                compact
              />
            </View>
          </View>

          <ProgressBar
            value={Math.min(sessionsToday, studyTodayGoal)}
            max={studyTodayGoal}
            color={accentColor}
            label={`Today · ${sessionsToday}/${studyTodayGoal} focus blocks`}
            showPercent
            style={studentHeroStyles.heroProgress}
          />

          <WeekDots
            completed={last7DotsCompleted}
            todayIndex={6}
            accentColor={accentColor}
            style={studentHeroStyles.heroWeek}
          />
        </AppCard>
      </View>

      <View style={styles.quickRow}>
        <AppButton
          variant="primary"
          size="lg"
          fullWidth={false}
          disabled={!showTimer}
          onPress={() => {
            if (showTimer) start();
          }}
          iconLeft={
            <MaterialIcons name="play-arrow" size={20} color="#fafafa" />
          }
          hapticStrength="medium"
          style={studentHeroStyles.quickPrimary}
        >
          Begin focus block
        </AppButton>
        <AppButton
          variant="secondary"
          size="lg"
          onPress={() => {
            setSelectedCategory('custom');
            setSelectedMethodId(null);
          }}
          iconLeft={
            <MaterialIcons name="tune" size={18} color={accentColor} />
          }
          hapticStrength="selection"
          style={studentHeroStyles.quickSecondary}
        >
          Custom session
        </AppButton>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}
      >
        {STUDY_METHOD_CATEGORIES.map((cat) => {
          const active = cat.id === selectedCategory;
          return (
            <Pressable
              key={cat.id}
              onPress={() => {
                setSelectedCategory(cat.id);
                if (cat.id === 'custom') {
                  setSelectedMethodId(null);
                } else {
                  const list = getStudyMethodsByCategory(cat.id);
                  const first = list[0];
                  setSelectedMethodId(first?.id ?? null);
                }
              }}
              style={[
                styles.categoryChip,
                active && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
              ]}
            >
              <Text
                style={[styles.categoryChipLabel, active && { color: accentColor }]}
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
          contentContainerStyle={styles.methodRow}
        >
          {methodsForCategory.map((method) => {
            const active = selectedMethodId === method.id;
            const cardStyle = [
              styles.methodCard,
              active && {
                borderColor: accentColor,
                backgroundColor: palette.surfaceElevated,
                borderWidth: 2,
                shadowColor: accentColor,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.35,
                shadowRadius: 6,
                elevation: 4,
              },
            ];
            const scale = active
              ? selectionScale.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] })
              : 1;
            return (
              <Pressable
                key={method.id}
                onPress={() => handleSelectMethod(method.id)}
              >
                <Animated.View
                  style={[
                    cardStyle,
                    { transform: [{ scale }] },
                  ]}
                >
                  <Text style={styles.methodName}>{method.name}</Text>
                  <Text style={styles.methodDesc} numberOfLines={2}>
                    {method.description}
                  </Text>
                </Animated.View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.contentCard}>
        <Text style={styles.contentHeaderTitle}>Study Content</Text>
        <Text style={styles.contentHeaderSub}>
          Pick mode + set, then jump straight into a matching timer.
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow}>
          {CONTENT_MODE_OPTIONS.map((m) => {
            const active = m.id === contentMode;
            return (
              <Pressable
                key={m.id}
                onPress={() => setContentMode(m.id)}
                style={[
                  styles.modeChip,
                  active && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
                ]}
              >
                <Text style={[styles.modeChipLabel, active && { color: accentColor }]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <TextInput
          placeholder="Search topics (Finance 101, biology cells, algebra...)"
          placeholderTextColor={palette.textMuted}
          value={contentSearch}
          onChangeText={setContentSearch}
          style={styles.contentSearchInput}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectRow}>
          <Pressable
            onPress={() => setContentSubject('all')}
            style={[
              styles.modeChip,
              contentSubject === 'all' && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
            ]}
          >
            <Text style={[styles.modeChipLabel, contentSubject === 'all' && { color: accentColor }]}>All</Text>
          </Pressable>
          {SUBJECT_OPTIONS.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => setContentSubject(s.id)}
              style={[
                styles.modeChip,
                contentSubject === s.id && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
              ]}
            >
              <Text style={[styles.modeChipLabel, contentSubject === s.id && { color: accentColor }]}>
                {s.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {contentMode === 'custom' && (
          <Pressable
            style={[styles.applyBtn, { borderColor: accentColor, alignSelf: 'flex-start', marginBottom: 8 }]}
            onPress={openCreateCustomSet}
          >
            <Text style={[styles.applyBtnLabel, { color: accentColor }]}>Create custom set</Text>
          </Pressable>
        )}

        {[...visibleCustom, ...visiblePremade].slice(0, 12).map((set) => {
          const active = selectedContentId === set.id;
          const isCustomSet = 'createdAt' in set;
          const countLabel =
            set.mode === 'flashcards'
              ? `${set.flashcards?.length ?? 0} cards`
              : set.mode === 'quiz'
                ? `${set.quiz?.length ?? 0} questions`
                : `${set.guide?.length ?? 0} sections`;
          return (
            <View
              key={set.id}
              style={[
                styles.contentSetRow,
                active && { borderColor: accentColor, backgroundColor: palette.surfaceElevated },
              ]}
            >
              <Pressable style={styles.contentSetMain} onPress={() => setSelectedContentId(set.id)}>
                <Text style={styles.contentSetTitle}>{set.title}</Text>
                <Text style={styles.contentSetMeta}>
                  {STUDY_SUBJECT_LABELS[set.subject]} · {countLabel}
                  {isCustomSet ? masteryHint((set as CustomStudySet).masteryLevel) : ''}
                </Text>
                <Text style={styles.contentSetSummary} numberOfLines={2}>
                  {set.summary ?? set.topic}
                </Text>
              </Pressable>
              {isCustomSet && (
                <>
                  <Pressable style={styles.tinyActionBtn} onPress={() => openEditCustomSet(set as CustomStudySet)}>
                    <Text style={styles.tinyActionLabel}>Edit</Text>
                  </Pressable>
                  <Pressable
                    style={styles.tinyActionBtn}
                    onPress={async () => {
                      await removeSet(set.id);
                      if (selectedContentId === set.id) setSelectedContentId(null);
                    }}
                  >
                    <Text style={[styles.tinyActionLabel, { color: '#f87171' }]}>Del</Text>
                  </Pressable>
                </>
              )}
            </View>
          );
        })}
        {visiblePremade.length + visibleCustom.length === 0 && (
          <Text style={styles.emptyContentLabel}>
            Nothing matches. Studying isn&apos;t finding itself either.
          </Text>
        )}

        {selectedContent && (
          <>
            <View style={styles.startRow}>
              <Text style={styles.startTitle}>
                Suggested timer: {recommendedMethod?.name ?? 'Classic 25/5'}
              </Text>
              <Text style={styles.startSub}>
                {recommendedMethod?.description ?? 'Start focused and track the session automatically.'}
              </Text>
              <Pressable
                style={[styles.startBtn, { borderColor: accentColor, backgroundColor: accentColor }]}
                onPress={applyRecommendedAndStart}
              >
                <Text style={styles.startBtnLabel}>Use suggestion & start</Text>
              </Pressable>
            </View>

            {contentMode === 'flashcards' && selectedContent.flashcards && selectedContent.flashcards.length > 0 && (
              <View style={styles.contentViewer}>
                <Text style={styles.viewerTitle}>
                  Card {flashIndex + 1}/{selectedContent.flashcards.length}
                </Text>
                <Text style={styles.viewerBody}>
                  {flashReveal
                    ? selectedContent.flashcards[flashIndex].back
                    : selectedContent.flashcards[flashIndex].front}
                </Text>
                <View style={styles.viewerActions}>
                  <Pressable
                    style={styles.viewerActionBtn}
                    onPress={() => setFlashIndex((i) => Math.max(0, i - 1))}
                  >
                    <Text style={styles.viewerActionLabel}>Previous</Text>
                  </Pressable>
                  <Pressable style={styles.viewerActionBtn} onPress={() => setFlashReveal((v) => !v)}>
                    <Text style={styles.viewerActionLabel}>{flashReveal ? 'Show front' : 'Reveal back'}</Text>
                  </Pressable>
                  <Pressable
                    style={styles.viewerActionBtn}
                    onPress={() =>
                      setFlashIndex((i) => Math.min(selectedContent.flashcards!.length - 1, i + 1))
                    }
                  >
                    <Text style={styles.viewerActionLabel}>Next</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {contentMode === 'quiz' && selectedContent.quiz && selectedContent.quiz.length > 0 && (
              <View style={styles.contentViewer}>
                <Text style={styles.viewerTitle}>
                  Q{quizIndex + 1}/{selectedContent.quiz.length}
                </Text>
                <Text style={styles.viewerBody}>{selectedContent.quiz[quizIndex].prompt}</Text>
                {selectedContent.quiz[quizIndex].choices.map((choice, idx) => (
                  <Pressable
                    key={`${quizIndex}-${idx}`}
                    style={[
                      styles.quizChoiceBtn,
                      quizAnswered &&
                        idx === selectedContent.quiz![quizIndex].correctIndex && {
                          borderColor: accentColor,
                        },
                    ]}
                    onPress={() => {
                      if (quizAnswered) return;
                      if (idx === selectedContent.quiz![quizIndex].correctIndex) {
                        setQuizCorrect((c) => c + 1);
                      }
                      setQuizAnswered(true);
                    }}
                  >
                    <Text style={styles.quizChoiceLabel}>{choice}</Text>
                  </Pressable>
                ))}
                <Text style={styles.quizScoreLabel}>
                  Score: {quizCorrect}/{selectedContent.quiz.length}
                </Text>
                <View style={styles.viewerActions}>
                  <Pressable
                    style={styles.viewerActionBtn}
                    onPress={() => {
                      if (quizIndex <= 0) return;
                      setQuizIndex((i) => i - 1);
                      setQuizAnswered(false);
                    }}
                  >
                    <Text style={styles.viewerActionLabel}>Previous</Text>
                  </Pressable>
                  <Pressable
                    style={styles.viewerActionBtn}
                    onPress={() => {
                      if (quizIndex >= selectedContent.quiz!.length - 1) return;
                      setQuizIndex((i) => i + 1);
                      setQuizAnswered(false);
                    }}
                  >
                    <Text style={styles.viewerActionLabel}>Next</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {contentMode === 'guide' && selectedContent.guide && selectedContent.guide.length > 0 && (
              <View style={styles.contentViewer}>
                {selectedContent.guide.map((sec, i) => (
                  <View key={`guide-sec-${i}`} style={{ marginBottom: 10 }}>
                    <Text style={styles.viewerTitle}>{sec.heading}</Text>
                    <Text style={styles.viewerBody}>{sec.body}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </View>

      {showTimer ? (
        <FocusCard
          accentColor={accentColor}
          palette={palette}
          progress={progress}
          timeLabel={timeLabel}
          phaseLabel={inFocusBlock ? 'Focus round' : 'Break'}
          sessionsToday={sessionsToday}
          isRunning={state.isRunning}
          showCompleteBanner={showSessionCompleteMessage}
          onStart={start}
          onPause={pause}
          onReset={reset}
          isDark={isDark}
        />
      ) : null}

      <Animated.View
        style={[
          styles.plannerCard,
          sessionActive && styles.plannerCardActive,
          { opacity: plannerOpacity },
        ]}
      >
        <View style={styles.plannerHeader}>
          <Text style={styles.plannerTitle}>
            {selectedMethod ? selectedMethod.name : isCustom ? 'Custom session' : 'Study planner'}
          </Text>
          {sessionActive ? (
            <Text style={[styles.plannerStatus, { color: accentColor }]}>
              {inFocusBlock ? 'Focus block active' : 'Break'}
            </Text>
          ) : state.completedWorkSessions > 0 ? (
            <Text style={styles.plannerStatus}>Completed session</Text>
          ) : (selectedMethod?.description || isCustom) ? (
            <Text style={styles.plannerSubtitle} numberOfLines={2}>
              {selectedMethod?.description ?? 'Set your own work and break times.'}
            </Text>
          ) : null}
        </View>

        {showTimer && (
          <>
            <View style={[styles.customRow, sessionActive && styles.customRowDimmed]}>
              <Text style={styles.customLabel}>Custom times</Text>
              <View style={styles.customInputs}>
                <View style={styles.customField}>
                  <Text style={styles.customFieldLabel}>Work (min)</Text>
                  <TextInput
                    value={workMinutes}
                    onChangeText={setWorkMinutes}
                    keyboardType="numeric"
                    style={[styles.customInput, { borderColor: accentColor }]}
                    placeholder="25"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>
                <View style={styles.customField}>
                  <Text style={styles.customFieldLabel}>Break (min)</Text>
                  <TextInput
                    value={breakMinutes}
                    onChangeText={setBreakMinutes}
                    keyboardType="numeric"
                    style={[styles.customInput, { borderColor: accentColor }]}
                    placeholder="5"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>
                <Pressable
                  style={[styles.applyBtn, { borderColor: accentColor }]}
                  onPress={applyCustomTimes}
                >
                  <Text style={[styles.applyBtnLabel, { color: accentColor }]}>Apply</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}

        {!showTimer && (
          <Text style={styles.plannerHint}>
            Select a study method above to see the timer and start a session.
          </Text>
        )}
        {showTimer && sessionActive && (
          <Text style={[styles.sessionInProgressHint, { color: accentColor }]}>
            Session in progress
          </Text>
        )}
      </Animated.View>

      <View style={styles.deadlinesCard}>
        <View style={styles.deadlinesHeader}>
          <Text style={styles.deadlinesTitle}>Deadlines</Text>
          <Pressable
            style={[styles.addDeadlineBtn, { borderColor: accentColor }]}
            onPress={() => {
              setEditingDeadline({
                title: '',
                dateStr: selectedDateStr,
                note: '',
              });
              setDeadlineTitle('');
              setDeadlineDateStr(selectedDateStr);
              setDeadlineNote('');
            }}
          >
            <MaterialIcons name="add" size={18} color={accentColor} />
            <Text style={[styles.addDeadlineLabel, { color: accentColor }]}>Add deadline</Text>
          </Pressable>
        </View>
        {upcomingDeadlines.length === 0 ? (
          <Text style={styles.deadlinesEmpty}>
            No deadlines on the board. That assignment isn&apos;t finishing itself.
          </Text>
        ) : (
          upcomingDeadlines.map((d) => (
            <Pressable
              key={d.id}
              style={styles.deadlineRow}
              onPress={() => {
                setEditingDeadline(d);
                setDeadlineTitle(d.title);
                setDeadlineDateStr(d.dateStr);
                setDeadlineNote(d.note ?? '');
              }}
            >
              <View style={styles.deadlineContent}>
                <Text style={styles.deadlineTitle}>{d.title}</Text>
                <Text style={styles.deadlineDate}>{formatDeadlineDate(d.dateStr)}</Text>
                {d.note ? (
                  <Text style={styles.deadlineNote} numberOfLines={1}>{d.note}</Text>
                ) : null}
              </View>
              <MaterialIcons name="chevron-right" size={18} color={palette.textMuted} />
            </Pressable>
          ))
        )}
      </View>

      {studentRealityMessages.length > 1 ? (
        <View style={{ marginBottom: 16 }}>
          <RealityCheckCard
            title={
              studentRealityMessages[1] ??
              "Lock in before Canvas humbles you."
            }
            message={studentRealityMessages[2]}
            severity={heroSeverity === 'savage' ? 'savage' : 'warning'}
            mode="student"
            eyebrow="MORE REALITY"
          />
        </View>
      ) : null}

      <Modal visible={contentEditorOpen} transparent animationType="fade">
        <View style={styles.deadlineModalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setContentEditorOpen(false)} />
          <View style={styles.deadlineModalContent}>
            <Text style={styles.deadlineModalTitle}>
              {editingCustomContent ? 'Edit custom set' : 'New custom set'}
            </Text>
            <TextInput
              style={[styles.deadlineInput, { borderColor: accentColor }]}
              placeholder="Title"
              placeholderTextColor={palette.textMuted}
              value={editorTitle}
              onChangeText={setEditorTitle}
            />
            <TextInput
              style={[styles.deadlineInput, { borderColor: accentColor }]}
              placeholder="Topic"
              placeholderTextColor={palette.textMuted}
              value={editorTopic}
              onChangeText={setEditorTopic}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectRow}>
              {SUBJECT_OPTIONS.map((s) => (
                <Pressable
                  key={s.id}
                  style={[
                    styles.modeChip,
                    editorSubject === s.id && { backgroundColor: `${accentColor}33`, borderColor: accentColor },
                  ]}
                  onPress={() => setEditorSubject(s.id)}
                >
                  <Text style={[styles.modeChipLabel, editorSubject === s.id && { color: accentColor }]}>
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              style={[styles.deadlineInput, styles.deadlineNoteInput, { borderColor: accentColor, minHeight: 90 }]}
              placeholder={
                contentMode === 'flashcards' || contentMode === 'custom'
                  ? 'One card per line: Front|Back'
                  : contentMode === 'quiz'
                    ? 'One question per line: Prompt|A|B|C|D|Correct(1-4)'
                    : 'One section per line: Heading::Body'
              }
              placeholderTextColor={palette.textMuted}
              value={editorRaw}
              onChangeText={setEditorRaw}
              multiline
            />
            <View style={styles.deadlineModalActions}>
              {editingCustomContent ? (
                <Pressable
                  style={[styles.deadlineModalBtn, styles.deadlineDeleteBtn]}
                  onPress={async () => {
                    await removeSet(editingCustomContent.id);
                    setContentEditorOpen(false);
                  }}
                >
                  <Text style={styles.deadlineDeleteLabel}>Delete</Text>
                </Pressable>
              ) : null}
              <View style={styles.deadlineModalRight}>
                <Pressable
                  style={[styles.deadlineModalBtn, { borderColor: palette.border }]}
                  onPress={() => setContentEditorOpen(false)}
                >
                  <Text style={styles.deadlineCancelLabel}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.deadlineModalBtn, { backgroundColor: accentColor }]}
                  onPress={saveCustomSet}
                >
                  <Text style={styles.deadlineSaveLabel}>Save</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={editingDeadline != null} transparent animationType="fade">
        <View style={styles.deadlineModalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditingDeadline(null)} />
          <View style={styles.deadlineModalContent}>
            <Text style={styles.deadlineModalTitle}>
              {editingDeadline?.id ? 'Edit deadline' : 'New deadline'}
            </Text>
            <TextInput
              style={[styles.deadlineInput, { borderColor: accentColor }]}
              placeholder="Title"
              placeholderTextColor={palette.textMuted}
              value={deadlineTitle}
              onChangeText={setDeadlineTitle}
            />
            <TextInput
              style={[styles.deadlineInput, { borderColor: accentColor }]}
              placeholder="Date (YYYY-MM-DD)"
              placeholderTextColor={palette.textMuted}
              value={deadlineDateStr}
              onChangeText={setDeadlineDateStr}
            />
            <TextInput
              style={[styles.deadlineInput, styles.deadlineNoteInput, { borderColor: accentColor }]}
              placeholder="Note (optional)"
              placeholderTextColor={palette.textMuted}
              value={deadlineNote}
              onChangeText={setDeadlineNote}
              multiline
            />
            <View style={styles.deadlineModalActions}>
              {editingDeadline?.id ? (
                <Pressable
                  style={[styles.deadlineModalBtn, styles.deadlineDeleteBtn]}
                  onPress={async () => {
                    await onDeleteDeadline(editingDeadline.id!);
                    setEditingDeadline(null);
                  }}
                >
                  <Text style={styles.deadlineDeleteLabel}>Delete</Text>
                </Pressable>
              ) : null}
              <View style={styles.deadlineModalRight}>
                <Pressable
                  style={[styles.deadlineModalBtn, { borderColor: palette.border }]}
                  onPress={() => setEditingDeadline(null)}
                >
                  <Text style={styles.deadlineCancelLabel}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.deadlineModalBtn, { backgroundColor: accentColor }]}
                  onPress={async () => {
                    const title = deadlineTitle.trim();
                    const dateStr = deadlineDateStr.trim() || selectedDateStr;
                    if (!title) return;
                    if (editingDeadline?.id) {
                      await onUpdateDeadline(editingDeadline.id, { title, dateStr, note: deadlineNote.trim() || undefined });
                    } else {
                      await onAddDeadline({ title, dateStr, note: deadlineNote.trim() || undefined });
                    }
                    setEditingDeadline(null);
                  }}
                >
                  <Text style={styles.deadlineSaveLabel}>Save</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const studentHeroStyles = StyleSheet.create({
  heroStack: {
    gap: 12,
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  statsCol: {
    flex: 1,
    gap: 12,
  },
  heroProgress: {
    marginTop: 16,
  },
  heroWeek: {
    marginTop: 16,
  },
  quickPrimary: {
    flex: 1,
  },
  quickSecondary: {
    flex: 1,
  },
});
