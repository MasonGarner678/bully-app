/**
 * Rule-based Discipline Score (0–100) from cross-mode inputs.
 * Add or tune rules here and in mode-shaped helpers below — avoid scattering across screens.
 */

import type { ModeId } from '@/shared/data/modes';
import type { DisciplineScoreInputs, DisciplineScoreResult } from '@/features/streaks/services/discipline/types';
import { SCORE_MODES_FOR_CHECKLIST } from '@/features/streaks/services/discipline/types';

const MAX = {
  checkIn: 22,
  checklist: 28,
  gym: 18,
  student: 18,
  finance: 14,
} as const;

export function statusLabelForScore(score: number): string {
  if (score >= 86) return 'Locked in';
  if (score >= 68) return 'Strong day';
  if (score >= 48) return 'In the fight';
  if (score >= 28) return 'Slipping';
  return 'No cover';
}

function tasksForMode(tasks: DisciplineScoreInputs['allTasksToday'], mode: ModeId) {
  return tasks.filter((t) => t.mode === mode);
}

function checklistPoints(inputs: DisciplineScoreInputs): number {
  const rates: number[] = [];
  for (const mode of SCORE_MODES_FOR_CHECKLIST) {
    const list = tasksForMode(inputs.allTasksToday, mode);
    if (list.length === 0) continue;
    const done = list.filter((t) => t.completed).length;
    rates.push(done / list.length);
  }
  if (rates.length === 0) {
    return Math.round(MAX.checklist * 0.45);
  }
  const avg = rates.reduce((a, b) => a + b, 0) / rates.length;
  return Math.round(avg * MAX.checklist);
}

/** Partial credit for reps completed without a full workout finish (capped). */
function gymExerciseCheckoffBonus(meta: DisciplineScoreInputs['dayMeta']): number {
  const n = meta.gymExercisesCheckedToday ?? 0;
  if (n <= 0) return 0;
  return Math.min(6, n * 2);
}

function gymPoints(meta: DisciplineScoreInputs['dayMeta']): number {
  const completed = meta.workoutsCompleted ?? 0;
  const abandoned = meta.workoutsAbandoned ?? 0;
  const started = meta.workoutsStarted ?? 0;
  const partial = gymExerciseCheckoffBonus(meta);

  if (completed > 0) {
    let pts = Math.min(MAX.gym, 14 + Math.min(4, completed * 2));
    if (abandoned > 0) pts = Math.max(0, pts - 6);
    return pts;
  }
  let pts = 0;
  if (abandoned > 0) pts = Math.max(0, 4 - abandoned * 4);
  else if (started > 0) pts = Math.min(8, 4 + started * 2);
  pts += partial;
  return Math.min(MAX.gym, pts);
}

function studentPoints(inputs: DisciplineScoreInputs): number {
  const school = tasksForMode(inputs.allTasksToday, 'school');
  const total = school.length;
  const done = school.filter((t) => t.completed).length;
  const rate = total > 0 ? done / total : 1;
  const sessions = inputs.studySessionsToday;

  let pts = 0;
  if (sessions >= 1) pts += 11;
  if (sessions >= 2) pts += 4;
  if (sessions >= 4) pts += 3;
  if (total > 0 && sessions === 0 && rate < 0.5) pts = Math.max(0, pts - 8);
  return Math.min(MAX.student, pts);
}

function financePoints(inputs: DisciplineScoreInputs): number {
  const f = inputs.finance;
  if (!f) return Math.round(MAX.finance * 0.35);

  let pts = 0;
  if (f.expensesToday > 0 || f.incomeToday > 0) pts += 8;
  if (f.expensesToday > 0 && f.incomeToday > 0) pts += 4;
  if (f.expensesToday >= 2) pts += 2;

  const cap = f.monthlyBudget;
  if (cap > 0 && f.spentMonth > cap * 1.05) {
    pts = Math.max(0, pts - 6);
  } else if (cap > 0 && f.spentMonth > cap) {
    pts = Math.max(0, pts - 3);
  }

  return Math.min(MAX.finance, pts);
}

export function computeDisciplineScore(inputs: DisciplineScoreInputs): DisciplineScoreResult {
  const checkIn = inputs.checkedInToday ? MAX.checkIn : 0;
  const checklist = checklistPoints(inputs);
  const gym = gymPoints(inputs.dayMeta);
  const student = studentPoints(inputs);
  const finance = financePoints(inputs);

  let raw = checkIn + checklist + gym + student + finance;
  const score = Math.min(100, Math.max(0, raw));
  return {
    score,
    statusLabel: statusLabelForScore(score),
    breakdown: { checkIn, checklist, gym, student, finance },
  };
}
