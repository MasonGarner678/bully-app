/**
 * Short unlock / pressure lines — playful, not spammy.
 */

const UNLOCK_TAUNTS = [
  'Finally did something right.',
  'Took you long enough.',
  'Okay… that was decent.',
  "Don't get comfortable.",
  'Not bad. Keep going.',
  "That's one. Stack more.",
  'Respectable. Barely.',
  'You actually showed up.',
];

const FOLDED_LINE = 'Wow… you folded.';

const AT_RISK_LINE = "You're about to fumble your streak.";

export function pickUnlockTaunt(): string {
  return UNLOCK_TAUNTS[Math.floor(Math.random() * UNLOCK_TAUNTS.length)] ?? UNLOCK_TAUNTS[0];
}

export function getStreakFoldedMessage(): string {
  return FOLDED_LINE;
}

export function getStreakAtRiskMessage(): string {
  return AT_RISK_LINE;
}
