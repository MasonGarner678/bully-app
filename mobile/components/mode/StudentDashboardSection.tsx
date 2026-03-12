import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import { usePomodoroTimer } from '@/hooks/usePomodoroTimer';
import { ProgressRing } from '@/components/ui/ProgressRing';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface StudentDashboardSectionProps {
  accentColor: string;
}

const MOCK_DEADLINES = [
  { id: '1', title: 'Project proposal', date: 'Mar 20' },
  { id: '2', title: 'Midterm exam', date: 'Mar 28' },
  { id: '3', title: 'Essay draft', date: 'Apr 02' },
];

export function StudentDashboardSection({ accentColor }: StudentDashboardSectionProps) {
  const { config, state, start, pause, reset, updateConfig, timeLabel } = usePomodoroTimer();
  const [workMinutes, setWorkMinutes] = useState(String(config.workMinutes));
  const [breakMinutes, setBreakMinutes] = useState(String(config.breakMinutes));

  const applyCustomTimes = () => {
    const work = Number(workMinutes) || config.workMinutes;
    const br = Number(breakMinutes) || config.breakMinutes;
    updateConfig({ workMinutes: work, breakMinutes: br });
  };

  const totalForPhase =
    state.phase === 'work' ? config.workMinutes * 60 : config.breakMinutes * 60;
  const progress = totalForPhase === 0 ? 0 : Math.round(((totalForPhase - state.remainingSeconds) / totalForPhase) * 100);

  return (
    <View style={styles.container}>
      <View style={styles.pomodoroCard}>
        <View style={styles.pomodoroHeader}>
          <Text style={[styles.sectionTitle, { color: accentColor }]}>Pomodoro focus</Text>
          <Text style={styles.pomodoroSubtitle}>
            {state.phase === 'work' ? 'Deep work block' : 'Break – don’t pretend it’s forever.'}
          </Text>
        </View>
        <View style={styles.pomodoroContent}>
          <ProgressRing progress={progress} size={80} strokeWidth={6} fillColor={accentColor} />
          <View style={styles.pomodoroInfo}>
            <Text style={styles.timerLabel}>{timeLabel}</Text>
            <Text style={styles.timerPhase}>
              {state.phase === 'work' ? 'Focus' : 'Break'} • {state.completedWorkSessions} sessions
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
                  <Text style={[styles.timerBtnLabel, { color: accentColor }]}>Start</Text>
                </Pressable>
              )}
              <Pressable style={styles.timerBtn} onPress={reset}>
                <MaterialIcons name="replay" size={18} color={colors.textSecondary} />
                <Text style={styles.timerBtnLabel}>Reset</Text>
              </Pressable>
            </View>
          </View>
        </View>
        <View style={styles.customRow}>
          <Text style={styles.customLabel}>Custom times</Text>
          <View style={styles.customInputs}>
            <View style={styles.customField}>
              <Text style={styles.customFieldLabel}>Work</Text>
              <TextInput
                value={workMinutes}
                onChangeText={setWorkMinutes}
                keyboardType="numeric"
                style={styles.customInput}
                placeholder="25"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <View style={styles.customField}>
              <Text style={styles.customFieldLabel}>Break</Text>
              <TextInput
                value={breakMinutes}
                onChangeText={setBreakMinutes}
                keyboardType="numeric"
                style={styles.customInput}
                placeholder="5"
                placeholderTextColor={colors.textMuted}
              />
            </View>
            <Pressable style={[styles.applyBtn, { borderColor: accentColor }]} onPress={applyCustomTimes}>
              <Text style={[styles.applyBtnLabel, { color: accentColor }]}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={styles.sessionsCard}>
        <Text style={styles.subTitle}>Study sessions</Text>
        <Text style={styles.helperText}>
          Each completed focus block is one session. Today: {state.completedWorkSessions}.
        </Text>
      </View>

      <View style={styles.deadlinesCard}>
        <Text style={styles.subTitle}>Upcoming deadlines</Text>
        {MOCK_DEADLINES.map((d) => (
          <View key={d.id} style={styles.deadlineRow}>
            <View>
              <Text style={styles.deadlineTitle}>{d.title}</Text>
              <Text style={styles.deadlineDate}>{d.date}</Text>
            </View>
            <MaterialIcons name="arrow-forward-ios" size={14} color={colors.textMuted} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.section,
    gap: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
  },
  pomodoroCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  pomodoroHeader: {
    marginBottom: spacing.md,
  },
  pomodoroSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  pomodoroContent: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'center',
  },
  pomodoroInfo: {
    flex: 1,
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
    borderColor: colors.border,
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
  sessionsCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  subTitle: {
    ...typography.bodyStrong,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  helperText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  deadlinesCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
});

