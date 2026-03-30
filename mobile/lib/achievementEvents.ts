/**
 * Lightweight pub/sub so achievement sync runs after local progress writes
 * without importing UI/context from storage layers.
 */

type Listener = () => void;

const listeners = new Set<Listener>();

export function subscribeAchievementProgress(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyAchievementProgressChanged(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      /* ignore */
    }
  }
}
