/**
 * Encrypted storage for the Supabase auth session (ADR 0003 §4).
 *
 * The session is too large for an iOS SecureStore entry, so we use the "large secure store"
 * pattern: a 256-bit AES key lives in SecureStore (Keychain / Android Keystore) and the
 * AES-CTR ciphertext lives in AsyncStorage. Reading AsyncStorage alone (backup, rooted device dump) is not enough to
 * recover the session tokens.
 *
 * Migration: sessions written before this adapter live in AsyncStorage in plain text under
 * the bare key. On first read we encrypt them, then delete the plain copy, so nobody is
 * signed out (for anonymous users that session is their only key to their account).
 *
 * Web has no SecureStore, so it falls back to plain AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as aesjs from 'aes-js';
import { Platform } from 'react-native';
import { logger } from '@/shared/services/logger';

const CIPHER_PREFIX = '@bully/secureSession:';
// SecureStore keys may only contain alphanumerics, ".", "-" and "_".
const KEY_NAME = 'bully_session_key_v1';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  // Token refresh can run while the phone is locked (background fetch / notifications).
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

/*
 * One AES-256 key per install, kept in SecureStore; each write uses a fresh random 16-byte
 * counter block (IV) stored alongside the ciphertext as "v2:iv:ciphertext". A write is therefore
 * a single AsyncStorage set: if the app dies mid-write the previous value stays readable.
 *
 * CTR mode has no integrity check, so decrypting with the wrong key (the SecureStore key was
 * lost or regenerated, e.g. after an Android backup restore) would yield garbage instead of an
 * error. The plaintext therefore starts with a fixed marker; a missing marker means "wrong key"
 * and the stored session is treated as unrecoverable. (The older "iv:ciphertext" format from
 * development builds is still read, without that check.)
 */
const FORMAT = 'v2';
const PLAINTEXT_MARKER = 'bully.session.v2|';
let keyPromise: Promise<Uint8Array> | null = null;

function getKey(): Promise<Uint8Array> {
  if (!keyPromise) {
    keyPromise = (async () => {
      const existing = await SecureStore.getItemAsync(KEY_NAME, SECURE_OPTIONS);
      if (existing) return aesjs.utils.hex.toBytes(existing);
      const created = Crypto.getRandomBytes(32);
      await SecureStore.setItemAsync(KEY_NAME, aesjs.utils.hex.fromBytes(created), SECURE_OPTIONS);
      return created;
    })().catch((error: unknown) => {
      keyPromise = null; // retry on the next call
      throw error;
    });
  }
  return keyPromise;
}

async function encryptAndStore(key: string, value: string): Promise<void> {
  const iv = Crypto.getRandomBytes(16);
  const cipher = new aesjs.ModeOfOperation.ctr(await getKey(), new aesjs.Counter(iv));
  const encrypted = cipher.encrypt(aesjs.utils.utf8.toBytes(`${PLAINTEXT_MARKER}${value}`));
  await AsyncStorage.setItem(
    `${CIPHER_PREFIX}${key}`,
    `${FORMAT}:${aesjs.utils.hex.fromBytes(iv)}:${aesjs.utils.hex.fromBytes(encrypted)}`
  );
}

function decrypt(keyBytes: Uint8Array, ivHex: string, dataHex: string): string {
  const cipher = new aesjs.ModeOfOperation.ctr(keyBytes, new aesjs.Counter(aesjs.utils.hex.toBytes(ivHex)));
  return aesjs.utils.utf8.fromBytes(cipher.decrypt(aesjs.utils.hex.toBytes(dataHex)));
}

/**
 * The stored session, or null when there is none or it can't be recovered (malformed, wrong
 * key). Throws when the key itself can't be read (keychain unavailable).
 */
async function readAndDecrypt(key: string): Promise<string | null> {
  const stored = await AsyncStorage.getItem(`${CIPHER_PREFIX}${key}`);
  if (!stored) return null;
  const keyBytes = await getKey(); // throws when the keychain can't be read: "try again later"
  const parts = stored.split(':');
  try {
    if (parts.length === 3 && parts[0] === FORMAT && parts[1] && parts[2]) {
      const plain = decrypt(keyBytes, parts[1], parts[2]);
      if (plain.startsWith(PLAINTEXT_MARKER)) return plain.slice(PLAINTEXT_MARKER.length);
      logger.warn('secureSessionStorage.wrongKey');
      return null;
    }
    if (parts.length === 2 && parts[0] && parts[1]) return decrypt(keyBytes, parts[0], parts[1]);
  } catch (error) {
    // Not hex / bad UTF-8: the stored value is corrupt and can't be recovered.
    logger.warn('secureSessionStorage.malformed', error);
    return null;
  }
  logger.warn('secureSessionStorage.malformed');
  return null;
}

/** One-time move of a plain-text session (pre-Phase 3) into encrypted storage. */
async function migratePlainSession(key: string): Promise<string | null> {
  const plain = await AsyncStorage.getItem(key);
  if (plain === null) return null;
  try {
    await encryptAndStore(key, plain);
    await AsyncStorage.removeItem(key);
    logger.info('secureSessionStorage.migrated');
  } catch (error) {
    // Keep the plain copy so the user stays signed in; we'll retry next launch.
    logger.warn('secureSessionStorage.migrate', error);
  }
  return plain;
}

/*
 * True while the session key can't be read (e.g. keychain not available yet). getItem then
 * reports "no session" to supabase-js (throwing would surface as unhandled rejections from its
 * background refresh), but the stored session is NOT gone: ensureSession() checks this flag and
 * must not create a new anonymous user over it. Cleared by the next successful read.
 */
let keyUnavailable = false;

export function isSessionKeyUnavailable(): boolean {
  return keyUnavailable;
}

export const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return AsyncStorage.getItem(key);
    let value: string | null;
    try {
      value = await readAndDecrypt(key);
      keyUnavailable = false;
    } catch (error) {
      // The ciphertext is untouched (supabase-js only removes a session it could read), so the
      // user is signed in again once the keychain is readable. See keyUnavailable above.
      keyUnavailable = true;
      logger.warn('secureSessionStorage.getItem', error);
      return null;
    }
    if (value === null) return migratePlainSession(key);
    // A plain copy left behind by a migration whose cleanup failed: drop it now.
    if ((await AsyncStorage.getItem(key)) !== null) await AsyncStorage.removeItem(key);
    return value;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') return AsyncStorage.setItem(key, value);
    await encryptAndStore(key, value);
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') return AsyncStorage.removeItem(key);
    // The install key stays: it protects nothing once the ciphertext is gone.
    await AsyncStorage.multiRemove([`${CIPHER_PREFIX}${key}`, key]);
  },
};
