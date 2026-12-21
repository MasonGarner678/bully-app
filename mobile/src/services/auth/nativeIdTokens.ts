/**
 * Native Apple / Google sign-in sheets that return an OIDC ID token for Supabase.
 * Both need a development build (not Expo Go).
 *
 * Google Sign-In is loaded lazily: its JS module looks up the native module when it is
 * imported and throws if it is missing (Expo Go, a build without the library), which used to
 * crash every screen that imports this file. On iOS, signing in without the URL scheme
 * registered by the config plugin is an uncatchable native crash, so iOS also requires the
 * build-time flag app.config.ts sets when the plugin was included.
 */

import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Platform, TurboModuleRegistry } from 'react-native';

import { logger } from '@/shared/services/logger';

export type IdTokenResult =
  | { status: 'ok'; token: string; nonce?: string }
  | { status: 'cancelled' }
  | { status: 'unavailable'; reason: string }
  | { status: 'error'; message: string };

const GENERIC = 'Sign-in failed. Try again.';

// ---------------------------------------------------------------- Apple

export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch (error) {
    logger.warn('nativeIdTokens.appleAvailable', error);
    return false;
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Shows the Apple sheet. Apple receives SHA-256(rawNonce); Supabase receives rawNonce
 * and checks it against the `nonce` claim in the identity token.
 */
export async function getAppleIdToken(): Promise<IdTokenResult> {
  if (!(await isAppleSignInAvailable())) {
    return { status: 'unavailable', reason: 'Sign in with Apple is only available on iOS.' };
  }
  try {
    const rawNonce = toHex(Crypto.getRandomBytes(32));
    const hashedNonce = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      rawNonce
    );
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) {
      logger.warn('nativeIdTokens.apple', 'No identity token returned');
      return { status: 'error', message: GENERIC };
    }
    return { status: 'ok', token: credential.identityToken, nonce: rawNonce };
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return { status: 'cancelled' };
    logger.warn('nativeIdTokens.apple', error);
    return { status: 'error', message: GENERIC };
  }
}

// ---------------------------------------------------------------- Google

type GoogleModule = typeof import('@react-native-google-signin/google-signin');

let googleConfigured = false;
let googleModule: GoogleModule | null | undefined;

/** The Google Sign-In library, or null when its native module is not in this build. */
function loadGoogle(): GoogleModule | null {
  if (googleModule !== undefined) return googleModule;
  googleModule = null;
  try {
    if (TurboModuleRegistry.get('RNGoogleSignin')) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- deferred until known to be safe
      googleModule = require('@react-native-google-signin/google-signin') as GoogleModule;
    }
  } catch (error) {
    logger.warn('nativeIdTokens.googleLoad', error);
    googleModule = null;
  }
  return googleModule;
}

function googleUnavailableReason(): string | null {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return 'Google sign-in needs the mobile app.';
  if (!process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID) return 'Google sign-in is not set up yet.';
  if (Platform.OS === 'ios') {
    if (!process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID) return 'Google sign-in is not set up for iOS yet.';
    if (!Constants.expoConfig?.extra?.googleIosUrlScheme) return 'Google sign-in is not set up in this build.';
  }
  if (!loadGoogle()) return 'Google sign-in is not available in this build.';
  return null;
}

export function isGoogleSignInAvailable(): boolean {
  return googleUnavailableReason() === null;
}

function ensureGoogleConfigured({ GoogleSignin }: GoogleModule): void {
  if (googleConfigured) return;
  GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
  });
  googleConfigured = true;
}

/** Shows the Google account picker and returns its ID token (audience = web client id). */
export async function getGoogleIdToken(): Promise<IdTokenResult> {
  const reason = googleUnavailableReason();
  const google = loadGoogle();
  if (reason || !google) return { status: 'unavailable', reason: reason ?? 'Google sign-in is not available.' };
  const { GoogleSignin, isCancelledResponse, isErrorWithCode, statusCodes } = google;
  try {
    ensureGoogleConfigured(google);
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) return { status: 'cancelled' };
    const token = response.data.idToken;
    // Forget the Google session so the account picker shows again next time
    // (e.g. after a conflict the user may want a different Google account).
    GoogleSignin.signOut().catch((error: unknown) => logger.warn('nativeIdTokens.googleSignOut', error));
    if (!token) {
      logger.warn('nativeIdTokens.google', 'No idToken (check webClientId)');
      return { status: 'error', message: GENERIC };
    }
    return { status: 'ok', token };
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return { status: 'cancelled' };
      if (error.code === statusCodes.IN_PROGRESS) return { status: 'cancelled' };
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return { status: 'unavailable', reason: 'Google Play Services is not available.' };
      }
    }
    logger.warn('nativeIdTokens.google', error);
    return { status: 'error', message: GENERIC };
  }
}
