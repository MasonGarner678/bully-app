/**
 * H5 (Phase 3 security review): Google Sign-In must not crash the app when its native module
 * is missing (Expo Go, or a build without the library), and must not be offered on iOS when
 * the build lacks the URL scheme (signing in then is an uncatchable native crash).
 * Pure unit tests; no Supabase needed.
 */

type RN = typeof import('react-native');
type Tokens = typeof import('@/services/auth/nativeIdTokens');

const GOOGLE = '@react-native-google-signin/google-signin';
const ENV = { ...process.env };

/** Fresh modules with a given platform, native-module presence and build config. */
function load(opts: {
  os: 'ios' | 'android';
  native: boolean;
  iosScheme?: string | null;
  /** The registry reports the module, but the library still throws on import. */
  probeLies?: boolean;
}): {
  tokens: Tokens;
  signIn: jest.Mock;
} {
  jest.resetModules();
  const signIn = jest.fn(async () => ({ type: 'cancelled', data: null }));
  if (opts.native && !opts.probeLies) {
    jest.doMock(GOOGLE, () => ({
      __esModule: true,
      GoogleSignin: { configure: jest.fn(), hasPlayServices: jest.fn(async () => true), signIn, signOut: jest.fn(async () => null) },
      statusCodes: {},
      isCancelledResponse: (r: { type: string }) => r.type === 'cancelled',
      isErrorWithCode: () => false,
    }));
  } else {
    // What the library does on import when the native module is missing (spec/NativeGoogleSignin.ts:
    // TurboModuleRegistry.getEnforcing('RNGoogleSignin')).
    jest.doMock(GOOGLE, () => {
      throw new Error("TurboModuleRegistry.getEnforcing(...): 'RNGoogleSignin' could not be found.");
    });
  }
  jest.doMock('expo-constants', () => ({
    __esModule: true,
    default: { expoConfig: { extra: { appEnv: 'development', googleIosUrlScheme: opts.iosScheme ?? null } } },
  }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- the fresh instance the module under test sees
  const rn = require('react-native') as RN;
  jest.replaceProperty(rn.Platform, 'OS', opts.os);
  const realGet = rn.TurboModuleRegistry.get.bind(rn.TurboModuleRegistry);
  jest
    .spyOn(rn.TurboModuleRegistry, 'get')
    .mockImplementation(((name: string) => (name === 'RNGoogleSignin' ? (opts.native || opts.probeLies ? {} : null) : realGet(name))) as never);
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded after the mocks above
  return { tokens: require('@/services/auth/nativeIdTokens') as Tokens, signIn };
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'web-client.apps.googleusercontent.com';
  process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client.apps.googleusercontent.com';
});

afterEach(() => {
  process.env = { ...ENV };
  jest.dontMock(GOOGLE);
  jest.dontMock('expo-constants');
  jest.restoreAllMocks();
});

describe('Google Sign-In native module missing', () => {
  test('importing the auth modules does not throw; Google is reported unavailable', async () => {
    const { tokens, signIn } = load({ os: 'android', native: false });
    expect(tokens.isGoogleSignInAvailable()).toBe(false);
    expect(await tokens.getGoogleIdToken()).toMatchObject({ status: 'unavailable' });
    expect(signIn).not.toHaveBeenCalled();
  });

  test('the account flow module (imported by Profile and Account screens) still loads', () => {
    load({ os: 'android', native: false });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(() => require('@/services/auth/accountUpgrade')).not.toThrow();
  });

  test('registry reports the module but the import still throws: caught, Google unavailable', async () => {
    const { tokens, signIn } = load({ os: 'android', native: false, probeLies: true });
    expect(tokens.isGoogleSignInAvailable()).toBe(false);
    expect(await tokens.getGoogleIdToken()).toMatchObject({ status: 'unavailable' });
    expect(signIn).not.toHaveBeenCalled();
  });

  test('Apple sign-in is unaffected', async () => {
    const { tokens } = load({ os: 'ios', native: false });
    expect(await tokens.isAppleSignInAvailable()).toBe(false); // jest mock: not available; no throw
  });
});

describe('iOS build without the Google URL scheme', () => {
  test('Google is not offered and the native sheet is never opened', async () => {
    const { tokens, signIn } = load({ os: 'ios', native: true, iosScheme: null });
    expect(tokens.isGoogleSignInAvailable()).toBe(false);
    expect(await tokens.getGoogleIdToken()).toMatchObject({ status: 'unavailable' });
    expect(signIn).not.toHaveBeenCalled();
  });

  test('with the scheme in the build, Google is offered', async () => {
    const { tokens, signIn } = load({ os: 'ios', native: true, iosScheme: 'com.googleusercontent.apps.ios-client' });
    expect(tokens.isGoogleSignInAvailable()).toBe(true);
    expect(await tokens.getGoogleIdToken()).toEqual({ status: 'cancelled' });
    expect(signIn).toHaveBeenCalledTimes(1);
  });
});

describe('Android with the native module', () => {
  test('Google is offered when configured', async () => {
    const { tokens, signIn } = load({ os: 'android', native: true });
    expect(tokens.isGoogleSignInAvailable()).toBe(true);
    expect(await tokens.getGoogleIdToken()).toEqual({ status: 'cancelled' });
    expect(signIn).toHaveBeenCalledTimes(1);
  });

});

describe('app.config.ts', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const build = () => (require('../../../../app.config') as { default: (c: unknown) => { plugins: unknown[]; extra: Record<string, unknown> } }).default({ config: { plugins: [] } });

  test('derives the iOS URL scheme from the iOS client id and includes the plugin', () => {
    jest.resetModules();
    const cfg = build();
    expect(cfg.extra.googleIosUrlScheme).toBe('com.googleusercontent.apps.ios-client');
    expect(cfg.plugins).toContainEqual([GOOGLE, { iosUrlScheme: 'com.googleusercontent.apps.ios-client' }]);
  });

  // EXPO_PUBLIC_* values are inlined when Jest transforms a file, so the no-id case is tested
  // through the helper rather than by unsetting the variable.
  test('no usable iOS client id: no derived scheme (plugin left out, flag null)', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { reversedClientId } = require('../../../../app.config') as { reversedClientId: (id?: string) => string | undefined };
    expect(reversedClientId(undefined)).toBeUndefined();
    expect(reversedClientId('')).toBeUndefined();
    expect(reversedClientId('not-a-google-id')).toBeUndefined();
    expect(reversedClientId(' 123-abc.apps.googleusercontent.com ')).toBe('com.googleusercontent.apps.123-abc');
  });
});
