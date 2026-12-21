/**
 * Scenario 3: an anonymous phone signs in to an EXISTING account (founder rule: keep the
 * account's server data, add only the local items it lacks; ADR 0003 §2 option A).
 * Runs against the LOCAL Supabase stack (see jest.config.js).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { phoneData, seedServerAccount, studySet, writePhone, type PhoneData, type ServerData } from '@test/fixtures';
import {
  createPermanentUser,
  deleteTestUsers,
  launchApp,
  rid,
  rowsOf,
  setFetchHook,
  shutdownApps,
  signInAs,
  sortedIds,
  studySessionCounts,
  trackUser,
  wipeDevice,
  type App,
} from '@test/localStack';

/** The phone's local data, overlapping B's server data in every module. */
function overlappingPhone(b: ServerData): PhoneData {
  const data = phoneData();
  data.finance.expenses.push(
    // Same item as B's server row (stale local copy): B's version must win.
    {
      id: b.expenseId,
      amount: 1,
      categoryId: 'food',
      description: 'stale local copy',
      date: '2026-11-25',
      createdAt: '2026-11-25T12:00:00.000Z',
      sourceType: 'manual',
    },
    // A bank row on the phone (from A's linked bank): must not reach B's account.
    {
      id: rid('bank-a'),
      amount: 99,
      categoryId: 'food',
      description: 'A bank row',
      date: '2026-11-27',
      createdAt: '2026-11-27T12:00:00.000Z',
      sourceType: 'bank',
      merchant: 'A Mart',
    }
  );
  data.perf.squat = { lastWeight: 100, lastReps: 5, bestWeight: 110, bestReps: 5, lastUpdated: '2026-12-01T10:00:00.000Z' };
  data.logs.push({ ...b.log }); // identical to B's server log
  data.deadlines.push({ ...b.deadline }); // same title/date/note as B's, different local id
  data.studySets.push({ ...studySet(b.studySetId, 'stale local title'), sessionCount: 3 });
  data.studyDays['2026-11-29'] = 3; // B has 2 on that day
  return data;
}

async function switchAndMerge(app: App, email: string): Promise<{ userId: string; merged: boolean }> {
  await app.seed.beginAccountSwitch();
  try {
    const userId = await signInAs(app, email);
    const merged = await app.seed.runInitialSeed({ mergeWithRemote: true });
    return { userId, merged };
  } finally {
    await app.seed.endAccountSwitch();
  }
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

type TxRow = { direction?: unknown; amount?: unknown };
const txKey = (r: TxRow) => `${String(r.direction)}|${Number(r.amount)}`;
const asRow = (e: { amount: number }, direction: 'expense' | 'income'): TxRow => ({ direction, amount: e.amount });

describe('3. merge into an existing account', () => {
  test('keeps B’s server data, adds A’s new local items once, never uploads bank rows', async () => {
    const b = await createPermanentUser();
    const server = await seedServerAccount(b.id);
    const bankBefore = await rowsOf('bank_accounts', b.id);
    const bankTxBefore = (await rowsOf('transactions', b.id)).find((r) => r.id === server.bankExpenseId);

    // Phone: anonymous user A with local data (not seeded yet).
    const app = await launchApp();
    const a = await app.session.ensureSession();
    trackUser(a);
    expect(a).toBeTruthy();
    const local = overlappingPhone(server);
    await writePhone(app, local);

    const { userId, merged } = await switchAndMerge(app, b.email);
    expect(userId).toBe(b.id);
    expect(merged).toBe(true);
    expect(await AsyncStorage.getItem(`@bully/remoteSeededV1:${b.id}`)).toBe('true');
    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${b.id}`)).toBeNull();
    expect(await AsyncStorage.getItem('@bully/accountSwitchFromV1')).toBeNull();

    // Finance: B's rows kept (B's version of the shared id), A's new rows added, no bank upload.
    const tx = await rowsOf('transactions', b.id);
    const newExpense = local.finance.expenses[0];
    const newIncome = local.finance.income[0];
    // A's phone-only items get fresh ids on merge (ids are global keys), so match by content.
    expect(tx).toHaveLength(5);
    expect(sortedIds(tx)).toEqual(expect.arrayContaining([server.expenseId, server.incomeId, server.bankExpenseId]));
    expect(tx.map(txKey)).toEqual(expect.arrayContaining([txKey(asRow(newExpense, 'expense')), txKey(asRow(newIncome, 'income'))]));
    expect(Number(tx.find((r) => r.id === server.expenseId)?.amount)).toBe(80);
    expect(tx.find((r) => r.id === server.bankExpenseId)).toEqual(bankTxBefore);
    expect(tx.filter((r) => r.source === 'bank').map((r) => r.id)).toEqual([server.bankExpenseId]);
    expect(await rowsOf('bank_accounts', b.id)).toEqual(bankBefore);
    const cats = await rowsOf('categories', b.id);
    expect(cats).toHaveLength(2);
    expect(cats.map((c) => c.id)).toContain(server.categoryId);
    expect(cats.map((c) => c.name)).toContain(local.finance.customCategories[0].name);
    expect((await rowsOf('subscriptions', b.id)).map((s) => s.client_id).sort()).toEqual(
      [server.subscriptionClientId, local.finance.subscriptions[0].id].sort()
    );
    const modes = await rowsOf('user_mode_state', b.id);
    expect(modes.find((m) => m.mode_id === 'finance')?.data).toMatchObject({
      budget: { monthlyTotal: 1234, categoryCaps: { rent: 800, food: 150 } },
    });
    const streaks = await rowsOf('streaks', b.id);
    expect(streaks.find((s) => s.mode_id === 'finance')).toMatchObject({ current_streak: 2, longest_streak: 9 });
    expect(streaks.find((s) => s.mode_id === 'discipline')).toMatchObject({
      current_streak: 3,
      longest_streak: 10,
      last_completed_date: '2026-12-01',
    });

    // Gym: logs matched by signature (B's log not duplicated), PRs merged, adjustments unioned.
    const sessions = await rowsOf('workout_sessions', b.id);
    expect(sessions.map((s) => `${String(s.started_at).slice(0, 10)}|${s.workout_id}`).sort()).toEqual(
      ['2026-11-20|pull-b', '2026-11-28|push-a', '2026-11-30|legs-a'].sort()
    );
    const pr = await rowsOf('pr_records', b.id);
    expect(pr.map((r) => r.exercise_key).sort()).toEqual(['bench', 'squat']);
    const bench = pr.find((r) => r.exercise_key === 'bench')!;
    expect(Number(bench.best_weight)).toBe(90);
    expect(Number(bench.best_reps)).toBe(10);
    expect(Number(bench.last_weight)).toBe(60); // local record is newer
    expect(modes.find((m) => m.mode_id === 'gym')?.data).toMatchObject({
      adjustments: { 'pull-b': { repsOffset: -1, setsOffset: 1 }, 'push-a': { repsOffset: 1, setsOffset: 0 } },
    });

    // Student: deadline matched by title/date/note, study sets unioned (B's wins), per-day max.
    const deadlines = await rowsOf('deadlines', b.id);
    expect(deadlines.map((d) => d.title).sort()).toEqual(['Jest essay', 'Jest exam', 'Jest lab']);
    const sets = await rowsOf('study_content', b.id);
    expect(sets).toHaveLength(2);
    expect(sets.map((s) => s.id)).toContain(server.studySetId);
    expect(sets.map((s) => s.title)).toContain(local.studySets[0].title);
    expect(sets.find((s) => s.id === server.studySetId)?.title).toBe('Cells B');
    expect(await studySessionCounts(b.id)).toEqual({ '2026-11-29': 3, '2026-11-30': 1 });

    // A's anonymous account is not touched by the merge (nothing was ever pushed for it).
    expect(await rowsOf('transactions', a!)).toEqual([]);

    // The phone now shows B's data plus A's new items; A's bank row is gone, B's is there.
    const finance = await app.finance.getFinanceState();
    const ids = finance.expenses.map((e) => e.id);
    expect(ids).toContain(server.bankExpenseId);
    expect(ids).not.toContain(local.finance.expenses[2].id);
    expect(finance.expenses.map((e) => `${e.amount}|${e.description ?? ''}`)).toContain(
      `${newExpense.amount}|${newExpense.description ?? ''}`
    );
    const study = await app.studyContent.loadCustomStudySets();
    expect(study.map((s) => s.title).sort()).toEqual(['Cells A', 'Cells B']);

    // A second, real merge pass (seed gate cleared, so seed() does not return early) changes
    // nothing: no duplicates on retry.
    const counts = {
      tx: tx.length,
      sessions: sessions.length,
      deadlines: deadlines.length,
      study: await studySessionCounts(b.id),
    };
    await AsyncStorage.removeItem(`@bully/remoteSeededV1:${b.id}`);
    const again = await launchApp();
    expect(await again.remoteReady.isRemoteReady()).toBe(false);
    expect(await again.seed.runInitialSeed({ mergeWithRemote: true })).toBe(true);
    expect((await rowsOf('transactions', b.id)).length).toBe(counts.tx);
    expect((await rowsOf('workout_sessions', b.id)).length).toBe(counts.sessions);
    expect((await rowsOf('deadlines', b.id)).length).toBe(counts.deadlines);
    expect(await studySessionCounts(b.id)).toEqual(counts.study);
  });

  /*
   * Realistic flow: A used the app online first, so A's rows already exist on the server under
   * A's user id. transactions.id, categories.id and study_content.id are GLOBAL text primary
   * keys, so the merge gives phone-only items fresh ids before pushing into B (regression tests
   * for the bug where those items were silently skipped / the study push failed with 23505).
   */
  async function seededAnonymousPhone(app: App, local: PhoneData): Promise<string> {
    const a = await app.session.ensureSession();
    trackUser(a);
    await writePhone(app, local);
    expect(await app.seed.runInitialSeed()).toBe(true);
    expect((await rowsOf('transactions', a!)).length).toBe(2);
    return a!;
  }

  test('seeded anonymous user: finance items (expense, income, custom category) reach B', async () => {
    const b = await createPermanentUser();
    await seedServerAccount(b.id);
    const app = await launchApp();
    const local = phoneData();
    local.studySets = []; // isolate finance from the study_content failure below
    // The expense uses A's custom category, so the merge must remap its category id.
    local.finance.expenses[0] = { ...local.finance.expenses[0], categoryId: local.finance.customCategories[0].id };
    const a = await seededAnonymousPhone(app, local);

    const { merged } = await switchAndMerge(app, b.email);
    expect(merged).toBe(true);

    // Founder rule: A's local items are added to B's account...
    const tx = await rowsOf('transactions', b.id);
    expect(tx.map(txKey)).toEqual(
      expect.arrayContaining([
        txKey(asRow(local.finance.expenses[0], 'expense')),
        txKey(asRow(local.finance.income[0], 'income')),
      ])
    );
    const cats = await rowsOf('categories', b.id);
    const newCat = cats.find((c) => c.name === local.finance.customCategories[0].name);
    expect(newCat).toBeTruthy();
    // The expense that used A's custom category now points at the new category id.
    expect(newCat!.id).not.toBe(local.finance.customCategories[0].id);
    expect(tx.find((r) => txKey(r) === txKey(asRow(local.finance.expenses[0], 'expense')))?.category_id).toBe(newCat!.id);
    // A's own server rows are untouched (no cross-account write).
    expect((await rowsOf('transactions', a)).length).toBe(2);
    // ...and survive the next remote-first read on the phone.
    const relaunched = await launchApp();
    const finance = await relaunched.finance.getFinanceState();
    expect(finance.expenses.map((e) => e.amount)).toContain(local.finance.expenses[0].amount);
  });

  test('seeded anonymous user: merge with a custom study set completes', async () => {
    const b = await createPermanentUser();
    await seedServerAccount(b.id);
    const app = await launchApp();
    const local = phoneData();
    await seededAnonymousPhone(app, local);

    const { merged } = await switchAndMerge(app, b.email);
    expect(merged).toBe(true);
    const sets = await rowsOf('study_content', b.id);
    expect(sets.map((s) => s.title)).toContain(local.studySets[0].title);
    // Retrying adds nothing.
    expect(await app.seed.runInitialSeed({ mergeWithRemote: true })).toBe(true);
    expect(await rowsOf('study_content', b.id)).toHaveLength(sets.length);
  });
});
