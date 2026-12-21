/**
 * secureSessionStorage (ADR 0003 §4): encryption at rest, plain-session migration, crash
 * safety, malformed data, and a real supabase client (local stack) using it.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteTestUsers,
  launchApp,
  shutdownApps,
  trackUser,
  wipeDevice,
} from '@test/localStack';

const CIPHER_PREFIX = '@bully/secureSession:';
const SESSION_JSON = JSON.stringify({
  access_token: 'header.payload.signature',
  refresh_token: 'refresh-123',
  user: { id: '00000000-0000-0000-0000-000000000001' },
});

async function authKeys(): Promise<{ cipher: string[]; plain: string[] }> {
  const keys = await AsyncStorage.getAllKeys();
  return {
    cipher: keys.filter((k) => k.startsWith(`${CIPHER_PREFIX}sb-`)),
    plain: keys.filter((k) => k.startsWith('sb-')),
  };
}

beforeEach(async () => {
  await wipeDevice();
});

// No jest.restoreAllMocks(): it would also wipe the AsyncStorage mock's jest.fn implementations.
afterEach(async () => {
  await shutdownApps();
});

afterAll(async () => {
  await deleteTestUsers();
});

describe('secureSessionStorage (unit, mocked SecureStore)', () => {
  test('stores ciphertext, not the plain session JSON', async () => {
    const { secure } = await launchApp();
    await secure.secureSessionStorage.setItem('sb-test-auth-token', SESSION_JSON);

    const stored = await AsyncStorage.getItem(`${CIPHER_PREFIX}sb-test-auth-token`);
    expect(stored).not.toBeNull();
    expect(stored).not.toEqual(SESSION_JSON);
    expect(stored).not.toContain('refresh-123');
    expect(stored).toMatch(/^v2:[0-9a-f]{32}:[0-9a-f]+$/);
    expect(await AsyncStorage.getItem('sb-test-auth-token')).toBeNull();
    expect(await secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
  });

  test('migrates a plain legacy session on first read and removes the plain copy', async () => {
    await AsyncStorage.setItem('sb-test-auth-token', SESSION_JSON);
    const { secure } = await launchApp();

    expect(await secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
    expect(await AsyncStorage.getItem('sb-test-auth-token')).toBeNull();
    const cipher = await AsyncStorage.getItem(`${CIPHER_PREFIX}sb-test-auth-token`);
    expect(cipher).not.toBeNull();
    expect(cipher).not.toContain('refresh-123');

    // Next launch reads the encrypted copy.
    const relaunched = await launchApp();
    expect(await relaunched.secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
  });

  test('a write that dies mid-way leaves the previous ciphertext readable', async () => {
    const { secure } = await launchApp();
    await secure.secureSessionStorage.setItem('sb-test-auth-token', SESSION_JSON);

    // setItem is already a jest.fn in the official mock: queue one failure (no spy/restore,
    // which would reset its implementation for the rest of the file).
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('app killed'));
    await expect(
      secure.secureSessionStorage.setItem('sb-test-auth-token', '{"access_token":"newer"}')
    ).rejects.toThrow('app killed');

    expect(await secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
    // After a "crash" (fresh modules, key re-read from SecureStore) it is still readable.
    const relaunched = await launchApp();
    expect(await relaunched.secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
  });

  test.each([
    ['no separator', 'garbage'],
    ['empty iv', ':abcd'],
    ['non-hex payload', 'zzzz:zzzz'],
  ])('returns null on malformed data (%s)', async (_label, raw) => {
    const { secure } = await launchApp();
    await AsyncStorage.setItem(`${CIPHER_PREFIX}sb-test-auth-token`, raw);
    expect(await secure.secureSessionStorage.getItem('sb-test-auth-token')).toBeNull();
  });

  test('a lost / regenerated key is detected: null, not garbage', async () => {
    const { secure } = await launchApp();
    await secure.secureSessionStorage.setItem('sb-test-auth-token', SESSION_JSON);
    (globalThis as typeof globalThis & { __bullySecureStore?: Map<string, string> }).__bullySecureStore?.clear();
    const restored = await launchApp(); // no key in SecureStore: a new one is created
    expect(await restored.secure.secureSessionStorage.getItem('sb-test-auth-token')).toBeNull();
  });

  test('an unreadable keychain is flagged ("try later"), and the session is readable again after', async () => {
    const { secure } = await launchApp();
    await secure.secureSessionStorage.setItem('sb-test-auth-token', SESSION_JSON);
    const relaunched = await launchApp();
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- the instance the fresh modules use
    const store = require('expo-secure-store') as typeof import('expo-secure-store');
    const spy = jest.spyOn(store, 'getItemAsync').mockRejectedValue(new Error('keychain not available'));
    expect(await relaunched.secure.secureSessionStorage.getItem('sb-test-auth-token')).toBeNull();
    expect(relaunched.secure.isSessionKeyUnavailable()).toBe(true);
    expect(await AsyncStorage.getItem(`${CIPHER_PREFIX}sb-test-auth-token`)).not.toBeNull();
    spy.mockRestore();
    expect(await relaunched.secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
    expect(relaunched.secure.isSessionKeyUnavailable()).toBe(false);
  });

  test('a plain copy left behind by an interrupted migration is removed on the next read', async () => {
    const { secure } = await launchApp();
    await secure.secureSessionStorage.setItem('sb-test-auth-token', SESSION_JSON);
    await AsyncStorage.setItem('sb-test-auth-token', SESSION_JSON);
    expect(await secure.secureSessionStorage.getItem('sb-test-auth-token')).toEqual(SESSION_JSON);
    expect(await AsyncStorage.getItem('sb-test-auth-token')).toBeNull();
  });

  test('removeItem drops both the ciphertext and any plain copy', async () => {
    const { secure } = await launchApp();
    await secure.secureSessionStorage.setItem('sb-test-auth-token', SESSION_JSON);
    await AsyncStorage.setItem('sb-test-auth-token', SESSION_JSON);
    await secure.secureSessionStorage.removeItem('sb-test-auth-token');
    expect(await AsyncStorage.getItem(`${CIPHER_PREFIX}sb-test-auth-token`)).toBeNull();
    expect(await AsyncStorage.getItem('sb-test-auth-token')).toBeNull();
  });
});

describe('supabase client with secureSessionStorage (local stack)', () => {
  test('anonymous sign-in, refresh, relaunch, legacy migration, sign-out', async () => {
    const app = await launchApp();
    const userId = await app.session.ensureSession();
    trackUser(userId);
    expect(userId).toBeTruthy();

    // Session persisted encrypted only.
    let keys = await authKeys();
    expect(keys.plain).toEqual([]);
    expect(keys.cipher).toHaveLength(1);
    const storageKey = keys.cipher[0].slice(CIPHER_PREFIX.length);
    const firstCipher = await AsyncStorage.getItem(keys.cipher[0]);
    expect(firstCipher).not.toContain('access_token');
    const before = JSON.parse((await app.secure.secureSessionStorage.getItem(storageKey)) ?? 'null');
    expect(before.user.id).toEqual(userId);

    // Refresh rotates the tokens and re-encrypts.
    const refreshed = await app.supabase().auth.refreshSession();
    expect(refreshed.error).toBeNull();
    expect(refreshed.data.session?.user.id).toEqual(userId);
    const after = JSON.parse((await app.secure.secureSessionStorage.getItem(storageKey)) ?? 'null');
    expect(after.refresh_token).not.toEqual(before.refresh_token);
    expect(after.refresh_token).toEqual(refreshed.data.session?.refresh_token);
    expect(await AsyncStorage.getItem(keys.cipher[0])).not.toEqual(firstCipher);

    // Relaunch: same user from encrypted storage, no new anonymous user.
    const relaunched = await launchApp();
    expect(await relaunched.session.getSessionUserId()).toEqual(userId);

    // A device that still has the pre-Phase-3 plain session: migrated, user stays signed in.
    const plainSession = await relaunched.secure.secureSessionStorage.getItem(storageKey);
    await shutdownApps();
    await wipeDevice();
    await AsyncStorage.setItem(storageKey, plainSession ?? '');
    const legacy = await launchApp();
    expect(await legacy.session.getSessionUserId()).toEqual(userId);
    keys = await authKeys();
    expect(keys.plain).toEqual([]);
    expect(keys.cipher).toEqual([`${CIPHER_PREFIX}${storageKey}`]);

    // Sign-out clears the stored session.
    const { error } = await legacy.supabase().auth.signOut();
    expect(error).toBeNull();
    keys = await authKeys();
    expect(keys.cipher).toEqual([]);
    expect(keys.plain).toEqual([]);
    expect(await legacy.session.getSessionUserId()).toBeNull();
  });
});
