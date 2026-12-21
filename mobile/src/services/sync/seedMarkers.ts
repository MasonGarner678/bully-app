/**
 * Per-user "this device has pushed its local data to the server for user X" markers
 * (see remoteReady.ts). Kept in their own module so auth/session.ts can read them without
 * importing the sync layer (remoteReady imports session).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export const SEEDED_PREFIX = '@bully/remoteSeededV1:';
/** Per user: a merge with that user's server data was requested and has not finished. */
export const MERGE_PENDING_PREFIX = '@bully/remoteMergePendingV1:';
/** Device-level: a sign-in that may switch accounts is in progress or unfinished (value = previous user id or 'none'). */
export const ACCOUNT_SWITCH_KEY = '@bully/accountSwitchFromV1';
/** Device-level: this phone has held a permanent (non-anonymous) account. */
export const PERMANENT_ACCOUNT_KEY = '@bully/permanentAccountSeenV1';
/** Device-level, one-shot: the user explicitly chose to start a new synced account after losing the session. */
export const ALLOW_NEW_ACCOUNT_KEY = '@bully/allowNewAccountV1';

export function seededKey(userId: string): string {
  return `${SEEDED_PREFIX}${userId}`;
}

export function mergePendingKey(userId: string): string {
  return `${MERGE_PENDING_PREFIX}${userId}`;
}

/**
 * True when this device was seeded for a user other than `userId` (or for any user, when
 * `userId` is null): its local data may then already exist on the server under that user.
 * "Reset all data" and account deletion remove every @bully/ key, which clears this.
 */
export async function hasSeededOtherUser(userId: string | null): Promise<boolean> {
  const keys = await AsyncStorage.getAllKeys();
  return keys.some((key) => key.startsWith(SEEDED_PREFIX) && (userId === null || key !== seededKey(userId)));
}
