/** Lightweight pub/sub for upgrade prompts (avoid circular imports with navigation). */

export type PlusPromptReason =
  | 'streak_break'
  | 'seven_day'
  | 'frequent'
  | 'modes'
  | 'analytics'
  | 'bank';

type Listener = (reason: PlusPromptReason) => void;

const listeners = new Set<Listener>();

export function subscribePlusPrompt(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitPlusPrompt(reason: PlusPromptReason): void {
  for (const fn of listeners) {
    try {
      fn(reason);
    } catch {
      /* ignore */
    }
  }
}
