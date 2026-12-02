/**
 * Single entry for AI calls — edge-ready, auth via edgeClient.
 * UI must not call fetch directly; use these helpers.
 */

import { postEdgeFunction } from '@/services/api/edgeClient';
import { getSupabaseClient } from '@/services/supabase/client';
import { logger } from '@/shared/services/logger';

export type AiMode = 'gym' | 'money' | 'school';

export type AiInsightResponse = {
  message: string;
  /** True when edge route missing or error — still show copy */
  placeholder?: boolean;
};

async function logAiEvent(mode: AiMode, eventType: string, payload: Record<string, unknown>): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('ai_events').insert({
      user_id: user.id,
      mode_id: mode,
      event_type: eventType,
      payload,
    });
  } catch (error) {
    logger.warn('aiService.logAiEvent', error);
    // non-fatal
  }
}

/**
 * POST /ai/insight (edge). Falls back to deterministic placeholder on failure.
 */
export async function requestAiInsight(input: {
  mode: AiMode;
  context: string;
  /** e.g. post_workout | daily_money | study_session */
  intent: string;
}): Promise<AiInsightResponse> {
  await logAiEvent(input.mode, input.intent, { context_len: input.context.length });
  try {
    const res = await postEdgeFunction<
      { mode: AiMode; context: string; intent: string },
      { message: string }
    >('ai/insight', {
      mode: input.mode,
      context: input.context,
      intent: input.intent,
    });
    return { message: res.message, placeholder: false };
  } catch (_e) {
    return {
      message: placeholderFor(input.mode, input.intent),
      placeholder: true,
    };
  }
}

function placeholderFor(mode: AiMode, intent: string): string {
  if (mode === 'gym') {
    return intent.includes('workout')
      ? 'Good session. Next time: add one hard set where you usually quit early.'
      : 'Lock the plan before you touch the weights.';
  }
  if (mode === 'money') {
    return 'Spend slower than your story about “being responsible.” Log the next swipe.';
  }
  return 'One honest block beats three distracted hours. Pick the smallest scary task.';
}

export async function gymPostWorkoutFeedback(context: {
  workoutLabel: string;
  minutes: number;
  completed: boolean;
}): Promise<AiInsightResponse> {
  return requestAiInsight({
    mode: 'gym',
    intent: 'post_workout',
    context: JSON.stringify(context),
  });
}

export async function financeDailyInsight(context: {
  spentToday: number;
  uncategorized: number;
  streakDays: number;
}): Promise<AiInsightResponse> {
  return requestAiInsight({
    mode: 'money',
    intent: 'daily_money',
    context: JSON.stringify(context),
  });
}

export async function studentStudyRecommendation(context: {
  sessionsThisWeek: number;
  overdueDeadlines: number;
  studyStreak: number;
}): Promise<AiInsightResponse> {
  return requestAiInsight({
    mode: 'school',
    intent: 'study_recommendation',
    context: JSON.stringify(context),
  });
}
