/**
 * Scenario 5: concurrency between plain seeds, merge seeds and the account-switch lock, and the
 * per-seeder session check. Runs against the LOCAL Supabase stack (see jest.config.js).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { phoneData, writePhone } from '@test/fixtures';
import {
  countRequests,
  createPermanentUser,
  deleteTestUsers,
  insertRows,
  launchApp,
  rid,
  rowsOf,
  setFetchHook,
  shutdownApps,
  signInAs,
  sortedIds,
  wipeDevice,
} from '@test/localStack';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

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

describe('5. seed concurrency', () => {
  test('beginAccountSwitch waits for an in-flight plain seed; plain seeds during the switch return false', async () => {
    const p = await createPermanentUser();
    const app = await launchApp();
    await signInAs(app, p.email);
    await writePhone(app, phoneData());

    // Slow network so the plain seed is surely still running when the switch begins.
    setFetchHook(async (url) => {
      if (url.includes('/rest/v1/')) await delay(50);
    });
    const events: string[] = [];
    const plain = app.seed.runInitialSeed().then((ok) => {
      events.push(`seed:${ok}`);
      return ok;
    });
    await app.seed.beginAccountSwitch();
    events.push('switch-begun');
    expect(events).toEqual(['seed:true', 'switch-begun']);
    expect(await plain).toBe(true);

    // During the switch, plain seeds are skipped (even though this user is already seeded).
    expect(await app.seed.runInitialSeed()).toBe(false);
    await app.seed.endAccountSwitch();
    expect(await app.seed.runInitialSeed()).toBe(true);
  });

  test('two concurrent merge calls share one run', async () => {
    const b = await createPermanentUser();
    const app = await launchApp();
    await writePhone(app, phoneData());
    await signInAs(app, b.email);

    const rpc = countRequests(/\/rest\/v1\/rpc\/sync_finance_state/);
    const first = app.seed.runInitialSeed({ mergeWithRemote: true });
    const second = app.seed.runInitialSeed({ mergeWithRemote: true });
    expect(second).toBe(first);
    expect(await first).toBe(true);
    expect(rpc.count()).toBe(1);
    rpc.stop();
    expect((await rowsOf('workout_sessions', b.id)).length).toBe(2); // no double insert
  });

  test('a merge requested while a plain seed runs waits for it and still keeps the account’s data', async () => {
    const b = await createPermanentUser();
    const serverExpense = rid('exp-b');
    await insertRows('transactions', {
      id: serverExpense,
      user_id: b.id,
      direction: 'expense',
      amount: 80,
      category_id: 'food',
      source: 'manual',
      occurred_at: '2026-11-25T12:00:00.000Z',
    });
    const app = await launchApp();
    const local = phoneData();
    await writePhone(app, local);
    await signInAs(app, b.email);

    const plain = app.seed.runInitialSeed();
    const merge = app.seed.runInitialSeed({ mergeWithRemote: true });
    expect(merge).not.toBe(plain);
    expect(await plain).toBe(true);
    expect(await merge).toBe(true);
    // Phone-only items get fresh ids on merge (global keys): check B's row + the count.
    const txAfter = sortedIds(await rowsOf('transactions', b.id));
    expect(txAfter).toHaveLength(3);
    expect(txAfter).toContain(serverExpense);
    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${b.id}`)).toBeNull();
  });

  test('per-seeder user check: a session change mid-run stops the push before the next module', async () => {
    const p = await createPermanentUser();
    const r = await createPermanentUser();
    const app = await launchApp();
    await signInAs(app, p.email);
    await writePhone(app, phoneData());

    // The first seeder (streak) succeeds, then the session switches to R before finance runs.
    // userService is called through a live binding, so a spy on the module export is seen.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const userService = require('@/services/data/userService') as typeof import('@/services/data/userService');
    const original = userService.upsertStreak;
    const spy = jest.spyOn(userService, 'upsertStreak').mockImplementation(async (...args) => {
      const saved = await original(...args);
      if (args[0] === 'discipline') await signInAs(app, r.email);
      return saved;
    });

    expect(await app.seed.runInitialSeed()).toBe(false);
    spy.mockRestore();

    expect((await rowsOf('streaks', p.id)).map((s) => s.mode_id)).toEqual(['discipline']);
    expect(await rowsOf('transactions', p.id)).toEqual([]);
    // Nothing of P's local data was pushed with R's session.
    for (const table of ['transactions', 'streaks', 'pr_records', 'workout_sessions', 'deadlines', 'study_content']) {
      expect(await rowsOf(table, r.id)).toEqual([]);
    }
    expect(await AsyncStorage.getItem(`@bully/remoteSeededV1:${p.id}`)).toBeNull();
    expect(await AsyncStorage.getItem(`@bully/remoteSeededV1:${r.id}`)).toBeNull();
  });
});
