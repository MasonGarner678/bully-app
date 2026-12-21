/**
 * Scenario 7: core Gym, Finance and Student storage behaviour, local-only (no Supabase
 * configured) and with sync (seeded permanent user on the LOCAL stack).
 */

import type { FinanceState } from '@/features/finance/types/finance';
import { newShoppingListItem } from '@/features/finance/types/shoppingList';
import {
  createPermanentUser,
  deleteTestUsers,
  launchApp,
  rowsOf,
  setFetchHook,
  setSupabaseDisabled,
  shutdownApps,
  signInAs,
  studySessionCounts,
  wipeDevice,
  type App,
} from '@test/localStack';

function withExpense(state: FinanceState, id: string, amount: number): FinanceState {
  return {
    ...state,
    expenses: [
      ...state.expenses.filter((e) => e.id !== id),
      { id, amount, categoryId: 'food', description: 'Snack', date: '2026-12-03', createdAt: '2026-12-03T10:00:00.000Z', tag: 'want' },
    ],
  };
}

/** Exercises every behaviour; `server` (when given) is checked after each write. */
async function exerciseStorage(app: App, server?: { userId: string }) {
  const expenseId = `exp-reg-${Date.now()}`;
  const serverTx = async () => (server ? await rowsOf('transactions', server.userId) : null);

  // Finance: add / edit / delete expense, budget.
  let state = await app.finance.getFinanceState();
  expect(state.expenses).toEqual([]);
  await app.finance.setFinanceState(withExpense(state, expenseId, 4.5));
  state = await app.finance.getFinanceState();
  expect(state.expenses.map((e) => [e.id, e.amount])).toEqual([[expenseId, 4.5]]);
  if (server) expect((await serverTx())!.map((r) => [r.id, Number(r.amount)])).toEqual([[expenseId, 4.5]]);

  await app.finance.setFinanceState(withExpense(state, expenseId, 6));
  state = await app.finance.getFinanceState();
  expect(state.expenses[0].amount).toBe(6);
  if (server) expect(Number((await serverTx())![0].amount)).toBe(6);

  await app.finance.setFinanceState({ ...state, budget: { monthlyTotal: 2500, categoryCaps: { food: 300 } } });
  state = await app.finance.getFinanceState();
  expect(state.budget).toEqual({ monthlyTotal: 2500, categoryCaps: { food: 300 } });

  await app.finance.setFinanceState({ ...state, expenses: [] });
  state = await app.finance.getFinanceState();
  expect(state.expenses).toEqual([]);
  expect(state.budget.monthlyTotal).toBe(2500);
  if (server) expect(await serverTx()).toEqual([]);

  // Shopping list: local only, unaffected by sync.
  const item = newShoppingListItem({ name: 'Milk', estimatedPrice: 2.5, category: 'groceries', needKind: 'need', priority: 'high' });
  await app.shopping.saveShoppingList([item]);
  const list = await app.shopping.loadShoppingList();
  expect(list.map((i) => i.name)).toEqual(['Milk']);
  await app.shopping.saveShoppingList(list.map((i) => (i.id === item.id ? app.shopping.patchShoppingItem(i, { purchased: true }) : i)));
  expect((await app.shopping.loadShoppingList())[0].purchased).toBe(true);
  if (server) expect(await rowsOf('shopping_items', server.userId)).toEqual([]);

  // Gym: append session log, performance save, completed-workout counter.
  await app.gymOs.appendSessionLog({ date: '2026-12-03', workoutId: 'push', outcome: 'completed', durationSec: 1500, volume: 3000 });
  await app.gymOs.appendSessionLog({ date: '2026-12-04', workoutId: 'pull', outcome: 'abandoned', durationSec: 300, volume: 200 });
  const logs = await app.gymOs.loadSessionLogs();
  expect(logs.map((l) => l.workoutId).sort()).toEqual(['pull', 'push']);
  if (server) expect((await rowsOf('workout_sessions', server.userId)).length).toBe(2);

  await app.gymOs.saveExercisePerformances({
    bench: { lastWeight: 50, lastReps: 8, bestWeight: 55, bestReps: 8, lastUpdated: '2026-12-03T10:00:00.000Z' },
  });
  expect((await app.gymOs.loadExercisePerformances()).bench.bestWeight).toBe(55);
  if (server) expect(Number((await rowsOf('pr_records', server.userId))[0].best_weight)).toBe(55);

  const active = { workout: { id: 'push' } as never, sessionExerciseCompleted: [true], sessionSetsDone: [3], exerciseWeightsKg: [50], startedAt: '2026-12-03T10:00:00.000Z' };
  await app.gymOs.saveActiveSession(active);
  expect(await app.gymOs.loadActiveSession()).toEqual(active);
  await app.gymOs.saveActiveSession(null);
  expect(await app.gymOs.loadActiveSession()).toBeNull();

  if (!server) {
    expect(await app.gymProgress.incrementCompletedWorkoutsCount()).toBe(1);
    expect(await app.gymProgress.getCompletedWorkoutsCount()).toBe(1);
  } else {
    // Synced: the counter is derived from completed workout_sessions rows.
    expect(await app.gymProgress.getCompletedWorkoutsCount()).toBe(1);
  }

  // Student: deadlines add / update / delete.
  const added = await app.deadlines.addDeadline({ title: 'Reg essay', dateStr: '2026-12-15', note: 'draft' });
  await app.deadlines.addDeadline({ title: 'Reg quiz', dateStr: '2026-12-08' });
  let deadlines = await app.deadlines.getDeadlines();
  expect(deadlines.map((d) => d.title)).toEqual(['Reg quiz', 'Reg essay']); // sorted by date
  await app.deadlines.updateDeadline(added.id, { title: 'Reg essay v2', dateStr: '2026-12-16' });
  deadlines = await app.deadlines.getDeadlines();
  expect(deadlines.find((d) => d.id === added.id)).toMatchObject({ title: 'Reg essay v2', dateStr: '2026-12-16', note: 'draft' });
  if (server) {
    expect((await rowsOf('deadlines', server.userId)).map((d) => d.title).sort()).toEqual(['Reg essay v2', 'Reg quiz']);
  }
  await app.deadlines.deleteDeadline(added.id);
  deadlines = await app.deadlines.getDeadlines();
  expect(deadlines.map((d) => d.title)).toEqual(['Reg quiz']);
  if (server) expect((await rowsOf('deadlines', server.userId)).map((d) => d.title)).toEqual(['Reg quiz']);

  // Student: study session record.
  await app.studyProgress.recordStudySession('2026-12-03', 'pomodoro');
  const study = await app.studyProgress.recordStudySession('2026-12-03', 'feynman');
  expect(study['2026-12-03'].sessions).toBe(2);
  expect((await app.studyProgress.getStudySessions())['2026-12-03'].sessions).toBe(2);
  if (server) expect(await studySessionCounts(server.userId)).toEqual({ '2026-12-03': 2 });

  // Nothing marked dirty along the way.
  for (const m of ['financeStorage', 'gymOsStorage', 'deadlineStorage', 'studyProgressStorage']) {
    expect(await app.remoteReady.isDirty(m)).toBe(false);
  }
}

beforeEach(async () => {
  setFetchHook(null);
  await wipeDevice();
});

afterEach(async () => {
  setSupabaseDisabled(false);
  await shutdownApps();
});

afterAll(async () => {
  await deleteTestUsers();
});

describe('7. storage regression', () => {
  test('local-only build (no Supabase configured)', async () => {
    setSupabaseDisabled(true);
    // Any network call would be a bug in this mode. Counted, not thrown: storage modules catch
    // and log network errors, so a throwing hook alone could never fail this test.
    const calls: string[] = [];
    setFetchHook((url) => {
      calls.push(url);
      throw new Error(`unexpected network call: ${url}`);
    });
    const app = await launchApp();
    expect(app.client.isSupabaseConfigured()).toBe(false);
    expect(await app.session.ensureSession()).toBeNull();
    expect(await app.seed.runInitialSeed()).toBe(false);
    await exerciseStorage(app);
    setFetchHook(null);
    expect(calls).toEqual([]);
  });

  test('with sync (seeded permanent user)', async () => {
    const user = await createPermanentUser();
    const app = await launchApp();
    await signInAs(app, user.email);
    expect(await app.seed.runInitialSeed()).toBe(true);
    expect(await app.remoteReady.isRemoteReady()).toBe(true);
    await exerciseStorage(app, { userId: user.id });
  });
});
