// TODO: PLUS FEATURE - AI study coach recommendations
// TODO: PLUS FEATURE - adaptive review recommendations

import type { Deadline } from '@/features/student/services/deadlineStorage';
import type { StudySessionsMap } from '@/features/student/services/studyProgressStorage';
import {
  consecutiveStudyDaysEndingAt,
  sessionsInRollingDays,
} from '@/features/student/services/studentStudyStreak';
import { STUDY_SUBJECT_LABELS } from '@/features/student/types/studyContent';
import type { StudySubject } from '@/features/student/types/studyContent';

export type StudyMissionKind =
  | 'overdue_deadline'
  | 'due_soon'
  | 'streak_risk'
  | 'catch_up'
  | 'focus_block'
  | 'content_continue';

export type StudyMission = {
  kind: StudyMissionKind;
  title: string;
  subtitle: string;
  urgency: string;
  estMinutes: number;
  ctaLabel: string;
  streakPreserving: boolean;
  subjectLabel?: string;
};

function overdue(deadlines: Deadline[], todayStr: string): Deadline[] {
  return deadlines.filter((d) => d.dateStr < todayStr).sort((a, b) => a.dateStr.localeCompare(b.dateStr));
}

function dueWithin(deadlines: Deadline[], todayStr: string, days: number): Deadline[] {
  const end = new Date(todayStr + 'T12:00:00');
  end.setDate(end.getDate() + days);
  const endStr = end.toISOString().slice(0, 10);
  return deadlines
    .filter((d) => d.dateStr >= todayStr && d.dateStr <= endStr)
    .sort((a, b) => a.dateStr.localeCompare(b.dateStr));
}

export function buildStudyMission(opts: {
  todayStr: string;
  deadlines: Deadline[];
  sessionsToday: number;
  sessionsByDate: StudySessionsMap;
  /** Last opened / selected content title for "continue" */
  continueTitle?: string | null;
  continueSubject?: StudySubject | null;
}): StudyMission {
  const { todayStr, deadlines, sessionsToday, sessionsByDate } = opts;
  const over = overdue(deadlines, todayStr);
  const soon = dueWithin(deadlines, todayStr, 3);
  const streakEndingToday = consecutiveStudyDaysEndingAt(sessionsByDate, todayStr);
  const streakEndingYesterday = (() => {
    const d = new Date(todayStr + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    return consecutiveStudyDaysEndingAt(sessionsByDate, d.toISOString().slice(0, 10));
  })();
  const weekSessions = sessionsInRollingDays(sessionsByDate, todayStr, 7);
  const gapRisk = streakEndingYesterday >= 2 && sessionsToday === 0;

  if (over.length > 0) {
    const d = over[0]!;
    return {
      kind: 'overdue_deadline',
      title: `Catch up: ${d.title}`,
      subtitle: `Was due ${d.dateStr} — calendar doesn’t negotiate.`,
      urgency: 'Overdue — this is the real boss fight.',
      estMinutes: 35,
      ctaLabel: 'Start study session',
      streakPreserving: true,
    };
  }

  if (soon.length > 0) {
    const d = soon[0]!;
    return {
      kind: 'due_soon',
      title: `Prep: ${d.title}`,
      subtitle: `Due ${d.dateStr} — beat the panic window.`,
      urgency: 'Due soon — stack focus before it becomes chaos.',
      estMinutes: 30,
      ctaLabel: 'Start study session',
      streakPreserving: true,
      subjectLabel: undefined,
    };
  }

  if (gapRisk) {
    return {
      kind: 'streak_risk',
      title: 'Don’t ghost your streak',
      subtitle: `${streakEndingYesterday}-day run on the line today.`,
      urgency: 'One honest block keeps the story alive.',
      estMinutes: 25,
      ctaLabel: 'Start study session',
      streakPreserving: false,
    };
  }

  if (weekSessions === 0 && Object.keys(sessionsByDate).some((k) => (sessionsByDate[k]?.sessions ?? 0) > 0)) {
    return {
      kind: 'catch_up',
      title: 'Weekly study is cold',
      subtitle: 'No sessions logged in the last 7 days.',
      urgency: 'Comeback mode: start small, finish real.',
      estMinutes: 20,
      ctaLabel: 'Start study session',
      streakPreserving: true,
    };
  }

  if (opts.continueTitle) {
    const sub =
      opts.continueSubject != null ? STUDY_SUBJECT_LABELS[opts.continueSubject] ?? opts.continueSubject : undefined;
    return {
      kind: 'content_continue',
      title: `Continue: ${opts.continueTitle}`,
      subtitle: sub ? `${sub} — pick up where you left off.` : 'Pick up where you left off.',
      urgency: 'Momentum beats restarting from zero.',
      estMinutes: 25,
      ctaLabel: 'Start study session',
      streakPreserving: true,
      subjectLabel: sub,
    };
  }

  return {
    kind: 'focus_block',
    title: 'Stack a focus block',
    subtitle:
      streakEndingToday > 0
        ? `${streakEndingToday}-day streak active — add another honest rep.`
        : 'No drama on the calendar — build depth anyway.',
    urgency: 'Deep work is the flex.',
    estMinutes: 25,
    ctaLabel: 'Start study session',
    streakPreserving: streakEndingToday > 0,
  };
}
