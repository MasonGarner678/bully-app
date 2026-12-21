/**
 * Test data for the sync / merge integration tests: a "phone" (local data written through the
 * real storage modules) and an existing account's server data (inserted with the service role).
 * Test-only.
 */

import type { FinanceState } from '@/features/finance/types/finance';
import type { ExercisePerformanceRecord, SessionLogEntry } from '@/features/gym/services/gymOsStorage';
import type { WorkoutAdjustment } from '@/features/gym/services/gymAdaptive';
import type { CustomStudySet } from '@/features/student/types/studyContent';
import type { StreakStats } from '@/shared/data/mock';
import { insertRows, rid, type App } from '@test/localStack';

export type PhoneData = {
  finance: FinanceState;
  perf: Record<string, ExercisePerformanceRecord>;
  adjustments: Record<string, WorkoutAdjustment>;
  logs: SessionLogEntry[];
  streak: StreakStats;
  deadlines: { title: string; dateStr: string; note?: string }[];
  studySets: CustomStudySet[];
  /** Study sessions per day (recorded one by one). */
  studyDays: Record<string, number>;
};

export function studySet(id: string, title: string, updatedAt = '2026-11-30T10:00:00.000Z'): CustomStudySet {
  return {
    id,
    mode: 'flashcards',
    title,
    subject: 'biology',
    topic: 'cells',
    flashcards: [{ front: `Q ${title}`, back: 'A' }],
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt,
  };
}

/** Local data of a phone with something in every synced module. Ids are unique per call. */
export function phoneData(): PhoneData {
  return {
    finance: {
      budget: { monthlyTotal: 999, categoryCaps: { food: 150 } },
      expenses: [
        {
          id: rid('exp-a'),
          amount: 12.5,
          categoryId: 'food',
          description: 'Lunch',
          date: '2026-12-01',
          tag: 'need',
          createdAt: '2026-12-01T12:00:00.000Z',
          sourceType: 'manual',
        },
      ],
      income: [
        { id: rid('inc-a'), amount: 500, source: 'Job', date: '2026-12-01', createdAt: '2026-12-01T09:00:00.000Z' },
      ],
      customCategories: [{ id: rid('cat-a'), name: 'Jest Hobby', isCustom: true }],
      subscriptions: [
        {
          id: rid('sub-a'),
          name: 'Music',
          monthlyAmount: 9.99,
          nextChargeDate: '2026-12-15',
          createdAt: '2026-11-15T09:00:00.000Z',
        },
      ],
      streak: { current: 2, longest: 4, lastActivityDate: '2026-12-01' },
      miniStreaks: {
        tracking: { kind: 'tracking', current: 1, longest: 1, lastDate: '2026-12-01' },
      },
    },
    perf: {
      bench: { lastWeight: 60, lastReps: 8, bestWeight: 70, bestReps: 10, lastUpdated: '2026-12-01T10:00:00.000Z' },
    },
    adjustments: {
      'push-a': { repsOffset: 1, setsOffset: 0 },
    },
    logs: [
      { date: '2026-11-28', workoutId: 'push-a', outcome: 'completed', durationSec: 1800, volume: 4200 },
      { date: '2026-11-30', workoutId: 'legs-a', outcome: 'abandoned', durationSec: 600, volume: 900.5 },
    ],
    streak: { current: 3, longest: 7, lastCompletedDate: '2026-12-01' },
    deadlines: [
      { title: 'Jest essay', dateStr: '2026-12-10', note: 'intro' },
      { title: 'Jest lab', dateStr: '2026-12-12' },
    ],
    studySets: [studySet(rid('set-a'), 'Cells A')],
    studyDays: { '2026-11-29': 2, '2026-11-30': 1 },
  };
}

/** Writes `data` through the real storage APIs (local-only while the device isn't seeded). */
export async function writePhone(app: App, data: PhoneData): Promise<void> {
  await app.finance.setFinanceState(data.finance);
  await app.gymOs.saveExercisePerformances(data.perf);
  await app.gymOs.saveWorkoutAdjustments(data.adjustments);
  for (const log of data.logs) {
    await app.gymOs.appendSessionLog(log);
    if (log.outcome === 'completed') await app.gymProgress.incrementCompletedWorkoutsCount();
  }
  await app.streak.setStreak(data.streak);
  for (const d of data.deadlines) await app.deadlines.addDeadline(d);
  await app.studyContent.saveCustomStudySets(data.studySets);
  for (const [day, n] of Object.entries(data.studyDays)) {
    for (let i = 0; i < n; i += 1) await app.studyProgress.recordStudySession(day, 'pomodoro');
  }
}

export type ServerData = {
  expenseId: string;
  incomeId: string;
  bankExpenseId: string;
  categoryId: string;
  subscriptionClientId: string;
  studySetId: string;
  deadline: { title: string; dateStr: string; note: string };
  log: SessionLogEntry;
};

/** An existing account's data in every module, written with the service role. */
export async function seedServerAccount(userId: string): Promise<ServerData> {
  const d: ServerData = {
    expenseId: rid('exp-b'),
    incomeId: rid('inc-b'),
    bankExpenseId: rid('bank-b'),
    categoryId: rid('cat-b'),
    subscriptionClientId: rid('sub-b'),
    studySetId: rid('set-b'),
    deadline: { title: 'Jest exam', dateStr: '2026-12-20', note: 'chapter 1' },
    log: { date: '2026-11-20', workoutId: 'pull-b', outcome: 'completed', durationSec: 2400, volume: 6100 },
  };
  await insertRows('categories', {
    id: d.categoryId,
    user_id: userId,
    name: 'Jest Pets',
    slug: 'jest_pets',
    kind: 'expense',
    is_custom: true,
  });
  await insertRows('transactions', [
    {
      id: d.expenseId,
      user_id: userId,
      direction: 'expense',
      amount: 80,
      category_id: d.categoryId,
      description: 'Vet',
      source: 'manual',
      occurred_at: '2026-11-25T12:00:00.000Z',
      created_at: '2026-11-25T12:00:00.000Z',
    },
    {
      id: d.incomeId,
      user_id: userId,
      direction: 'income',
      amount: 2000,
      description: 'Salary',
      source: 'manual',
      occurred_at: '2026-11-25T12:00:00.000Z',
    },
    {
      id: d.bankExpenseId,
      user_id: userId,
      direction: 'expense',
      amount: 45.67,
      category_id: 'food',
      description: 'Groceries (bank)',
      merchant: 'Jest Mart',
      source: 'bank',
      external_id: rid('plaid'),
      occurred_at: '2026-11-26T12:00:00.000Z',
    },
  ]);
  await insertRows('subscriptions', {
    user_id: userId,
    client_id: d.subscriptionClientId,
    scope: 'finance',
    name: 'Gym membership',
    monthly_amount: 30,
    next_charge_at: '2026-12-05T12:00:00.000Z',
    status: 'active',
  });
  await insertRows('bank_accounts', {
    user_id: userId,
    provider: 'plaid',
    institution_name: 'Jest Bank',
    mask: '1234',
    external_account_id: rid('acct'),
  });
  await insertRows('user_mode_state', [
    { user_id: userId, mode_id: 'finance', data: { budget: { monthlyTotal: 1234, categoryCaps: { rent: 800 } } } },
    { user_id: userId, mode_id: 'gym', data: { adjustments: { 'pull-b': { repsOffset: -1, setsOffset: 1 } } } },
  ]);
  await insertRows('streaks', [
    { user_id: userId, mode_id: 'discipline', current_streak: 5, longest_streak: 10, last_completed_date: '2026-11-20' },
    { user_id: userId, mode_id: 'finance', current_streak: 1, longest_streak: 9, last_completed_date: '2026-11-25' },
  ]);
  await insertRows('pr_records', {
    user_id: userId,
    exercise_key: 'bench',
    last_weight: 65,
    last_reps: 5,
    best_weight: 90,
    best_reps: 6,
    last_updated: '2026-11-20T10:00:00.000Z',
  });
  await insertRows('workout_sessions', {
    user_id: userId,
    workout_id: d.log.workoutId,
    workout_name: d.log.workoutId,
    started_at: `${d.log.date}T12:00:00.000Z`,
    ended_at: `${d.log.date}T12:00:00.000Z`,
    outcome: d.log.outcome,
    duration_sec: d.log.durationSec,
    volume: d.log.volume,
  });
  await insertRows('deadlines', {
    user_id: userId,
    title: d.deadline.title,
    due_at: `${d.deadline.dateStr}T12:00:00.000Z`,
    note: d.deadline.note,
  });
  await insertRows('study_content', {
    id: d.studySetId,
    user_id: userId,
    mode: 'flashcards',
    title: 'Cells B',
    subject: 'biology',
    topic: 'cells',
    payload: { flashcards: [{ front: 'Q B', back: 'A' }] },
  });
  await insertRows('study_sessions', [
    { user_id: userId, started_at: '2026-11-29T12:00:00.000Z', ended_at: '2026-11-29T12:00:00.000Z', duration_minutes: 25 },
    { user_id: userId, started_at: '2026-11-29T12:00:00.000Z', ended_at: '2026-11-29T12:00:00.000Z', duration_minutes: 25 },
  ]);
  return d;
}
