/**
 * useAchievementsList — merges the read-only achievement catalog with the
 * persisted unlock map + current metrics.
 *
 * Refreshes on focus. Does NOT mutate or rewrite the unlock map — that work
 * still belongs to `achievementSync.ts` (kept untouched).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import {
  ACHIEVEMENT_CATALOG,
  valueForMetric,
  type AchievementCatalogEntry,
} from '@/features/achievements/data/achievementCatalog';
import {
  collectAchievementMetrics,
  type AchievementMetrics,
} from '@/features/streaks/services/achievementMetrics';
import { STORAGE_KEYS } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

export type AchievementUiItem = AchievementCatalogEntry & {
  /** Current metric value vs. `target`. */
  current: number;
  /** 0..1 progress. 1 when unlocked or value >= target. */
  progress: number;
  unlocked: boolean;
  /** ISO timestamp from storage; undefined if locked. */
  unlockedAt?: string;
};

export type UseAchievementsList = {
  items: AchievementUiItem[];
  unlockedCount: number;
  totalCount: number;
  loading: boolean;
  refresh: () => Promise<void>;
};

async function loadUnlockedMap(): Promise<Record<string, string>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.achievementsUnlockedAt);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch (error) {
    logger.debug('useAchievementsList.loadUnlockedMap', error);
    return {};
  }
}

function buildItem(
  entry: AchievementCatalogEntry,
  metrics: AchievementMetrics,
  unlockedMap: Record<string, string>
): AchievementUiItem {
  const current = valueForMetric(entry, metrics);
  const persistedUnlock = unlockedMap[entry.id];
  const computedUnlocked = current >= entry.target;
  const unlocked = Boolean(persistedUnlock) || computedUnlocked;
  const ratio = entry.target <= 0 ? 1 : Math.min(1, Math.max(0, current / entry.target));
  return {
    ...entry,
    current,
    progress: unlocked ? 1 : ratio,
    unlocked,
    unlockedAt: persistedUnlock,
  };
}

export function useAchievementsList(): UseAchievementsList {
  const [items, setItems] = useState<AchievementUiItem[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [metrics, unlockedMap] = await Promise.all([
      collectAchievementMetrics(),
      loadUnlockedMap(),
    ]);
    const next = ACHIEVEMENT_CATALOG.map((entry) =>
      buildItem(entry, metrics, unlockedMap)
    );
    setItems(next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      refresh()
        .then(() => {
          if (!cancelled) setLoading(false);
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [refresh])
  );

  const unlockedCount = items.filter((i) => i.unlocked).length;
  return {
    items,
    unlockedCount,
    totalCount: items.length,
    loading,
    refresh,
  };
}
