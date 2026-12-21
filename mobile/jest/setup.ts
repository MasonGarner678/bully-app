/**
 * Global Jest setup (see jest.config.js). Keeps native mocks minimal: only what the sync,
 * session and storage modules (and their transitive imports) need in a Node test process.
 *
 * Mocks that hold data (AsyncStorage, SecureStore) are singletons on globalThis so they survive
 * jest.resetModules(): tests reset modules to simulate an app relaunch (fresh in-memory caches,
 * same on-disk data) and clear the stores explicitly to simulate a fresh install.
 */

type TestGlobals = typeof globalThis & {
  __bullyAsyncStorageMock?: unknown;
  __bullySecureStore?: Map<string, string>;
  __bullySupabaseDisabled?: boolean;
  __bullyFetchHook?: (url: string) => Promise<void> | void;
  __bullyRealFetch?: typeof fetch;
};

const g = globalThis as TestGlobals;

// Local "bully" stack only (never the "pluggedin" stack on :54321, never a hosted project).
// These are the public local-demo keys.
process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:55321';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = globalThis as TestGlobals;
  if (!store.__bullyAsyncStorageMock) {
    store.__bullyAsyncStorageMock = jest.requireActual(
      '@react-native-async-storage/async-storage/jest/async-storage-mock'
    );
  }
  return store.__bullyAsyncStorageMock;
});

jest.mock('expo-secure-store', () => {
  const store = globalThis as TestGlobals;
  if (!store.__bullySecureStore) store.__bullySecureStore = new Map<string, string>();
  const items = store.__bullySecureStore;
  return {
    __esModule: true,
    AFTER_FIRST_UNLOCK: 0,
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 1,
    WHEN_UNLOCKED: 5,
    isAvailableAsync: async () => true,
    getItemAsync: async (key: string) => items.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => {
      items.set(key, value);
    },
    deleteItemAsync: async (key: string) => {
      items.delete(key);
    },
  };
});

jest.mock('expo-crypto', () => {
  const nodeCrypto = jest.requireActual<typeof import('crypto')>('crypto');
  return {
    __esModule: true,
    CryptoDigestAlgorithm: { SHA256: 'SHA-256', SHA512: 'SHA-512', SHA1: 'SHA-1' },
    CryptoEncoding: { HEX: 'hex', BASE64: 'base64' },
    getRandomBytes: (n: number) => new Uint8Array(nodeCrypto.randomBytes(n)),
    getRandomBytesAsync: async (n: number) => new Uint8Array(nodeCrypto.randomBytes(n)),
    randomUUID: () => nodeCrypto.randomUUID(),
    digestStringAsync: async (algorithm: string, data: string, options?: { encoding?: string }) =>
      nodeCrypto
        .createHash(algorithm.replace('-', '').toLowerCase())
        .update(data)
        .digest(options?.encoding === 'base64' ? 'base64' : 'hex'),
  };
});

// client.ts prefers expoConfig.extra over process.env. '' (not undefined) disables Supabase,
// which lets a test run the app in "no backend configured" mode (setSupabaseDisabled()).
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      const disabled = (globalThis as TestGlobals).__bullySupabaseDisabled === true;
      return { extra: disabled ? { supabaseUrl: '', supabaseAnonKey: '' } : { appEnv: 'development' } };
    },
  },
}));

// Native-only modules reachable through transitive imports. Not exercised by these tests.
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    logIn: jest.fn(async () => ({ customerInfo: {}, created: false })),
    logOut: jest.fn(),
    getCustomerInfo: jest.fn(async () => ({ entitlements: { active: {} } })),
    getOfferings: jest.fn(async () => ({ current: null, all: {} })),
    isConfigured: jest.fn(async () => false),
    setLogLevel: jest.fn(),
  },
  LOG_LEVEL: { DEBUG: 'DEBUG', INFO: 'INFO', WARN: 'WARN', ERROR: 'ERROR' },
}));
jest.mock('expo-notifications', () => ({
  __esModule: true,
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'undetermined', granted: false })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'denied', granted: false })),
  scheduleNotificationAsync: jest.fn(async () => 'mock-notification-id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => undefined),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[mock]' })),
}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  __esModule: true,
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signIn: jest.fn(async () => ({ type: 'cancelled', data: null })),
    signOut: jest.fn(async () => null),
  },
  statusCodes: {},
  isSuccessResponse: () => false,
  isErrorWithCode: () => false,
}));
jest.mock('expo-apple-authentication', () => ({
  __esModule: true,
  isAvailableAsync: jest.fn(async () => false),
  signInAsync: jest.fn(async () => {
    throw new Error('Apple sign-in is not available in tests');
  }),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));

// Network fault injection (see src/testing/localStack.ts: setFetchHook). supabase-js resolves
// the global fetch on every call, so wrapping it here affects every client.
if (!g.__bullyRealFetch) g.__bullyRealFetch = globalThis.fetch;
const realFetch = g.__bullyRealFetch;
globalThis.fetch = async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const hook = (globalThis as TestGlobals).__bullyFetchHook;
  if (hook) await hook(url);
  return realFetch(input, init);
};

// The app logger writes every sync warning to the console in dev builds; keep test output
// readable. Set BULLY_TEST_LOGS=1 to see them.
if (!process.env.BULLY_TEST_LOGS) {
  for (const level of ['log', 'info', 'warn', 'debug'] as const) {
    jest.spyOn(console, level).mockImplementation(() => undefined);
  }
}
