import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import { AchievementUnlockToast } from '@/components/achievements/AchievementUnlockToast';
import { subscribeAchievementProgress } from '@/lib/achievementEvents';
import { runAchievementSync } from '@/lib/achievementSync';

type AchievementContextValue = {
  /** Recalculate unlocks from storage and merge timestamps (e.g. pull-to-refresh). */
  syncNow: () => Promise<void>;
};

const AchievementContext = createContext<AchievementContextValue | null>(null);

const DEBOUNCE_MS = 380;

function formatUnlockToast(titles: string[]): string | null {
  if (titles.length === 0) return null;
  if (titles.length === 1) return titles[0];
  if (titles.length <= 3) return titles.join(' · ');
  return `${titles.length} new achievements`;
}

export function AchievementProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const syncNow = useCallback(async () => {
    const { titles } = await runAchievementSync();
    const msg = formatUnlockToast(titles);
    if (msg) setToastMessage(msg);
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
      <AchievementUnlockToast message={toastMessage} onDismiss={() => setToastMessage(null)} />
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
