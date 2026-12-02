/**
 * Local push scheduling + behavior-triggered nudges (Expo Notifications).
 * Tone scales with Bully intensity; keeps slang minimal.
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import type { BullyIntensity } from '@/shared/services/storage';
import {
  getBullyIntensity,
  getNotificationsEnabled,
  getNotificationPrefs,
  STORAGE_KEYS,
} from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

const ANDROID_CHANNEL = 'bully-reminders';

export const NOTIF_ID = {
  morning: 'bully-morning',
  midday: 'bully-midday',
  evening: 'bully-evening',
  random: 'bully-random-daily',
  study: 'bully-study-daily',
} as const;

/** Local wall-clock times (device timezone) */
const CORE_HOURS = {
  morning: { hour: 8, minute: 0 },
  midday: { hour: 13, minute: 30 },
  evening: { hour: 20, minute: 0 },
} as const;

let handlerConfigured = false;
let channelConfigured = false;

function pickIntensity(intensity: BullyIntensity | null): BullyIntensity {
  return intensity ?? 'medium';
}

function coreBody(
  slot: 'morning' | 'midday' | 'evening',
  intensity: BullyIntensity
): string {
  const i = pickIntensity(intensity);
  if (slot === 'morning') {
    if (i === 'light') return 'Morning. Get moving — don’t drift into the day.';
    if (i === 'ruthless') return 'Get up. Don’t start the day lazy.';
    return 'Get up. Don’t start the day lazy.';
  }
  if (slot === 'midday') {
    if (i === 'light') return 'Midday check: one real move on your list yet?';
    if (i === 'ruthless') return 'You did nothing yet?';
    return 'You did nothing yet?';
  }
  if (i === 'light') return 'Evening window — still time to close the day clean.';
  if (i === 'ruthless') return 'Still time to not sell today.';
  return 'Still time to not sell today.';
}

const RANDOM_POOL: Record<BullyIntensity, string[]> = {
  light: [
    'Stay consistent. Small reps count.',
    'One task done beats a perfect plan you never ran.',
    'Keep the promise you made to yourself.',
  ],
  medium: [
    'Don’t start acting different now.',
    'Stay locked in.',
    'You slipping — fix it before it stacks.',
  ],
  ruthless: [
    'Stay locked in.',
    'You slipping.',
    'Don’t start acting different now.',
  ],
};

const BEHAVIOR_COPY: Record<
  'no_activity' | 'overspending' | 'missed_gym',
  Record<BullyIntensity, string>
> = {
  no_activity: {
    light: 'Quiet day? Tap in — even one win counts.',
    medium: 'You ghosting your own goals?',
    ruthless: 'You ghosting your own goals?',
  },
  overspending: {
    light: 'Spending crept up — glance the budget before you swipe again.',
    medium: 'You’re doing too much with your money.',
    ruthless: 'You’re doing too much with your money.',
  },
  missed_gym: {
    light: 'Session ended early — tomorrow, finish what you start.',
    medium: 'Skipped again? Interesting.',
    ruthless: 'Skipped again? Interesting.',
  },
};

const STREAK_BEFORE: Record<BullyIntensity, string> = {
  light: 'Streak on the line — finish today strong.',
  medium: 'You’re about to lose it.',
  ruthless: 'You’re about to lose it.',
};

const STREAK_AFTER: Record<BullyIntensity, string> = {
  light: 'Streak reset. Rebuild starting tomorrow.',
  medium: 'And just like that… gone.',
  ruthless: 'And just like that… gone.',
};

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] ?? arr[0]!;
}

async function androidChannelId(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  if (!channelConfigured) {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 220, 120, 220],
    });
    channelConfigured = true;
  }
  return ANDROID_CHANNEL;
}

function dailyTrigger(hour: number, minute: number, channelId?: string): Notifications.DailyTriggerInput {
  return {
    type: SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
    ...(channelId ? { channelId } : {}),
  };
}

async function scheduleDailyAt(
  identifier: string,
  hour: number,
  minute: number,
  title: string,
  body: string
): Promise<void> {
  const channelId = await androidChannelId();
  await Notifications.cancelScheduledNotificationAsync(identifier).catch((error) => logger.debug('notificationService.scheduleDailyAt', error));
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title,
      body,
      sound: true,
    },
    trigger: dailyTrigger(hour, minute, channelId),
  });
}

export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  handlerConfigured = true;
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  configureNotificationHandler();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function isUsable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const enabled = await getNotificationsEnabled();
  if (!enabled) return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

export async function cancelAllBullyScheduled(): Promise<void> {
  if (Platform.OS === 'web') return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    if (n.identifier.startsWith('bully-')) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier).catch((error) => logger.debug('notificationService.cancelAllBullyScheduled', error));
    }
  }
}

/** Morning cadence notification (repeating daily). */
export async function scheduleMorning(): Promise<void> {
  if (!(await isUsable())) return;
  const prefs = await getNotificationPrefs();
  if (!prefs.morning) {
    await Notifications.cancelScheduledNotificationAsync(NOTIF_ID.morning).catch((error) => logger.debug('notificationService.scheduleMorning', error));
    return;
  }
  const intensity = await getBullyIntensity();
  const { hour, minute } = CORE_HOURS.morning;
  await scheduleDailyAt(
    NOTIF_ID.morning,
    hour,
    minute,
    'Bully',
    coreBody('morning', pickIntensity(intensity))
  );
}

/** Midday cadence notification (repeating daily). */
export async function scheduleMidday(): Promise<void> {
  if (!(await isUsable())) return;
  const prefs = await getNotificationPrefs();
  if (!prefs.missedDay) {
    await Notifications.cancelScheduledNotificationAsync(NOTIF_ID.midday).catch((error) => logger.debug('notificationService.scheduleMidday', error));
    return;
  }
  const intensity = await getBullyIntensity();
  const { hour, minute } = CORE_HOURS.midday;
  await scheduleDailyAt(
    NOTIF_ID.midday,
    hour,
    minute,
    'Bully',
    coreBody('midday', pickIntensity(intensity))
  );
}

/** Evening cadence notification (repeating daily). */
export async function scheduleEvening(): Promise<void> {
  if (!(await isUsable())) return;
  const prefs = await getNotificationPrefs();
  if (!prefs.missedDay) {
    await Notifications.cancelScheduledNotificationAsync(NOTIF_ID.evening).catch((error) => logger.debug('notificationService.scheduleEvening', error));
    return;
  }
  const intensity = await getBullyIntensity();
  const { hour, minute } = CORE_HOURS.evening;
  await scheduleDailyAt(
    NOTIF_ID.evening,
    hour,
    minute,
    'Bully',
    coreBody('evening', pickIntensity(intensity))
  );
}

/** Study-mode nudge (repeating daily). */
export async function scheduleStudy(): Promise<void> {
  if (!(await isUsable())) return;
  const prefs = await getNotificationPrefs();
  if (!prefs.study) {
    await Notifications.cancelScheduledNotificationAsync(NOTIF_ID.study).catch((error) => logger.debug('notificationService.scheduleStudy', error));
    return;
  }
  const intensity = pickIntensity(await getBullyIntensity());
  const body =
    intensity === 'light'
      ? 'Study block: one focused session today.'
      : 'School mode — don’t let the day slide with zero depth work.';
  await scheduleDailyAt(NOTIF_ID.study, 15, 30, 'Bully', body);
}

/**
 * One random local notification in the next eligible window (10:00–21:00).
 * Reschedule on each app foreground via refreshNotificationSchedule.
 */
export async function scheduleRandom(): Promise<void> {
  if (!(await isUsable())) return;
  const prefs = await getNotificationPrefs();
  if (!prefs.random) {
    await Notifications.cancelScheduledNotificationAsync(NOTIF_ID.random).catch((error) => logger.debug('notificationService.scheduleRandom', error));
    return;
  }

  const intensity = pickIntensity(await getBullyIntensity());
  const body = randomFrom(RANDOM_POOL[intensity]);
  const now = new Date();
  const channelId = await androidChannelId();

  const start = new Date(now);
  start.setHours(10, 0, 0, 0);
  const end = new Date(now);
  end.setHours(21, 0, 0, 0);

  let fire: Date;
  if (now >= end) {
    fire = new Date(now);
    fire.setDate(fire.getDate() + 1);
    fire.setHours(10 + Math.floor(Math.random() * 11), Math.floor(Math.random() * 60), 0, 0);
  } else {
    const lo = Math.max(start.getTime(), now.getTime() + 60_000);
    const hi = end.getTime();
    fire = new Date(lo + Math.random() * Math.max(60_000, hi - lo));
  }

  await Notifications.cancelScheduledNotificationAsync(NOTIF_ID.random).catch((error) => logger.debug('notificationService.scheduleRandom', error));
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIF_ID.random,
    content: { title: 'Bully', body, sound: true },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: fire, ...(channelId ? { channelId } : {}) },
  });
}

export type BehaviorNotificationKind = 'no_activity' | 'overspending' | 'missed_gym';

async function markDebounced(key: string, dayStr: string): Promise<boolean> {
  const last = await AsyncStorage.getItem(key);
  if (last === dayStr) return false;
  await AsyncStorage.setItem(key, dayStr);
  return true;
}

/**
 * Immediate (or near-immediate) local notification for overspend / gym skip / inactivity.
 */
export async function sendBehaviorNotification(
  kind: BehaviorNotificationKind,
  options?: { todayStr?: string; skipDebounce?: boolean }
): Promise<void> {
  if (Platform.OS === 'web') return;
  if (!(await getNotificationsEnabled())) return;
  const prefs = await getNotificationPrefs();
  if (kind === 'no_activity' && !prefs.missedDay) return;
  if (kind === 'overspending' && !prefs.finance) return;
  if (kind === 'missed_gym' && !prefs.gym) return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;

  configureNotificationHandler();
  const todayStr = options?.todayStr ?? new Date().toISOString().slice(0, 10);
  if (!options?.skipDebounce) {
    const debounceKey =
      kind === 'no_activity'
        ? STORAGE_KEYS.notifDebounceNoActivity
        : kind === 'overspending'
          ? STORAGE_KEYS.notifDebounceOverspend
          : STORAGE_KEYS.notifDebounceMissedGym;
    if (!(await markDebounced(debounceKey, todayStr))) return;
  }

  const intensity = pickIntensity(await getBullyIntensity());
  const body = BEHAVIOR_COPY[kind][intensity];
  const channelId = await androidChannelId();

  await Notifications.scheduleNotificationAsync({
    content: { title: 'Bully', body, sound: true },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, ...(channelId ? { channelId } : {}) },
  });
}

export async function notifyStreakAtRiskEvening(input: {
  todayStr: string;
  streakCurrent: number;
  lastFullDayDate: string | null;
  completionRate: number;
  totalTasks: number;
}): Promise<void> {
  if (!(await isUsable())) return;
  const prefs = await getNotificationPrefs();
  if (!prefs.streakWarning) {
    const id = `bully-streak-risk-${input.todayStr}`;
    await Notifications.cancelScheduledNotificationAsync(id).catch((error) => logger.debug('notificationService.notifyStreakAtRiskEvening', error));
    return;
  }
  const { todayStr, streakCurrent, lastFullDayDate, completionRate, totalTasks } = input;
  const id = `bully-streak-risk-${todayStr}`;
  await Notifications.cancelScheduledNotificationAsync(id).catch((error) => logger.debug('notificationService.notifyStreakAtRiskEvening', error));

  const atRisk =
    streakCurrent > 0 && lastFullDayDate !== todayStr && totalTasks > 0 && completionRate < 100;
  if (!atRisk) return;

  const when = new Date();
  when.setHours(21, 0, 0, 0);
  if (when.getTime() <= Date.now()) return;

  const intensity = pickIntensity(await getBullyIntensity());
  const channelId = await androidChannelId();
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: 'Bully', body: STREAK_BEFORE[intensity], sound: true },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: when, ...(channelId ? { channelId } : {}) },
  });
}

export async function notifyStreakBroken(): Promise<void> {
  if (!(await isUsable())) return;
  if (!(await getNotificationPrefs()).streakWarning) return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;
  configureNotificationHandler();
  const intensity = pickIntensity(await getBullyIntensity());
  const body = STREAK_AFTER[intensity];
  const channelId = await androidChannelId();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Bully', body, sound: true },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, ...(channelId ? { channelId } : {}) },
  });
}

/** Re-run after toggles, intensity change, or app resume. */
export async function refreshNotificationSchedule(): Promise<void> {
  if (Platform.OS === 'web') return;
  configureNotificationHandler();
  const enabled = await getNotificationsEnabled();
  if (!enabled) {
    await cancelAllBullyScheduled();
    return;
  }
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;

  await cancelAllBullyScheduled();
  await scheduleMorning();
  await scheduleMidday();
  await scheduleEvening();
  await scheduleStudy();
  await scheduleRandom();
}

/**
 * Optional: evaluate no-activity nudge (afternoon, zero completions, has tasks).
 */
export async function maybeNudgeNoActivity(input: {
  todayStr: string;
  hourNow: number;
  completed: number;
  total: number;
}): Promise<void> {
  if (!(await getNotificationsEnabled())) return;
  if (!(await getNotificationPrefs()).missedDay) return;
  const { todayStr, hourNow, completed, total } = input;
  if (hourNow < 15) return;
  if (total <= 0 || completed > 0) return;
  await sendBehaviorNotification('no_activity', { todayStr });
}

const DEADLINE_PREFIX = 'bully-deadline-';

/** Fire morning before due date (local device time). */
export async function scheduleDeadlineReminder(input: {
  deadlineId: string;
  dueDateStr: string;
  title: string;
}): Promise<void> {
  if (!(await isUsable())) return;
  const id = `${DEADLINE_PREFIX}${input.deadlineId}`;
  await Notifications.cancelScheduledNotificationAsync(id).catch((error) => logger.debug('notificationService.scheduleDeadlineReminder', error));
  const due = new Date(`${input.dueDateStr}T12:00:00`);
  const fire = new Date(due);
  fire.setDate(fire.getDate() - 1);
  fire.setHours(9, 0, 0, 0);
  if (fire.getTime() <= Date.now()) return;
  const channelId = await androidChannelId();
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: {
      title: 'Bully',
      body: `“${input.title}” is due tomorrow. Don’t act surprised.`,
      sound: true,
    },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: fire, ...(channelId ? { channelId } : {}) },
  });
}

export async function cancelDeadlineReminder(deadlineId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(`${DEADLINE_PREFIX}${deadlineId}`).catch((error) => logger.debug('notificationService.cancelDeadlineReminder', error));
}

/** Generic nudge when today’s mission loop is still empty (evening). */
export async function notifyMissionStillOpen(body: string): Promise<void> {
  if (!(await isUsable())) return;
  const channelId = await androidChannelId();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Bully', body, sound: true },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, ...(channelId ? { channelId } : {}) },
  });
}

export async function notifyGroupChallengeReminder(body: string): Promise<void> {
  if (!(await isUsable())) return;
  const channelId = await androidChannelId();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Bully · Crew', body, sound: true },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, ...(channelId ? { channelId } : {}) },
  });
}
