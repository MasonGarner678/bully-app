/** TODO: Replace with full achievement event bus when achievement catalog ships. */

import { logger } from '@/shared/services/logger';

type Listener = () => void;
const listeners = new Set<Listener>();

export function notifyAchievementProgressChanged(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (error) {
      logger.warn('achievementEvents.notifyAchievementProgressChanged', error);
      /* noop */
    }
  });
}

export function subscribeAchievementProgress(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
