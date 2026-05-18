/** TODO: Replace with full achievement event bus when achievement catalog ships. */

type Listener = () => void;
const listeners = new Set<Listener>();

export function notifyAchievementProgressChanged(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* noop */
    }
  });
}

export function subscribeAchievementProgress(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
