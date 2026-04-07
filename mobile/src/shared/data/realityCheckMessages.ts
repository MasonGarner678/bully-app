/**
 * Witty, playful, impactful Reality Check messages by mode.
 * Sharp accountability with humor — not harsh or overly serious.
 * Organized by mode and progress type for easy expansion.
 */

import type { ModeId } from '@/shared/data/modes';

export type ProgressType = 'good' | 'average' | 'low';

/** Gym — must include the 5 required lines plus extras in same tone */
const GYM_GOOD: string[] = [
  "Your muscles called. They're waiting.",
  "You said you wanted results. Prove it.",
  "Five more minutes of effort beats five years of regret.",
  "The weights noticed. They're impressed.",
  "One more rep won't kill you. Skipping might.",
  "Your future self just high-fived you.",
  "Consistency is the real flex.",
];

const GYM_AVERAGE: string[] = [
  "Skipping today just makes tomorrow heavier.",
  "The weights are patient. They'll still beat you tomorrow.",
  "Half a workout is still better than a full excuse.",
  "Your gym bag is judging you.",
  "The mirror doesn't lie. Neither does the scale.",
  "Some days you eat the bear. Some days the bear eats you. Today was a tie.",
];

const GYM_LOW: string[] = [
  "The weights are patient. They'll still beat you tomorrow.",
  "Your muscles called. They're waiting.",
  "Rest day or excuse day? Be honest.",
  "The couch won't get you there.",
  "No rep, no gain. Simple math.",
];

/** Finance — must include the 4 required lines plus extras */
const FINANCE_GOOD: string[] = [
  "Budgeting is just telling your money who's boss.",
  "Future you would really like a savings account.",
  "Your bank account is smiling.",
  "Discipline feels good, doesn't it?",
  "Money in the bank > money in the cart.",
  "You're not rich yet. But you're not broke either.",
];

const FINANCE_AVERAGE: string[] = [
  "Your bank account remembers every impulse buy.",
  "Broke is temporary. Discipline fixes it.",
  "Future you would really like a savings account.",
  "Spending less is a skill. You're practicing.",
  "One good day doesn't fix everything. But it helps.",
  "Your wallet is watching.",
];

const FINANCE_LOW: string[] = [
  "Your bank account remembers every impulse buy.",
  "Broke is temporary. Discipline fixes it.",
  "Future you would really like a savings account.",
  "Budgeting is just telling your money who's boss.",
  "That sale will still be there. Your money might not be.",
  "The numbers don't care about your mood.",
];

/** Student — sarcastic, motivating, short. Rotates daily. */
const STUDENT_GOOD: string[] = [
  "Your GPA is watching. And smiling.",
  "TikTok will still exist after you study.",
  "Future you would really appreciate some notes.",
  "The exam isn't scared of you yet. Keep going.",
  "You showed up. The grade curve noticed.",
  "Notes today, peace of mind later.",
  "One chapter at a time. You're doing it.",
  "Focus now. Flex later.",
  "Grades first. Excuses later.",
];

const STUDENT_AVERAGE: string[] = [
  "Your GPA is watching.",
  "TikTok will still exist after you study.",
  "Your exam isn't scared of you yet.",
  "Future you would really appreciate some notes.",
  "Half the battle is opening the book. You're halfway there.",
  "Cramming is not a personality trait. Yet.",
  "You're not tired. You're scrolling.",
  "Your future self is judging you.",
  "Focus now. Flex later.",
  "Grades first. Excuses later.",
];

const STUDENT_LOW: string[] = [
  "Your GPA is watching.",
  "TikTok will still exist after you study.",
  "Your exam isn't scared of you yet.",
  "Future you would really appreciate some notes.",
  "The syllabus doesn't care about your vibe.",
  "Netflix will still be there. The deadline won't wait.",
  "Your professor isn't going to move the due date. Probably.",
  "You're not tired. You're scrolling.",
  "Your future self is judging you.",
  "Focus now. Flex later.",
  "Grades first. Excuses later.",
];

const GYM_POOLS: Record<ProgressType, string[]> = {
  good: GYM_GOOD,
  average: GYM_AVERAGE,
  low: GYM_LOW,
};

const FINANCE_POOLS: Record<ProgressType, string[]> = {
  good: FINANCE_GOOD,
  average: FINANCE_AVERAGE,
  low: FINANCE_LOW,
};

const STUDENT_POOLS: Record<ProgressType, string[]> = {
  good: STUDENT_GOOD,
  average: STUDENT_AVERAGE,
  low: STUDENT_LOW,
};

export const REALITY_CHECK_BY_MODE: Partial<Record<ModeId, Record<ProgressType, string[]>>> = {
  gym: GYM_POOLS,
  money: FINANCE_POOLS,
  school: STUDENT_POOLS,
};

export function getRealityCheckPool(
  modeId: ModeId | null | undefined,
  progressType: ProgressType
): string[] {
  const modePools = modeId ? REALITY_CHECK_BY_MODE[modeId] : undefined;
  if (modePools && modePools[progressType]) {
    return modePools[progressType];
  }
  return [];
}

export function pickRandomMessage(pool: string[]): string {
  if (pool.length === 0) return '';
  return pool[Math.floor(Math.random() * pool.length)];
}
