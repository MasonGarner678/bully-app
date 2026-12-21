/**
 * Regression tests for the data-loss paths found by the Phase 3 security review (2026-12-07):
 *   H1  a storage write in flight while the session switches to an existing account,
 *   H2  a lost / unreadable session key: no new account over already-synced data, sign-in restores,
 *   M1  the app dying between dropping the account-switch marker and persisting the merge,
 *   and the server's id-conflict refusal falling back to a merge.
 * Runs against the LOCAL Supabase stack (see jest.config.js).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { phoneData, seedServerAccount, writePhone, type PhoneData } from '@test/fixtures';
import {
  countRequests,
  createPermanentUser,
  failRest,
  deleteTestUsers,
  launchApp,
  rowsOf,
  setFetchHook,
  shutdownApps,
  signInAs,
  signInCodeFor,
  trackUser,
  uniqueEmail,
  wipeDevice,
  type App,
} from '@test/localStack';

const SESSION_KEY_NAME = 'bully_session_key_v1';
const MARKER = '@bully/accountSwitchFromV1';

type SecureStoreGlobal = typeof globalThis & { __bullySecureStore?: Map<string, string> };

beforeEach(async () => {
  setFetchHook(null);
  await wipeDevice();
});

// No jest.restoreAllMocks(): it would also wipe the AsyncStorage mock's jest.fn implementations.
afterEach(async () => {
  setFetchHook(null);
  await shutdownApps();
});

afterAll(async () => {
  await deleteTestUsers();
});

/** Anonymous user A, local data written and seeded to the server. */
async function seededAnonymous(app: App, local: PhoneData): Promise<string> {
  const a = await app.session.ensureSession();
  trackUser(a);
  await writePhone(app, local);
  expect(await app.seed.runInitialSeed()).toBe(true);
  return a!;
}

const amounts = (rows: { amount?: unknown }[]) => rows.map((r) => Number(r.amount)).sort((x, y) => x - y);

describe('H1: storage write in flight during an account switch', () => {
  test('the old user’s write never runs against the new account', async () => {
    const b = await createPermanentUser();
    const server = await seedServerAccount(b.id);
    const bBefore = await rowsOf('transactions', b.id);
    expect(bBefore.map((r) => r.id)).toContain(server.expenseId);

    const app = await launchApp();
    const local = phoneData();
    await seededAnonymous(app, local);

    // Hold the first data request of an ordinary finance write (slow network).
    const state = await app.finance.getFinanceState();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let signalSeen!: () => void;
    const seen = new Promise<void>((resolve) => (signalSeen = resolve));
    let gated = false;
    const rpcCalls: string[] = [];
    setFetchHook(async (url) => {
      if (url.includes('/rpc/sync_finance_state')) rpcCalls.push(url);
      if (!gated && url.includes('/rest/v1/')) {
        gated = true;
        signalSeen();
        await gate;
      }
    });
    const write = app.finance.setFinanceState({ ...state, expenses: [] }); // would wipe manual rows
    await seen;

    // The user signs in to B while that write is still in flight. The switch must wait for it.
    let switched = false;
    const switching = app.seed.beginAccountSwitch().then(() => {
      switched = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(switched).toBe(false); // still draining the held request
    release();
    await switching;
    expect(switched).toBe(true);
    await write;
    expect(rpcCalls).toHaveLength(0); // the write's RPC was fenced off, not sent
    expect(await AsyncStorage.getItem('@bully/syncDirtyV1:financeStorage')).toBe('true');

    try {
      await signInAs(app, b.email);
      expect(await app.seed.runInitialSeed({ mergeWithRemote: true })).toBe(true);
    } finally {
      await app.seed.endAccountSwitch();
    }

    // B keeps every server row it had. The phone's state (the write removed its expense locally;
    // the income stayed) was merged in afterwards, through the switch flow only.
    const bAfter = await rowsOf('transactions', b.id);
    expect(bAfter.map((r) => r.id)).toEqual(expect.arrayContaining(bBefore.map((r) => r.id)));
    expect(bAfter).toHaveLength(bBefore.length + 1);
    expect(amounts(bAfter)).toContain(local.finance.income[0].amount);
  });
});

describe('H2: session key lost or unreadable', () => {
  test('lost key: no new account is started over the synced data; it stays on the phone and on the server', async () => {
    const app = await launchApp();
    const local = phoneData();
    const a = await seededAnonymous(app, local);
    const aBefore = await rowsOf('transactions', a);
    await shutdownApps();

    // Backup restore without the Keystore key: ciphertext survives, key does not.
    (globalThis as SecureStoreGlobal).__bullySecureStore?.delete(SESSION_KEY_NAME);
    const restored = await launchApp();
    const signups = countRequests(/\/auth\/v1\/signup/);
    expect(await restored.session.ensureSession()).toBeNull();
    expect(await restored.seed.runInitialSeed()).toBe(false);
    signups.stop();
    expect(signups.count()).toBe(0); // vulnerable code: signInAnonymously() created user C here

    const info = await restored.session.getAccountInfo();
    expect(info.needsSignIn).toBe(true);
    // Saving "the account" now would create a new one with this data: refused, user is sent to sign-in.
    expect(await restored.account.requestEmailUpgrade(uniqueEmail())).toMatchObject({ status: 'unavailable' });

    expect(await rowsOf('transactions', a)).toEqual(aBefore); // A's server rows untouched
    const finance = await restored.finance.getFinanceState(); // local data intact
    expect(finance.expenses.map((e) => e.amount)).toContain(local.finance.expenses[0].amount);
    expect((await restored.studyContent.loadCustomStudySets()).map((s) => s.title)).toContain(local.studySets[0].title);
  });

  test('lost key on a saved account: signing in again restores sync and merges without losing either side', async () => {
    const b = await createPermanentUser();
    const server = await seedServerAccount(b.id);
    const app = await launchApp();
    await app.session.ensureSession().then(trackUser);
    await signInAs(app, b.email);
    const local = phoneData();
    await writePhone(app, local);
    expect(await app.seed.runInitialSeed({ mergeWithRemote: true })).toBe(true);
    const bBefore = await rowsOf('transactions', b.id);
    await shutdownApps();

    (globalThis as SecureStoreGlobal).__bullySecureStore?.delete(SESSION_KEY_NAME);
    const restored = await launchApp();
    expect(await restored.session.ensureSession()).toBeNull();
    // Local edit while signed out: must reach B after the sign-in.
    const state = await restored.finance.getFinanceState();
    const extra = { ...state.income[0], id: 'offline-income', amount: 4242 };
    await restored.finance.setFinanceState({ ...state, income: [...state.income, extra] });

    // (The code e-mail itself is rate-limited per address; the admin API hands us the same code.)
    const result = await restored.account.verifySignInCode(b.email, await signInCodeFor(b.email));
    expect(result).toMatchObject({ status: 'ok', userId: b.id });

    const bAfter = await rowsOf('transactions', b.id);
    expect(bAfter.map((r) => r.id)).toEqual(expect.arrayContaining(bBefore.map((r) => r.id)));
    expect(bAfter.map((r) => r.id)).toContain(server.expenseId);
    expect(amounts(bAfter)).toContain(4242);
    expect((await restored.session.getAccountInfo()).needsSignIn).toBe(false);
  });

  test('keychain unreadable: no new anonymous user, stored session kept for the next launch', async () => {
    const app = await launchApp();
    const a = await app.session.ensureSession();
    trackUser(a);
    const cipherKeys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('@bully/secureSession:'));
    expect(cipherKeys).toHaveLength(1);
    const cipher = await AsyncStorage.getItem(cipherKeys[0]);
    await shutdownApps();

    const locked = await launchApp();
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- the instance the fresh modules use
    const store = require('expo-secure-store') as typeof import('expo-secure-store');
    const realGet = store.getItemAsync;
    let keychainLocked = true;
    const spy = jest.spyOn(store, 'getItemAsync').mockImplementation(async (...args) => {
      if (keychainLocked) throw new Error('keychain not available');
      return realGet(...args);
    });
    expect(await locked.session.ensureSession()).toBeNull();
    expect(await AsyncStorage.getItem(cipherKeys[0])).toBe(cipher);
    await shutdownApps();
    keychainLocked = false;
    spy.mockRestore();

    const unlocked = await launchApp();
    expect(await unlocked.session.getSessionUserId()).toBe(a);
  });

  test('ids owned by another user: a plain seed falls back to a merge instead of skipping rows', async () => {
    const app = await launchApp();
    const local = phoneData();
    const a = await seededAnonymous(app, local);
    await shutdownApps();

    // Session lost AND the seed markers gone, so nothing tells the seed this data was synced.
    (globalThis as SecureStoreGlobal).__bullySecureStore?.delete(SESSION_KEY_NAME);
    for (const key of await AsyncStorage.getAllKeys()) {
      if (key.startsWith('@bully/remoteSeededV1:')) await AsyncStorage.removeItem(key);
    }
    const restored = await launchApp();
    const c = await restored.session.ensureSession();
    trackUser(c);
    expect(c).not.toBe(a);
    expect(await restored.seed.runInitialSeed()).toBe(true);
    expect(await rowsOf('transactions', c!)).toHaveLength(2);
    expect(await rowsOf('study_content', c!)).toHaveLength(1);
  });
});

describe('Lost session: explicit recovery paths (review round 2)', () => {
  test('lost anonymous account: nothing happens until the user chooses to start again; then data merges into a new account', async () => {
    const app = await launchApp();
    const local = phoneData();
    const a = await seededAnonymous(app, local);
    const aBefore = await rowsOf('transactions', a);
    await shutdownApps();
    (globalThis as SecureStoreGlobal).__bullySecureStore?.delete(SESSION_KEY_NAME);

    const restored = await launchApp();
    expect(await restored.session.ensureSession()).toBeNull();
    const info = await restored.session.getAccountInfo();
    expect(info).toMatchObject({ needsSignIn: true, hadSavedAccount: false });
    // Relaunch: still no new account without the user's choice.
    const again = await launchApp();
    expect(await again.session.ensureSession()).toBeNull();

    const result = await again.account.startNewSyncedAccount();
    expect(result).toMatchObject({ status: 'ok', userChanged: true, synced: true });
    const c = (result as { userId: string }).userId;
    trackUser(c);
    expect(c).not.toBe(a);
    expect(amounts(await rowsOf('transactions', c))).toEqual(
      [local.finance.expenses[0].amount, local.finance.income[0].amount].sort((x, y) => x - y)
    );
    expect(await rowsOf('transactions', a)).toEqual(aBefore); // old account untouched
    expect(await AsyncStorage.getItem('@bully/allowNewAccountV1')).toBeNull(); // one-shot
  });

  test('recovery sign-in whose merge fails: the phone stays local-only, keeps signed-out edits, merges later', async () => {
    const b = await createPermanentUser();
    await seedServerAccount(b.id);
    const app = await launchApp();
    await app.session.ensureSession().then(trackUser);
    await signInAs(app, b.email);
    await writePhone(app, phoneData());
    expect(await app.seed.runInitialSeed({ mergeWithRemote: true })).toBe(true);
    await shutdownApps();
    expect(await (await launchApp()).session.ensureSession()).toBe(b.id); // a normal launch as B
    await shutdownApps();

    (globalThis as SecureStoreGlobal).__bullySecureStore?.delete(SESSION_KEY_NAME);
    const restored = await launchApp();
    expect(await restored.session.getAccountInfo()).toMatchObject({ needsSignIn: true, hadSavedAccount: true });
    const state = await restored.finance.getFinanceState();
    await restored.finance.setFinanceState({
      ...state,
      income: [...state.income, { ...state.income[0], id: 'offline-income-2', amount: 777 }],
    });

    failRest(); // the merge after sign-in fails (flaky network)
    const result = await restored.account.verifySignInCode(b.email, await signInCodeFor(b.email));
    expect(result).toMatchObject({ status: 'ok', userId: b.id, synced: false });
    setFetchHook(null);

    // Seeded for B before, but the merge is pending: no remote-first read may replace local.
    expect(await restored.remoteReady.isRemoteReady()).toBe(false);
    expect((await restored.finance.getFinanceState()).income.map((i) => i.amount)).toContain(777);
    expect(amounts(await rowsOf('transactions', b.id))).not.toContain(777);

    expect(await restored.seed.runInitialSeed()).toBe(true); // next launch / foreground
    expect(amounts(await rowsOf('transactions', b.id))).toContain(777);
    expect(await restored.remoteReady.isRemoteReady()).toBe(true);
  });
});

describe('Writes are bound to the account they were made for', () => {
  test('a finance write fixed to A is refused when the session is already B (nothing of B changes)', async () => {
    const b = await createPermanentUser();
    const server = await seedServerAccount(b.id);
    const app = await launchApp();
    const a = await seededAnonymous(app, phoneData());
    const aState = await app.finance.getFinanceState();
    const bTxBefore = await rowsOf('transactions', b.id);
    const bModeBefore = await rowsOf('user_mode_state', b.id);
    const bStreakBefore = await rowsOf('streaks', b.id);

    await signInAs(app, b.email); // the write below stalled across this switch
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- this app's module instance
    const finance = require('@/services/data/financeService') as typeof import('@/services/data/financeService');
    await expect(finance.setFinanceStateRemote({ ...aState, expenses: [] }, a!)).rejects.toBeTruthy();

    expect(await rowsOf('transactions', b.id)).toEqual(bTxBefore);
    expect((await rowsOf('transactions', b.id)).map((r) => r.id)).toContain(server.expenseId);
    expect(await rowsOf('user_mode_state', b.id)).toEqual(bModeBefore);
    expect(await rowsOf('streaks', b.id)).toEqual(bStreakBefore);
  });
});

describe('Request fence', () => {
  test('a hung data request cannot block an account switch forever', async () => {
    const app = await launchApp();
    await app.session.ensureSession().then(trackUser);
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- this app's module instance
    const fence = require('@/services/supabase/requestFence') as typeof import('@/services/supabase/requestFence');
    let unblock!: () => void;
    const blocked = new Promise<void>((resolve) => (unblock = resolve));
    setFetchHook(() => blocked); // the request hangs (no read timeout on RN Android)
    const request = fence.fencedFetch('http://127.0.0.1:55321/rest/v1/profiles?select=id', {});
    request.catch(() => undefined);
    let drained = false;
    const closing = fence.closeDataFence(300).then(() => {
      drained = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(drained).toBe(false); // it does wait for the request first
    await closing; // ...but not forever
    expect(fence.isDataFenceClosed()).toBe(true);
    fence.openDataFence();
    unblock();
  });
});

describe('M1: app dies while the switch marker is being consumed', () => {
  test('the merge request is persisted before the marker is dropped', async () => {
    const b = await createPermanentUser();
    const server = await seedServerAccount(b.id);
    const app = await launchApp();
    await seededAnonymous(app, phoneData());

    await app.seed.beginAccountSwitch();
    await signInAs(app, b.email);
    // The process dies right after the marker is removed.
    const removeMock = jest.mocked(AsyncStorage.removeItem);
    const original = removeMock.getMockImplementation()!;
    removeMock.mockImplementation(async (key: string) => {
      await original(key);
      if (key === MARKER) {
        removeMock.mockImplementation(original);
        throw new Error(`app killed after removing ${key}`);
      }
    });
    await expect(app.seed.runInitialSeed({ mergeWithRemote: true })).rejects.toThrow('app killed');
    expect(await AsyncStorage.getItem(MARKER)).toBeNull();
    expect(await AsyncStorage.getItem(`@bully/remoteMergePendingV1:${b.id}`)).toBe('true');

    // Next launch: a plain seed (AuthBootstrap) must merge, keeping B's server rows.
    const relaunched = await launchApp();
    expect(await relaunched.seed.runInitialSeed()).toBe(true);
    const bTx = await rowsOf('transactions', b.id);
    expect(bTx.map((r) => r.id)).toContain(server.expenseId);
  });
});
