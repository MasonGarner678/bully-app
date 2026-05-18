/** TODO: Typed plus prompt bus + analytics when Plus prompts expand. */

export type PlusPromptTrigger = 'streak_break' | 'seven_day' | (string & {});

type Listener = (trigger: PlusPromptTrigger) => void;
const listeners = new Set<Listener>();

export function emitPlusPrompt(trigger: PlusPromptTrigger): void {
  listeners.forEach((fn) => {
    try {
      fn(trigger);
    } catch {
      /* noop */
    }
  });
}

export function subscribePlusPrompt(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
