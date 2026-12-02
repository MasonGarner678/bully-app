/**
 * Local persistence for onboarding and preferences.
 * All app storage keys MUST be defined in STORAGE_KEYS below and used via the get/set helpers.
 * Uses AsyncStorage; keys are namespaced with KEY_PREFIX to avoid collisions.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ModeId } from '@/shared/data/modes';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase/client';
import { logger } from '@/shared/services/logger';

const KEY_PREFIX = '@bully/';

/** Single source of truth for AsyncStorage keys. Add new keys here only. */
export const STORAGE_KEYS = {
  onboardingDone: `${KEY_PREFIX}onboardingDone`,
  selectedModeId: `${KEY_PREFIX}selectedModeId`,
  bullyIntensity: `${KEY_PREFIX}bullyIntensity`,
  /** Tasks key prefix; append date (YYYY-MM-DD) for per-day tasks. */
  tasksPrefix: `${KEY_PREFIX}tasks_`,
  /** Streak stats (current, longest, lastCompletedDate). */
  streak: `${KEY_PREFIX}streak`,
  /** Study sessions per date: { [YYYY-MM-DD]: { sessions: number, lastMethodId?: string } }. */
  studySessions: `${KEY_PREFIX}studySessions`,
  /** Student deadlines: array of { id, title, dateStr, note? }. */
  deadlines: `${KEY_PREFIX}deadlines`,
  /** Student mode custom study content sets. */
  studyContentCustom: `${KEY_PREFIX}studyContentCustomV1`,
  /** Finance Mode: budget, manual transactions, finance streak (local; Supabase-ready shape). */
  financeState: `${KEY_PREFIX}financeStateV1`,
  /** Finance Mode: planned shopping list (needs vs wants, estimates). */
  shoppingList: `${KEY_PREFIX}shoppingListV1`,
  /** Finance Mode: optional trip target/actual totals for planned vs real spend. */
  shoppingTrip: `${KEY_PREFIX}shoppingTripV1`,
  /** Cross-mode discipline: check-ins, gym session outcomes, cached daily scores. */
  disciplineState: `${KEY_PREFIX}disciplineStateV1`,
  /** 'light' | 'dark' — light is default */
  appearance: `${KEY_PREFIX}appearance`,
  /** Achievement unlock timestamps (ISO) keyed by achievement id */
  achievementsUnlockedAt: `${KEY_PREFIX}achievementsUnlockedAtV1`,
  /** Last known streak.current when achievement sync ran (folded messaging). */
  achievementStreakSnapshot: `${KEY_PREFIX}achievementStreakSnapV1`,
  /** User opted into local reminder notifications */
  notificationsEnabled: `${KEY_PREFIX}notificationsEnabledV1`,
  /** Optional: one random nudge per day */
  notificationRandomEnabled: `${KEY_PREFIX}notificationRandomEnabledV1`,
  /** Debounce keys — value is last YYYY-MM-DD we fired */
  notifDebounceNoActivity: `${KEY_PREFIX}notifDeb_noActivity`,
  notifDebounceOverspend: `${KEY_PREFIX}notifDeb_overspend`,
  notifDebounceMissedGym: `${KEY_PREFIX}notifDeb_missedGym`,
  /** JSON NotificationPrefs */
  notificationPrefsV1: `${KEY_PREFIX}notificationPrefsV1`,
  profileDisplayName: `${KEY_PREFIX}profileDisplayNameV1`,
  profileUsername: `${KEY_PREFIX}profileUsernameV1`,
  profileAvatarUri: `${KEY_PREFIX}profileAvatarUriV1`,
  /** HH:mm preferred default reminder (future smarter scheduling) */
  accountabilityWakeTime: `${KEY_PREFIX}accountabilityWakeV1`,
  accountabilityCheckInTime: `${KEY_PREFIX}accountabilityCheckInV1`,
  accountabilityReminderTime: `${KEY_PREFIX}accountabilityReminderV1`,
  /** JSON: PlusSubscriptionPersisted (see plusService) */
  plusSubscriptionV1: `${KEY_PREFIX}plusSubscriptionV1`,
  /** Plus upsell throttle: ISO last prompt time */
  plusLastPromptAtV1: `${KEY_PREFIX}plusLastPromptAtV1`,
  /** JSON { weekKey: string, count: number } for frequent-open prompts */
  plusAppOpenStateV1: `${KEY_PREFIX}plusAppOpenStateV1`,
  /** 'true' after 7-day milestone upsell shown */
  plusSevenDayPromptedV1: `${KEY_PREFIX}plusSevenDayPromptedV1`,
  /** YYYY-MM-DD — max one streak-fold paywall per calendar day */
  plusStreakFoldPromptDayV1: `${KEY_PREFIX}plusStreakFoldPromptDayV1`,
  /** Finance mode bank integration state */
  bankIntegrationStateV1: `${KEY_PREFIX}bankIntegrationStateV1`,
  /** Cached backend entitlement response for offline fallback */
  plusEntitlementCacheV1: `${KEY_PREFIX}plusEntitlementCacheV1`,
  /** Gym OS: per-exercise performance records */
  gymOsPerf: `${KEY_PREFIX}gymOsPerfV1`,
  /** Gym OS: adaptive workout adjustments */
  gymOsAdjustments: `${KEY_PREFIX}gymOsAdjV1`,
  /** Gym OS: recent session log (max 120) */
  gymOsSessionLog: `${KEY_PREFIX}gymOsLogV1`,
  /** Gym OS: in-progress workout snapshot */
  gymOsActiveSession: `${KEY_PREFIX}gymOsActiveV1`,
  /** Gym: completed workout counter */
  gymCompletedWorkouts: `${KEY_PREFIX}gymCompletedWorkoutsV1`,
  /** Gym: workspace (assignments, custom workouts, favorites, recents) */
  gymWorkspace: `${KEY_PREFIX}gymWorkspaceV2`,
} as const;

/** Keys written by older builds without the `@bully/` prefix: new key -> legacy key. */
const LEGACY_KEYS: Partial<Record<string, string>> = {
  [STORAGE_KEYS.gymOsPerf]: 'bully_gym_os_perf_v1',
  [STORAGE_KEYS.gymOsAdjustments]: 'bully_gym_os_adj_v1',
  [STORAGE_KEYS.gymOsSessionLog]: 'bully_gym_os_log_v1',
  [STORAGE_KEYS.gymOsActiveSession]: 'bully_gym_os_active_v1',
  [STORAGE_KEYS.gymCompletedWorkouts]: 'bully_gym_completed_workouts_v1',
  [STORAGE_KEYS.gymWorkspace]: 'bully_gym_workspace_v2',
};

const legacyMigrations = new Map<string, Promise<void>>();

/**
 * One-time move of a legacy unprefixed key to its `@bully/` key: if the new key is missing
 * and the legacy key exists, copy it over; then remove the legacy key. Call before any
 * read/write of `newKey`. Runs at most once per key per app session.
 */
export function migrateLegacyKey(newKey: string): Promise<void> {
  const legacyKey = LEGACY_KEYS[newKey];
  if (!legacyKey) return Promise.resolve();
  let pending = legacyMigrations.get(newKey);
  if (!pending) {
    pending = (async () => {
      const legacy = await AsyncStorage.getItem(legacyKey);
      if (legacy == null) return;
      const current = await AsyncStorage.getItem(newKey);
      if (current == null) await AsyncStorage.setItem(newKey, legacy);
      await AsyncStorage.removeItem(legacyKey);
    })().catch((error: unknown) => {
      legacyMigrations.delete(newKey);
      logger.warn('storage.migrateLegacyKey', error);
    });
    legacyMigrations.set(newKey, pending);
  }
  return pending;
}

export type AppearancePreference = 'light' | 'dark';

export async function getAppearancePreference(): Promise<AppearancePreference> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.appearance);
  if (v === 'dark') return 'dark';
  return 'light';
}

export async function setAppearancePreference(pref: AppearancePreference): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.appearance, pref);
}

export type BullyIntensity = 'light' | 'medium' | 'ruthless';

export async function getOnboardingDone(): Promise<boolean> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.onboardingDone);
  return value === 'true';
}

export async function setOnboardingDone(done: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.onboardingDone, done ? 'true' : 'false');
}

export async function getSelectedModeId(): Promise<ModeId | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.selectedModeId);
  return value as ModeId | null;
}

export async function setSelectedModeId(modeId: ModeId): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.selectedModeId, modeId);
}

export async function getBullyIntensity(): Promise<BullyIntensity | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.bullyIntensity);
  if (value !== 'light' && value !== 'medium' && value !== 'ruthless') return null;
  return value;
}

export async function setBullyIntensity(intensity: BullyIntensity): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.bullyIntensity, intensity);
}

export async function getNotificationsEnabled(): Promise<boolean> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.notificationsEnabled);
  return v === 'true';
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.notificationsEnabled, enabled ? 'true' : 'false');
}

export async function getNotificationRandomEnabled(): Promise<boolean> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.notificationRandomEnabled);
  return v === 'true';
}

export async function setNotificationRandomEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.notificationRandomEnabled, enabled ? 'true' : 'false');
}

/** Granular notification channels (master switch still required). */
export type NotificationPrefs = {
  morning: boolean;
  random: boolean;
  streakWarning: boolean;
  /** Midday + evening cadence nudges */
  missedDay: boolean;
  finance: boolean;
  study: boolean;
  gym: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  morning: true,
  random: true,
  streakWarning: true,
  missedDay: true,
  finance: true,
  study: true,
  gym: true,
};

function parseNotificationPrefs(raw: string | null): NotificationPrefs {
  if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
  try {
    const p = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      morning: typeof p.morning === 'boolean' ? p.morning : DEFAULT_NOTIFICATION_PREFS.morning,
      random: typeof p.random === 'boolean' ? p.random : DEFAULT_NOTIFICATION_PREFS.random,
      streakWarning:
        typeof p.streakWarning === 'boolean' ? p.streakWarning : DEFAULT_NOTIFICATION_PREFS.streakWarning,
      missedDay: typeof p.missedDay === 'boolean' ? p.missedDay : DEFAULT_NOTIFICATION_PREFS.missedDay,
      finance: typeof p.finance === 'boolean' ? p.finance : DEFAULT_NOTIFICATION_PREFS.finance,
      study: typeof p.study === 'boolean' ? p.study : DEFAULT_NOTIFICATION_PREFS.study,
      gym: typeof p.gym === 'boolean' ? p.gym : DEFAULT_NOTIFICATION_PREFS.gym,
    };
  } catch (error) {
    logger.debug('storage.parseNotificationPrefs', error);
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.notificationPrefsV1);
  if (raw == null) {
    const lr = await AsyncStorage.getItem(STORAGE_KEYS.notificationRandomEnabled);
    const prefs: NotificationPrefs = {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...(lr === 'false' ? { random: false } : lr === 'true' ? { random: true } : {}),
    };
    await setNotificationPrefs(prefs);
    return prefs;
  }
  return parseNotificationPrefs(raw);
}

export async function setNotificationPrefs(prefs: NotificationPrefs): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.notificationPrefsV1, JSON.stringify(prefs));
}

export async function patchNotificationPrefs(patch: Partial<NotificationPrefs>): Promise<NotificationPrefs> {
  const prev = await getNotificationPrefs();
  const next = { ...prev, ...patch };
  await setNotificationPrefs(next);
  return next;
}

export async function ensureNotificationPrefsInitialized(): Promise<void> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.notificationPrefsV1);
  if (raw == null) await setNotificationPrefs({ ...DEFAULT_NOTIFICATION_PREFS });
}

export async function getProfileDisplayName(): Promise<string> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.profileDisplayName);
  return v?.trim() ?? '';
}

export async function setProfileDisplayName(name: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.profileDisplayName, name.trim());
}

export async function getProfileUsername(): Promise<string> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.profileUsername);
  return v?.trim() ?? '';
}

export async function setProfileUsername(name: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.profileUsername, name.trim());
}

export async function getProfileAvatarUri(): Promise<string | null> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.profileAvatarUri);
  if (v == null || v === '') return null;
  return v;
}

export async function setProfileAvatarUri(uri: string | null): Promise<void> {
  if (uri == null || uri === '') {
    await AsyncStorage.removeItem(STORAGE_KEYS.profileAvatarUri);
  } else {
    await AsyncStorage.setItem(STORAGE_KEYS.profileAvatarUri, uri);
  }
}

const DEFAULT_TIME = '08:00';

export async function getAccountabilityWakeTime(): Promise<string> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.accountabilityWakeTime);
  return v && /^\d{1,2}:\d{2}$/.test(v) ? v : '07:00';
}

export async function setAccountabilityWakeTime(t: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.accountabilityWakeTime, t);
}

export async function getAccountabilityCheckInTime(): Promise<string> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.accountabilityCheckInTime);
  return v && /^\d{1,2}:\d{2}$/.test(v) ? v : '21:00';
}

export async function setAccountabilityCheckInTime(t: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.accountabilityCheckInTime, t);
}

export async function getAccountabilityReminderTime(): Promise<string> {
  const v = await AsyncStorage.getItem(STORAGE_KEYS.accountabilityReminderTime);
  return v && /^\d{1,2}:\d{2}$/.test(v) ? v : DEFAULT_TIME;
}

export async function setAccountabilityReminderTime(t: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.accountabilityReminderTime, t);
}

/**
 * Remove all @bully/ keys — destructive. Also signs out of Supabase (local scope) so the
 * next launch creates a fresh anonymous user instead of pulling the old server data back.
 */
export async function clearAllLocalAppData(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
      if (error) logger.warn('storage.clearAllLocalAppData.signOut', error);
    } catch (error) {
      logger.warn('storage.clearAllLocalAppData.signOut', error);
    }
  }
  const keys = await AsyncStorage.getAllKeys();
  const legacy = new Set(Object.values(LEGACY_KEYS));
  const ours = keys.filter((k) => k.startsWith(KEY_PREFIX) || legacy.has(k));
  if (ours.length > 0) await AsyncStorage.multiRemove(ours);
}
