import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  Animated,
  Modal,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import { usePomodoroTimer } from '@/hooks/usePomodoroTimer';
import { ProgressRing } from '@/components/ui/ProgressRing';
import {
  STUDY_METHOD_CATEGORIES,
  getStudyMethodsByCategory,
  getStudyMethodById,
  type StudyMethodCategory,
  type StudyMethod,
} from '@/data/studyMethods';
import type { Deadline } from '@/lib/deadlineStorage';
import { getUpcomingDeadlines } from '@/lib/deadlineStorage';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

function formatDeadlineDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface StudentDashboardSectionProps {
  accentColor: string;
  sessionsToday?: number;
  onStudySessionComplete?: (methodId?: string) => void;
  selectedStudyDate?: Date;
  deadlines: Deadline[];
  onAddDeadline: (d: Omit<Deadline, 'id'>) => Promise<Deadline>;
  onUpdateDeadline: (id: string, updates: Partial<Omit<Deadline, 'id'>>) => Promise<void>;
  onDeleteDeadline: (id: string) => Promise<void>;
}

export function StudentDashboardSection({
  accentColor,
  sessionsToday = 0,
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
  const prevPhaseRef = useRef<'work' | 'break'>('work');
  const prevCompletedRef = useRef(0);
  const selectionScale = useRef(new Animated.Value(1)).current;
  const plannerOpacity = useRef(new Animated.Value(1)).current;

  const selectedDateStr = selectedStudyDate.toISOString().slice(0, 10);
  const upcomingDeadlines = getUpcomingDeadlines(deadlines, selectedDateStr);

  const methodsForCategory = getStudyMethodsByCategory(selectedCategory);
  const selectedMethod = getStudyMethodById(selectedMethodId);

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
      setShowSessionCompleteMessage(true);
      const t = setTimeout(() => setShowSessionCompleteMessage(false), 2200);
      return () => clearTimeout(t);
    }
  }, [state.phase, state.completedWorkSessions, selectedMethodId, onStudySessionComplete]);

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

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>Suggested study methods</Text>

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
                backgroundColor: colors.surfaceElevated,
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
            {showSessionCompleteMessage && (
              <View style={[styles.sessionCompleteBanner, { borderColor: accentColor }]}>
                <Text style={styles.sessionCompleteTitle}>Session complete</Text>
                <Text style={[styles.sessionCompleteSub, { color: accentColor }]}>
                  +1 study streak
                </Text>
              </View>
            )}
            <View style={styles.pomodoroContent}>
              <ProgressRing
                progress={progress}
                size={80}
                strokeWidth={6}
                fillColor={accentColor}
              />
              <View style={styles.pomodoroInfo}>
                <Text style={styles.timerSectionLabel}>Timer</Text>
                <Text style={styles.timerLabel}>{timeLabel}</Text>
                <Text style={styles.timerPhase}>
                  {inFocusBlock ? 'Focus' : 'Break'}
                </Text>
                <Text style={[styles.timerSessionsToday, { color: accentColor }]}>
                  {sessionsToday} session{sessionsToday === 1 ? '' : 's'} today
                </Text>
                <View style={styles.timerActions}>
                  {state.isRunning ? (
                    <Pressable style={styles.timerBtn} onPress={pause}>
                      <MaterialIcons name="pause" size={18} color={accentColor} />
                      <Text style={[styles.timerBtnLabel, { color: accentColor }]}>Pause</Text>
                    </Pressable>
                  ) : (
                    <Pressable style={styles.timerBtn} onPress={start}>
                      <MaterialIcons name="play-arrow" size={18} color={accentColor} />
                      <Text style={[styles.timerBtnLabel, { color: accentColor }]}>Start session</Text>
                    </Pressable>
                  )}
                  <Pressable style={styles.timerBtn} onPress={reset}>
                    <MaterialIcons name="replay" size={18} color={colors.textSecondary} />
                    <Text style={styles.timerBtnLabel}>Reset</Text>
                  </Pressable>
                </View>
              </View>
            </View>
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
                    placeholderTextColor={colors.textMuted}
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
                    placeholderTextColor={colors.textMuted}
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
          <Text style={styles.deadlinesEmpty}>No deadlines. Tap Add deadline to plan.</Text>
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
              <MaterialIcons name="chevron-right" size={18} color={colors.textMuted} />
            </Pressable>
          ))
        )}
      </View>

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
              placeholderTextColor={colors.textMuted}
              value={deadlineTitle}
              onChangeText={setDeadlineTitle}
            />
            <TextInput
              style={[styles.deadlineInput, { borderColor: accentColor }]}
              placeholder="Date (YYYY-MM-DD)"
              placeholderTextColor={colors.textMuted}
              value={deadlineDateStr}
              onChangeText={setDeadlineDateStr}
            />
            <TextInput
              style={[styles.deadlineInput, styles.deadlineNoteInput, { borderColor: accentColor }]}
              placeholder="Note (optional)"
              placeholderTextColor={colors.textMuted}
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
                  style={[styles.deadlineModalBtn, { borderColor: colors.border }]}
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
  methodRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  methodCard: {
    width: 200,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  methodName: {
    ...typography.bodyStrong,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  methodDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  plannerCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  plannerCardActive: {
    borderColor: colors.border,
  },
  plannerHeader: {
    marginBottom: spacing.md,
  },
  plannerTitle: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  plannerStatus: {
    ...typography.captionStrong,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  plannerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  plannerHint: {
    ...typography.caption,
    color: colors.textMuted,
  },
  sessionInProgressHint: {
    ...typography.caption,
    marginTop: spacing.md,
  },
  customRowDimmed: {
    opacity: 0.85,
  },
  pomodoroContent: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'center',
  },
  sessionCompleteBanner: {
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  sessionCompleteTitle: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  sessionCompleteSub: {
    ...typography.captionStrong,
    marginTop: 2,
  },
  pomodoroInfo: {
    flex: 1,
  },
  timerSectionLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: 2,
  },
  timerLabel: {
    ...typography.h2,
    color: colors.text,
  },
  timerPhase: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  timerSessionsToday: {
    ...typography.captionStrong,
    marginTop: 2,
  },
  timerActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  timerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  timerBtnLabel: {
    ...typography.captionStrong,
    color: colors.textSecondary,
  },
  customRow: {
    marginTop: spacing.lg,
  },
  customLabel: {
    ...typography.captionStrong,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  customInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  customField: {
    flex: 1,
  },
  customFieldLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: 2,
  },
  customInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    ...typography.caption,
    color: colors.text,
  },
  applyBtn: {
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  applyBtnLabel: {
    ...typography.captionStrong,
  },
  deadlinesCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  deadlinesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  deadlinesTitle: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  addDeadlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: borderRadius.full,
  },
  addDeadlineLabel: {
    ...typography.captionStrong,
  },
  deadlinesEmpty: {
    ...typography.caption,
    color: colors.textMuted,
    paddingVertical: spacing.md,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  deadlineContent: {
    flex: 1,
  },
  deadlineTitle: {
    ...typography.body,
    color: colors.text,
  },
  deadlineDate: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deadlineNote: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  deadlineModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  deadlineModalContent: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deadlineModalTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  deadlineInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  deadlineNoteInput: {
    minHeight: 56,
  },
  deadlineModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  deadlineModalRight: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  deadlineModalBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  deadlineDeleteBtn: {
    borderWidth: 1,
    borderColor: colors.error,
  },
  deadlineDeleteLabel: {
    ...typography.captionStrong,
    color: colors.error,
  },
  deadlineCancelLabel: {
    ...typography.captionStrong,
    color: colors.textSecondary,
  },
  deadlineSaveLabel: {
    ...typography.captionStrong,
    color: colors.text,
  },
});
