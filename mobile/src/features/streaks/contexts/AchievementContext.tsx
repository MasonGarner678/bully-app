import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import {
  AchievementUnlockToast,
  type AchievementToastPayload,
} from '@/features/streaks/components/AchievementUnlockToast';
import { subscribeAchievementProgress } from '@/features/streaks/services/achievementEvents';
import { runAchievementSync } from '@/features/streaks/services/achievementSync';
import { notifyStreakBroken } from '@/shared/services/notificationService';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { emitPlusPrompt } from '@/features/plus/plusEvents';
import { tryConsumeStreakFoldPlusPrompt } from '@/features/plus/services/plusPrompts';

type AchievementContextValue = {
  /** Recalculate unlocks from storage and merge timestamps (e.g. pull-to-refresh). */
  syncNow: () => Promise<void>;
};

const AchievementContext = createContext<AchievementContextValue | null>(null);

const DEBOUNCE_MS = 380;

function formatUnlockHeadline(titles: string[]): string {
  if (titles.length === 0) return '';
  if (titles.length === 1) return titles[0];
  if (titles.length <= 3) return titles.join(' · ');
  return `${titles.length} achievements unlocked`;
}

export function AchievementProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [toastPayload, setToastPayload] = useState<AchievementToastPayload | null>(null);

  const syncNow = useCallback(async () => {
    const { titles, unlockTaunt, streakFoldedMessage } = await runAchievementSync();
    if (streakFoldedMessage) {
      void notifyStreakBroken();
      const today = getTodayDateStr();
      void tryConsumeStreakFoldPlusPrompt(today).then((ok) => {
        if (ok) emitPlusPrompt('streak_break');
      });
    }
    if (titles.length > 0) {
      setToastPayload({
        headline: formatUnlockHeadline(titles),
        taunt: unlockTaunt ?? undefined,
        variant: 'unlock',
      });
    } else if (streakFoldedMessage) {
      setToastPayload({
        headline: streakFoldedMessage,
        variant: 'warn',
      });
    }
  }, []);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleSync = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      void syncNow();
    }, DEBOUNCE_MS);
  }, [syncNow]);

  useEffect(() => {
    scheduleSync();
  }, [pathname, scheduleSync]);

  useEffect(() => {
    const unsubProgress = subscribeAchievementProgress(scheduleSync);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') scheduleSync();
    });
    return () => {
      unsubProgress();
      sub.remove();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [scheduleSync]);

  const value = useMemo<AchievementContextValue>(() => ({ syncNow }), [syncNow]);

  return (
    <AchievementContext.Provider value={value}>
      {children}
      <AchievementUnlockToast payload={toastPayload} onDismiss={() => setToastPayload(null)} />
    </AchievementContext.Provider>
  );
}

export function useAchievementsContext(): AchievementContextValue {
  const ctx = useContext(AchievementContext);
  if (!ctx) {
    throw new Error('useAchievementsContext must be used within AchievementProvider');
  }
  return ctx;
}
