/** TODO: Server-backed prompt eligibility when Plus growth flows ship. */

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_STREAK_FOLD = '@bully/plusPrompt_streakFoldV1';
const KEY_SEVEN_DAY = '@bully/plusPrompt_sevenDayV1';
const KEY_SHOWN = '@bully/plusPrompt_lastShownV1';

export async function tryConsumeStreakFoldPlusPrompt(todayStr: string): Promise<boolean> {
  const raw = await AsyncStorage.getItem(KEY_STREAK_FOLD);
  if (raw === todayStr) return false;
  await AsyncStorage.setItem(KEY_STREAK_FOLD, todayStr);
  return true;
}

export async function shouldOfferSevenDayPrompt(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(KEY_SEVEN_DAY);
  return raw !== 'consumed';
}

export async function markSevenDayPromptConsumed(): Promise<void> {
  await AsyncStorage.setItem(KEY_SEVEN_DAY, 'consumed');
}

export async function markPlusPromptShown(): Promise<void> {
  await AsyncStorage.setItem(KEY_SHOWN, new Date().toISOString());
}
