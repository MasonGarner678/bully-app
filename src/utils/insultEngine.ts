import { getRandomInsult } from '@/services/api/insultApi';
import type { InsultLevel } from '@/types/userTypes';
import type { ModeType } from '@/types/modeTypes';

/**
 * Fallback insults when DB has none or request fails.
 */
const FALLBACK_INSULTS: Record<InsultLevel, string[]> = {
  1: [
    "You showed up. I'm almost proud.",
    "One session. Baby steps, but steps.",
  ],
  2: [
    "You could have skipped. You didn't. Respect.",
    "Finally. I was starting to worry you forgot you had goals.",
  ],
  3: [
    "Look at you, actually doing it. Who are you?",
    "I didn't think you had it in you. Prove me wrong again tomorrow.",
  ],
  4: [
    "You actually did it. I have no witty insult. Just do it again tomorrow.",
    "The bar was on the floor and you still cleared it. Tomorrow: raise it.",
  ],
};

/**
 * Get a random insult for the given level and optional mode.
 */
export async function getInsult(
  intensityLevel: InsultLevel,
  modeType?: ModeType | null
): Promise<string> {
  try {
    const insult = await getRandomInsult(intensityLevel, modeType ?? null);
    if (insult?.insult_text) return insult.insult_text;
  } catch {
    // fall through to fallback
  }
  const list = FALLBACK_INSULTS[intensityLevel];
  return list[Math.floor(Math.random() * list.length)] ?? FALLBACK_INSULTS[1][0];
}

/**
 * Get a missed-task insult (slightly harsher tone).
 */
export async function getMissedTaskInsult(
  intensityLevel: InsultLevel,
  modeType?: ModeType | null
): Promise<string> {
  const generic = await getInsult(intensityLevel, modeType);
  const pre = intensityLevel >= 3 ? "Missed it. " : "You missed a day. ";
  return pre + generic;
}

/**
 * Get a streak-reset insult.
 */
export async function getStreakResetInsult(
  intensityLevel: InsultLevel,
  _previousStreak: number
): Promise<string> {
  const generic = await getInsult(intensityLevel, null);
  return `Streak reset. ${generic}`;
}
