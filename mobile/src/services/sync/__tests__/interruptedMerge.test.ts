/**
 * Scenario 4: a merge that fails midway (or never runs because the app died during the sign-in
 * flow) must still be a merge when it is retried by a later PLAIN runInitialSeed().
 * Runs against the LOCAL Supabase stack (see jest.config.js).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FinanceState } from '@/features/finance/types/finance';
import {
  createPermanentUser,
  deleteTestUsers,
  failRest,
  insertRows,
  launchApp,
  rid,
  rowsOf,
  setFetchHook,
  shutdownApps,
  signInAs,
  sortedIds,
  wipeDevice,
  type App,
} from '@test/localStack';

const SWITCH_KEY = '@bully/accountSwitchFromV1';

/** Existing account B with one manual expense (and a budget) on the server. */
async function accountWithExpense(): Promise<{ id: string; email: string; expenseId: string }> {
  const b = await createPermanentUser();
  const expenseId = rid('exp-b');
  await insertRows('transactions', {
    id: expenseId,
    user_id: b.id,
    direction: 'expense',
    amount: 80,
    category_id: 'food',
    source: 'manual',
    occurred_at: '2026-11-25T12:00:00.000Z',
  });
  await insertRows('user_mode_state', {
    user_id: b.id,
    mode_id: 'finance',
    data: { budget: { monthlyTotal: 1234, categoryCaps: {} } },
  });
  return { ...b, expenseId };
}

/** Phone signed in as permanent user A (not seeded) with a local expense and deadline. */
async function phoneWithLocalData(): Promise<{ app: App; expenseId: string }> {
  const a = await createPermanentUser();
  const app = await launchApp();
  await signInAs(app, a.email);
  const expenseId = rid('exp-a');
  const state: FinanceState = await app.finance.getFinanceState();
  await app.finance.setFinanceState({
    ...state,
    expenses: [
      { id: expenseId, amount: 5, categoryId: 'food', date: '2026-12-01', createdAt: '2026-12-01T10:00:00.000Z' },
    ],
  });
  await app.deadlines.addDeadline({ title: 'Local deadline', dateStr: '2026-12-11' });
  return { app, expenseId };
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

describe('4. interrupted merge', () => {
  test('a merge that fails midway pushes nothing, stays pending, and a later plain seed still merges', async () => {
    const b = await accountWithExpense();
    const { app, expenseId } = await phoneWithLocalData();

    // Deadlines' remote fetch fails: finance's merge (earlier in the order) has already run.
    await app.seed.beginAccountSwitch();
    await signInAs(app, b.email);
    failRest(/\/rest\/v1\/deadlines/);
    expect(await app.seed.runInitialSeed({ mergeWithRemote: true })).toBe(false);
    await app.seed.endAccountSwitch();
    setFetchHook(null);

    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${b.id}`)).toBe('true');
    expect(await AsyncStorage.getItem(`@bully/remoteSeededV1:${b.id}`)).toBeNull();
    expect(sortedIds(await rowsOf('transactions', b.id))).toEqual([b.expenseId]); // nothing pushed
    expect(await rowsOf('deadlines', b.id)).toEqual([]);

    // Meanwhile B gets another expense from another device.
    const otherDevice = rid('exp-b2');
    await insertRows('transactions', {
      id: otherDevice,
      user_id: b.id,
      direction: 'expense',
      amount: 20,
      category_id: 'food',
      source: 'manual',
      occurred_at: '2026-12-02T12:00:00.000Z',
    });

    // Next launch: AuthBootstrap runs a PLAIN seed. It must merge (not replace B's finance rows).
    const relaunched = await launchApp();
    expect(await relaunched.session.getSessionUserId()).toBe(b.id);
    expect(await relaunched.seed.runInitialSeed()).toBe(true);
// Phone-only items get fresh ids on merge (global keys), so check B's ids + the count.
    const txAfter = sortedIds(await rowsOf('transactions', b.id));
    expect(txAfter).toHaveLength(3);
    expect(txAfter).toEqual(expect.arrayContaining([b.expenseId, otherDevice]));
    void expenseId;
    expect((await rowsOf('deadlines', b.id)).map((d) => d.title)).toEqual(['Local deadline']);
    const modes = await rowsOf('user_mode_state', b.id);
    expect(modes.find((m) => m.mode_id === 'finance')?.data).toMatchObject({ budget: { monthlyTotal: 1234 } });
    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${b.id}`)).toBeNull();
    expect(await AsyncStorage.getItem(`@bully/remoteSeededV1:${b.id}`)).toBe('true');
  });

  test('offline during the merge: nothing pushed, merge pending', async () => {
    const b = await accountWithExpense();
    const { app } = await phoneWithLocalData();

    await app.seed.beginAccountSwitch();
    await signInAs(app, b.email);
    failRest(); // all PostgREST calls fail; auth (session) still works
    expect(await app.seed.runInitialSeed({ mergeWithRemote: true })).toBe(false);
    await app.seed.endAccountSwitch();
    setFetchHook(null);

    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${b.id}`)).toBe('true');
    expect(sortedIds(await rowsOf('transactions', b.id))).toEqual([b.expenseId]);
  });

  test('app killed after the session switched but before the merge: plain seed merges via the switch marker', async () => {
    const b = await accountWithExpense();
    const { app, expenseId } = await phoneWithLocalData();
    const before = await app.session.getSessionUserId();

    await app.seed.beginAccountSwitch();
    expect(await AsyncStorage.getItem(SWITCH_KEY)).toBe(before);
    await signInAs(app, b.email);
    // While the switch is in progress, a plain seed (AuthBootstrap on foreground) is skipped.
    expect(await app.seed.runInitialSeed()).toBe(false);
    expect(sortedIds(await rowsOf('transactions', b.id))).toEqual([b.expenseId]);
    // ...the app dies here: no runInitialSeed({ mergeWithRemote: true }), no endAccountSwitch().

    const relaunched = await launchApp();
    expect(await relaunched.session.getSessionUserId()).toBe(b.id);
    expect(await relaunched.seed.runInitialSeed()).toBe(true);
// Phone-only items get fresh ids on merge (global keys), so check B's ids + the count.
    expect(sortedIds(await rowsOf('transactions', b.id))).toHaveLength(2);
    expect(sortedIds(await rowsOf('transactions', b.id))).toContain(b.expenseId);
    void expenseId;
    expect(await AsyncStorage.getItem(SWITCH_KEY)).toBeNull();
  });

  test('sign-in flow ends (switched) without merging: endAccountSwitch keeps the marker, plain seed merges', async () => {
    const b = await accountWithExpense();
    const { app, expenseId } = await phoneWithLocalData();

    await app.seed.beginAccountSwitch();
    await signInAs(app, b.email);
    await app.seed.endAccountSwitch();
    expect(await AsyncStorage.getItem(SWITCH_KEY)).not.toBeNull();

    expect(await app.seed.runInitialSeed()).toBe(true);
// Phone-only items get fresh ids on merge (global keys), so check B's ids + the count.
    expect(sortedIds(await rowsOf('transactions', b.id))).toHaveLength(2);
    expect(sortedIds(await rowsOf('transactions', b.id))).toContain(b.expenseId);
    void expenseId;
    expect(await AsyncStorage.getItem(SWITCH_KEY)).toBeNull();
  });

  test('cancelled sign-in (no switch): endAccountSwitch drops the marker and plain seeds work again', async () => {
    const { app } = await phoneWithLocalData();
    const userId = await app.session.getSessionUserId();
    await app.seed.beginAccountSwitch();
    await app.seed.endAccountSwitch();
    expect(await AsyncStorage.getItem(SWITCH_KEY)).toBeNull();
    expect(await app.seed.runInitialSeed()).toBe(true);
    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${userId}`)).toBeNull();
    expect((await rowsOf('deadlines', userId!)).length).toBe(1);
  });
});
