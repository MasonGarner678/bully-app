/**
 * Dynamic Expo config layered on app.json (ADR 0002: environment isolation).
 *
 * APP_ENV selects the build variant:
 *   development  -> "Bully Dev",     app.bully.mobile.dev      (local / staging backend)
 *   preview      -> "Bully Preview", app.bully.mobile.preview  (staging backend, internal testers)
 *   production   -> "Bully",         app.bully.mobile          (store builds)
 * Distinct ids let dev, preview and store builds be installed side by side, and keep
 * OAuth clients, RevenueCat apps and push credentials per environment.
 *
 * Backend values (Supabase URL/key, RevenueCat keys, Google client ids) come from
 * EXPO_PUBLIC_* variables: mobile/.env locally, EAS environment variables for cloud builds.
 */
import type { ConfigContext, ExpoConfig } from 'expo/config';

type AppEnv = 'development' | 'preview' | 'production';

const BASE_ID = 'app.bully.mobile';

function appEnv(): AppEnv {
  const value = process.env.APP_ENV;
  return value === 'preview' || value === 'production' ? value : 'development';
}

const VARIANTS: Record<AppEnv, { name: string; id: string; scheme: string }> = {
  development: { name: 'Bully Dev', id: `${BASE_ID}.dev`, scheme: 'bully-dev' },
  preview: { name: 'Bully Preview', id: `${BASE_ID}.preview`, scheme: 'bully-preview' },
  production: { name: 'Bully', id: BASE_ID, scheme: 'bully' },
};

/** "<id>.apps.googleusercontent.com" -> "com.googleusercontent.apps.<id>". */
export function reversedClientId(clientId: string | undefined): string | undefined {
  const match = /^(.+)\.apps\.googleusercontent\.com$/.exec(clientId?.trim() ?? '');
  return match ? `com.googleusercontent.apps.${match[1]}` : undefined;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const env = appEnv();
  const variant = VARIANTS[env];

  // The Google Sign-In config plugin needs the iOS URL scheme (the reversed iOS client id,
  // "com.googleusercontent.apps.<id>"); it is derived from the iOS client id when not given.
  // Without it the plugin is left out, and extra.googleIosUrlScheme (null) tells the app not to
  // offer Google on iOS: signing in without the scheme registered crashes natively.
  const googleIosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME || reversedClientId(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);
  const plugins: ExpoConfig['plugins'] = [
    ...(config.plugins ?? []),
    'expo-secure-store',
    'expo-apple-authentication',
    ...(googleIosUrlScheme
      ? [['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }] as [string, unknown]]
      : []),
  ];

  return {
    ...config,
    name: variant.name,
    slug: 'bully',
    scheme: variant.scheme,
    ios: {
      ...config.ios,
      bundleIdentifier: variant.id,
      usesAppleSignIn: true,
    },
    android: {
      ...config.android,
      package: variant.id,
    },
    plugins,
    extra: {
      ...config.extra,
      appEnv: env,
      googleIosUrlScheme: googleIosUrlScheme ?? null,
    },
  };
};
