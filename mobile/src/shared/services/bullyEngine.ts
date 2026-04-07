/**
 * Rule-based bully message generator.
 * Witty, playful, impactful tone. Sharp accountability with humor.
 */

import type { ModeId } from '@/shared/data/modes';
import type { BullyIntensity } from '@/shared/services/storage';
import {
  getRealityCheckPool,
  pickRandomMessage,
  type ProgressType,
} from '@/shared/data/realityCheckMessages';

// ---- Input / Output types ----

export interface BullyEngineInput {
  /** Current focus mode */
  modeId: ModeId;
  /** User's chosen intensity (light / medium / ruthless) */
  intensity: BullyIntensity;
  /** Current streak (consecutive days) */
  currentStreak: number;
  /** Completion rate for today, 0–100 */
  completionRate: number;
  /** Number of tasks missed today */
  missedTasksToday: number;
  /** Total tasks today (so we can infer completed) */
  totalTasksToday: number;
  /** School/checklist: incomplete tasks carried from past days (tighter tone). */
  overdueBacklogCount?: number;
  /** Gym: user abandoned a workout today. */
  skippedWorkoutToday?: boolean;
  /** Money: budget percent used past 100 — sharpens spend copy. */
  overspendPercent?: number;
  /** Optional: did they improve from yesterday (e.g. higher completion)? */
  improvedFromYesterday?: boolean;
  /** Global daily check-in completed (cross-mode accountability). */
  checkedInToday?: boolean;
  /** Cross-mode discipline score 0–100; sharpens copy when check-in missed. */
  disciplineScore?: number;
}

export interface BullyEngineOutput {
  message: string;
  category: BullyMessageCategory;
}

export type BullyMessageCategory =
  | 'praise'
  | 'neutral'
  | 'disappointed'
  | 'ruthless';

// ---- Message pools (category → intensity → messages) ----

const PRAISE: Record<BullyIntensity, string[]> = {
  light: [
    "You showed up. That's the baseline. Keep it going.",
    "All done. Tomorrow: do it again.",
    "You hit your targets. Consistency is the real test.",
  ],
  medium: [
    "You finally did what you said you'd do. Try making that a habit.",
    "Today you showed up. Don't let tomorrow be the day you didn't.",
    "Solid day. Now do it again.",
  ],
  ruthless: [
    "You did the work. Act like it's normal, not a surprise.",
    "A streak of {streak} is nothing if you break it tomorrow.",
    "Good. Now stop celebrating and repeat.",
  ],
};

const NEUTRAL: Record<BullyIntensity, string[]> = {
  light: [
    "You're in the game. Results come from what you do next.",
    "Middle of the road. Push a little harder tomorrow.",
  ],
  medium: [
    "You're either building momentum or killing it. Which one was today?",
    "Potential means nothing without action. How much did you act?",
    "Results don't care how you feel. What did you get done?",
  ],
  ruthless: [
    "Nobody cares how you feel. What did you do?",
    "Excuses don't count. Only the scoreboard does.",
    "Average effort, average results. You choose.",
  ],
};

const DISAPPOINTED: Record<BullyIntensity, string[]> = {
  light: [
    "You left some on the table. Tomorrow's a chance to fix it.",
    "Not your best day. Get back on track tomorrow.",
  ],
  medium: [
    "You missed {missed} task(s) today. That version of you is exactly why you're behind.",
    "Skipping tasks is skipping progress. You know that.",
    "Excuses don't count. Neither do half-finished days.",
  ],
  ruthless: [
    "You missed {missed} tasks. That's the version of you that stays stuck.",
    "You're not tired. You're undisciplined. Fix it tomorrow.",
    "Every task you skip is a vote for the old you. Stop voting for that.",
  ],
};

const RUTHLESS: Record<BullyIntensity, string[]> = {
  light: [
    "Zero percent is a choice. Make a different one tomorrow.",
    "Nothing done is nothing earned. Start again.",
  ],
  medium: [
    "You did nothing today. Tomorrow you either show up or you don't.",
    "A streak of {streak} is cute. You just threw it away.",
    "No tasks done. No progress made. No one to blame but you.",
  ],
  ruthless: [
    "You had one job: show up. You didn't.",
    "Zero. That's your score. That's your standard until you change it.",
    "You're either building momentum or killing it. Today you killed it.",
  ],
};

/** Mode-specific flavor: optional override or suffix. Key = modeId. */
const MODE_FLAVOR: Partial<Record<ModeId, Record<BullyMessageCategory, string[]>>> = {
  gym: {
    praise: ["The gym doesn't care how you feel. You showed up anyway."],
    neutral: ["No rep left behind. No workout skipped."],
    disappointed: ["You skipped the work. The mirror won't skip the truth."],
    ruthless: ["The weights don't care about your excuses."],
  },
  money: {
    praise: ["You stayed on budget. That's how wealth gets built."],
    neutral: ["Every dollar has a job. Did you do yours?"],
    disappointed: ["You overspent or didn't track. That's how goals die."],
    ruthless: ["Money doesn't forgive. Neither should you."],
  },
  school: {
    praise: ["You put in the hours. The grades will follow."],
    neutral: ["Cramming is not a strategy. Consistency is."],
    disappointed: ["You skipped the work. The exam won't skip you."],
    ruthless: ["No study, no grade. No excuse."],
  },
  discipline: {
    praise: ["You kept the routine. That's how habits stick."],
    neutral: ["Discipline is choosing what you want most over what you want now."],
    disappointed: ["You broke the chain. Rebuild it tomorrow."],
    ruthless: ["One slip is a mistake. Two is a pattern."],
  },
  confidence: {
    praise: ["You showed up when it was uncomfortable. That's the work."],
    neutral: ["Confidence is built by doing the thing, not avoiding it."],
    disappointed: ["You stayed in comfort. Growth doesn't live there."],
    ruthless: ["You chose safe over bold. Safe doesn't get you where you want to go."],
  },
};

// ---- Helpers ----

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function interpolate(text: string, vars: { streak?: number; missed?: number }): string {
  let out = text;
  if (vars.streak !== undefined) out = out.replace(/{streak}/g, String(vars.streak));
  if (vars.missed !== undefined) out = out.replace(/{missed}/g, String(vars.missed));
  return out;
}

/** Decide category from input. */
function getCategory(input: BullyEngineInput): BullyMessageCategory {
  const { completionRate, missedTasksToday, currentStreak, totalTasksToday } = input;

  if (input.skippedWorkoutToday && input.modeId === 'gym') {
    if (missedTasksToday > 0 || completionRate < 100) return 'ruthless';
    return 'disappointed';
  }

  if (input.overspendPercent != null && input.overspendPercent > 0 && input.modeId === 'money') {
    if (input.overspendPercent >= 15) return 'ruthless';
    if (input.overspendPercent >= 5) return 'disappointed';
  }

  let category: BullyMessageCategory;

  if (missedTasksToday >= totalTasksToday && totalTasksToday > 0) {
    category = 'ruthless';
  } else if (completionRate >= 100) {
    category = currentStreak >= 7 ? 'praise' : 'praise';
  } else if (completionRate >= 75 && missedTasksToday === 0) {
    category = 'praise';
  } else if (missedTasksToday > 0 && completionRate < 50) {
    category = 'ruthless';
  } else if (missedTasksToday > 0) {
    category = 'disappointed';
  } else if (completionRate >= 50 && completionRate < 100) {
    category = 'neutral';
  } else if (completionRate < 25) {
    category = 'ruthless';
  } else {
    category = 'neutral';
  }

  const overdue = input.overdueBacklogCount ?? 0;
  if (overdue > 0 && (input.modeId === 'school' || input.modeId === 'discipline')) {
    if (category === 'praise') category = 'neutral';
    else if (category === 'neutral') category = 'disappointed';
  }

  return category;
}

/** Missed check-in + weak execution: slightly sharper feedback (still fair, not naggy). */
function adjustCategoryForDiscipline(
  category: BullyMessageCategory,
  input: BullyEngineInput
): BullyMessageCategory {
  if (input.checkedInToday !== false) return category;
  const score = input.disciplineScore;
  const { totalTasksToday, missedTasksToday } = input;
  if (totalTasksToday > 0 && missedTasksToday > 0) {
    if (category === 'praise') return 'neutral';
    if (category === 'neutral') return 'disappointed';
  }
  if (score !== undefined && score < 40) {
    if (category === 'praise') return 'neutral';
    if (category === 'neutral') return 'disappointed';
    if (category === 'disappointed' && totalTasksToday > 0 && missedTasksToday >= totalTasksToday) {
      return 'ruthless';
    }
  }
  return category;
}

/** Map engine category to progress type for witty mode-specific messages */
function categoryToProgressType(category: BullyMessageCategory): ProgressType {
  if (category === 'praise') return 'good';
  if (category === 'neutral') return 'average';
  return 'low'; // disappointed, ruthless
}

// ---- Public API ----

/**
 * Generate a single bully message from the given input.
 * Deterministic given the same input only if you need it to be (we use random pick for variety).
 */
export function generateBullyMessage(input: BullyEngineInput): BullyEngineOutput {
  const category = adjustCategoryForDiscipline(getCategory(input), input);
  const progressType = categoryToProgressType(category);

  // Prefer witty mode-specific pools for gym, money, school
  const wittyPool = getRealityCheckPool(input.modeId, progressType);
  if (wittyPool.length > 0) {
    const message = pickRandomMessage(wittyPool);
    return { message, category };
  }

  // Fallback: existing intensity-based pools for other modes
  const intensity = input.intensity;
  const pool =
    category === 'praise'
      ? PRAISE[intensity]
      : category === 'neutral'
        ? NEUTRAL[intensity]
        : category === 'disappointed'
          ? DISAPPOINTED[intensity]
          : RUTHLESS[intensity];

  const modeFlavor = MODE_FLAVOR[input.modeId]?.[category];
  const source = modeFlavor && modeFlavor.length > 0 ? modeFlavor : pool;
  const raw = pickRandom(source);
  const message = interpolate(raw, {
    streak: input.currentStreak,
    missed: input.missedTasksToday,
  });

  return { message, category };
}

/**
 * Convenience: build input from common app data and generate a message.
 */
export function getBullyMessageForDay(params: {
  modeId: ModeId;
  intensity: BullyIntensity;
  currentStreak: number;
  completedToday: number;
  totalToday: number;
  improvedFromYesterday?: boolean;
  checkedInToday?: boolean;
  disciplineScore?: number;
  overdueBacklogCount?: number;
  skippedWorkoutToday?: boolean;
  overspendPercent?: number;
}): BullyEngineOutput {
  const total = params.totalToday;
  const completed = params.completedToday;
  const missed = total > 0 ? total - completed : 0;
  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return generateBullyMessage({
    modeId: params.modeId,
    intensity: params.intensity,
    currentStreak: params.currentStreak,
    completionRate: rate,
    missedTasksToday: missed,
    totalTasksToday: total,
    improvedFromYesterday: params.improvedFromYesterday,
    checkedInToday: params.checkedInToday,
    disciplineScore: params.disciplineScore,
    overdueBacklogCount: params.overdueBacklogCount,
    skippedWorkoutToday: params.skippedWorkoutToday,
    overspendPercent: params.overspendPercent,
  });
}
