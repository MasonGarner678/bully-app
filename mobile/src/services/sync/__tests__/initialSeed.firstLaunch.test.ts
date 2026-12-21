/**
 * Scenarios 1 and 2: anonymous first launch seeds the server once; before seeding the
 * storage modules stay local; after seeding, failed remote writes set the dirty flag and a
 * remote-first read neither loses nor overwrites the unsynced local data.
 * Runs against the LOCAL Supabase stack (see jest.config.js).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { phoneData, writePhone, type PhoneData } from '@test/fixtures';
import {
  createPermanentUser,
  deleteTestUsers,
  failRest,
  launchApp,
  rowsOf,
  setFetchHook,
  shutdownApps,
  signInAs,
  sortedIds,
  studySessionCounts,
  trackUser,
  wipeDevice,
} from '@test/localStack';

const TABLES = [
  'transactions',
  'categories',
  'subscriptions',
  'pr_records',
  'workout_sessions',
  'user_mode_state',
  'streaks',
  'deadlines',
  'study_content',
  'study_sessions',
] as const;

async function serverCounts(userId: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of TABLES) out[t] = (await rowsOf(t, userId)).length;
  return out;
}

async function expectServerMatchesPhone(userId: string, data: PhoneData): Promise<void> {
  const tx = await rowsOf('transactions', userId);
  expect(sortedIds(tx)).toEqual(
    [...data.finance.expenses.map((e) => e.id), ...data.finance.income.map((i) => i.id)].sort()
  );
  expect(tx.every((r) => r.source === 'manual')).toBe(true);
  expect(sortedIds(await rowsOf('categories', userId))).toEqual(data.finance.customCategories.map((c) => c.id));
  const subs = await rowsOf('subscriptions', userId);
  expect(subs.map((s) => s.client_id)).toEqual(data.finance.subscriptions.map((s) => s.id));

  const modes = await rowsOf('user_mode_state', userId);
  const finance = modes.find((m) => m.mode_id === 'finance')?.data as { budget: unknown };
  expect(finance.budget).toEqual(data.finance.budget);
  const gym = modes.find((m) => m.mode_id === 'gym')?.data as { adjustments: unknown };
  expect(gym.adjustments).toEqual(data.adjustments);

  const streaks = await rowsOf('streaks', userId);
  const discipline = streaks.find((s) => s.mode_id === 'discipline');
  expect(discipline).toMatchObject({
    current_streak: data.streak.current,
    longest_streak: data.streak.longest,
    last_completed_date: data.streak.lastCompletedDate,
  });
  expect(streaks.find((s) => s.mode_id === 'finance')).toMatchObject({
    current_streak: data.finance.streak.current,
    longest_streak: data.finance.streak.longest,
  });

  const pr = await rowsOf('pr_records', userId);
  expect(pr.map((r) => r.exercise_key)).toEqual(Object.keys(data.perf));
  expect(Number(pr[0].best_weight)).toEqual(data.perf.bench.bestWeight);

  const sessions = await rowsOf('workout_sessions', userId);
  expect(sessions.map((s) => `${String(s.started_at).slice(0, 10)}|${s.workout_id}|${s.outcome}`).sort()).toEqual(
    data.logs.map((l) => `${l.date}|${l.workoutId}|${l.outcome}`).sort()
  );

  const deadlines = await rowsOf('deadlines', userId);
  expect(deadlines.map((d) => `${d.title}|${String(d.due_at).slice(0, 10)}|${d.note ?? ''}`).sort()).toEqual(
    data.deadlines.map((d) => `${d.title}|${d.dateStr}|${d.note ?? ''}`).sort()
  );
  expect(sortedIds(await rowsOf('study_content', userId))).toEqual(data.studySets.map((s) => s.id));
  expect(await studySessionCounts(userId)).toEqual(data.studyDays);
}

beforeEach(async () => {
  setFetchHook(null);
  await wipeDevice();
});

afterEach(async () => {
  setFetchHook(null);
  await shutdownApps();
});

afterAll(async () => {
  await deleteTestUsers();
});

describe('1. anonymous first launch', () => {
  test('seeds every module once; a second seed and a retried seed add no duplicates', async () => {
    const data = phoneData();

    // Data created before any session exists (e.g. first launch offline).
    const app = await launchApp();
    await writePhone(app, data);

    const userId = await app.session.ensureSession();
    trackUser(userId);
    expect(userId).toBeTruthy();
    expect(await app.session.isAnonymousUser()).toBe(true);
    expect(await app.remoteReady.isRemoteReady()).toBe(false);
    // Nothing uploaded before the seed.
    expect(Object.values(await serverCounts(userId!)).every((n) => n === 0)).toBe(true);

    expect(await app.seed.runInitialSeed()).toBe(true);
    expect(await app.remoteReady.isRemoteReady()).toBe(true);
    expect(await AsyncStorage.getItem(`@bully/remoteSeededV1:${userId}`)).toBe('true');
    await expectServerMatchesPhone(userId!, data);
    const counts = await serverCounts(userId!);

    // Same launch: no-op.
    expect(await app.seed.runInitialSeed()).toBe(true);
    expect(await serverCounts(userId!)).toEqual(counts);

    // Next launch: still a no-op.
    const relaunched = await launchApp();
    expect(await relaunched.seed.runInitialSeed()).toBe(true);
    expect(await serverCounts(userId!)).toEqual(counts);

    // A retry after a "partial failure" (seeded flag lost) must not duplicate inserted rows.
    await AsyncStorage.removeItem(`@bully/remoteSeededV1:${userId}`);
    const retried = await launchApp();
    expect(await retried.seed.runInitialSeed()).toBe(true);
    expect(await serverCounts(userId!)).toEqual(counts);
    await expectServerMatchesPhone(userId!, data);

    // Remote-first reads after seeding return the same data.
    const finance = await retried.finance.getFinanceState();
    expect(finance.expenses.map((e) => e.id)).toEqual(data.finance.expenses.map((e) => e.id));
    expect(await retried.gymProgress.getCompletedWorkoutsCount()).toBe(1);
    expect(await retried.studyProgress.getStudySessions()).toMatchObject({
      '2026-11-29': { sessions: 2 },
      '2026-11-30': { sessions: 1 },
    });
  });
});

describe('2. local-first gate and dirty flag', () => {
  test('writes stay local until seeded; failed remote writes are kept locally and flushed later', async () => {
    const user = await createPermanentUser();
    const app = await launchApp();
    await signInAs(app, user.email);

    // Signed in but not seeded: every write is local only.
    const data = phoneData();
    await writePhone(app, data);
    expect(await app.remoteReady.isRemoteReady()).toBe(false);
    expect(Object.values(await serverCounts(user.id)).every((n) => n === 0)).toBe(true);
    // ...and reads are local (no remote-first read wiping the phone's data).
    expect((await app.finance.getFinanceState()).expenses).toHaveLength(1);
    expect(await app.deadlines.getDeadlines()).toHaveLength(2);

    expect(await app.seed.runInitialSeed()).toBe(true);
    await expectServerMatchesPhone(user.id, data);

    // Offline after seeding: writes fail remotely and mark the module dirty.
    failRest();
    const state = await app.finance.getFinanceState(); // remote fails -> local fallback
    const offlineExpense = {
      id: `${data.finance.expenses[0].id}-offline`,
      amount: 7,
      categoryId: 'food',
      date: '2026-12-02',
      createdAt: '2026-12-02T08:00:00.000Z',
      sourceType: 'manual' as const,
    };
    await app.finance.setFinanceState({ ...state, expenses: [...state.expenses, offlineExpense] });
    expect(await app.remoteReady.isDirty('financeStorage')).toBe(true);

    const offlineDeadline = await app.deadlines.addDeadline({ title: 'Offline deadline', dateStr: '2026-12-14' });
    expect(offlineDeadline.id).toMatch(/^dl-/); // local id: the insert didn't reach the server
    expect(await app.remoteReady.isDirty('deadlineStorage')).toBe(true);

    await app.studyProgress.recordStudySession('2026-12-02', 'pomodoro');
    expect(await app.remoteReady.isDirty('studyProgressStorage')).toBe(true);

    // Still offline: reads return the unsynced local data.
    expect((await app.finance.getFinanceState()).expenses.map((e) => e.id)).toContain(offlineExpense.id);

    // Back online but the server copy is stale: the read must flush local first, not overwrite it.
    setFetchHook(null);
    const relaunched = await launchApp(); // also drops in-memory caches
    const finance = await relaunched.finance.getFinanceState();
    expect(finance.expenses.map((e) => e.id)).toContain(offlineExpense.id);
    expect(await relaunched.remoteReady.isDirty('financeStorage')).toBe(false);
    expect(sortedIds(await rowsOf('transactions', user.id))).toContain(offlineExpense.id);

    const deadlines = await relaunched.deadlines.getDeadlines();
    expect(deadlines.map((d) => d.title).sort()).toEqual(['Jest essay', 'Jest lab', 'Offline deadline']);
    expect(deadlines.every((d) => !d.id.startsWith('dl-'))).toBe(true); // server ids now
    expect(await relaunched.remoteReady.isDirty('deadlineStorage')).toBe(false);
    expect((await rowsOf('deadlines', user.id)).length).toBe(3);

    const study = await relaunched.studyProgress.getStudySessions();
    expect(study['2026-12-02']?.sessions).toBe(1);
    expect((await studySessionCounts(user.id))['2026-12-02']).toBe(1);
  });

  test('a session lost mid-way (signed out) keeps writes local', async () => {
    const user = await createPermanentUser();
    const app = await launchApp();
    await signInAs(app, user.email);
    await writePhone(app, phoneData());
    expect(await app.seed.runInitialSeed()).toBe(true);
    const before = (await rowsOf('deadlines', user.id)).length;

    await app.supabase().auth.signOut({ scope: 'local' });
    expect(await app.remoteReady.isRemoteReady()).toBe(false);
    await app.deadlines.addDeadline({ title: 'After sign-out', dateStr: '2026-12-30' });
    expect((await app.deadlines.getDeadlines()).map((d) => d.title)).toContain('After sign-out');
    expect((await rowsOf('deadlines', user.id)).length).toBe(before);
  });
});
