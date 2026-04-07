/**
 * Cross-mode discipline score types. Rules live in the engine; modes contribute via inputs only.
 */

import type { ModeId } from '@/shared/data/modes';
import type { Task } from '@/shared/data/mock';

export interface DisciplineDayMeta {
  workoutsStarted?: number;
  workoutsCompleted?: number;
  workoutsAbandoned?: number;
  /** Rep-level checkoffs during live sessions (partial credit if workout not finished). */
  gymExercisesCheckedToday?: number;
}

export interface DisciplineStateV1 {
  version: 1;
  /** YYYY-MM-DD when the user completed the global daily check-in */
  checkInDates: string[];
  dayMeta: Record<string, DisciplineDayMeta>;
  /** Last computed score per day (for trends / weekly average) */
  scoreByDate: Record<string, number>;
}

export const DEFAULT_DISCIPLINE_STATE: DisciplineStateV1 = {
  version: 1,
  checkInDates: [],
  dayMeta: {},
  scoreByDate: {},
};

/** Snapshot used to compute score — assembled from existing app storage + discipline blob. */
export interface DisciplineScoreInputs {
  dateStr: string;
  checkedInToday: boolean;
  allTasksToday: Task[];
  studySessionsToday: number;
  finance: {
    expensesToday: number;
    incomeToday: number;
    spentMonth: number;
    monthlyBudget: number;
  } | null;
  dayMeta: DisciplineDayMeta;
}

export interface DisciplineScoreResult {
  score: number;
  /** Short status line (Bully tone) */
  statusLabel: string;
  /** Optional breakdown for debugging / future UI */
  breakdown: {
    checkIn: number;
    checklist: number;
    gym: number;
    student: number;
    finance: number;
  };
}

export const SCORE_MODES_FOR_CHECKLIST: ModeId[] = ['gym', 'money', 'school'];
