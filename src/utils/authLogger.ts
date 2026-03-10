/**
 * Safe error logging for auth and profile flows.
 * Use instead of console.error in user-facing paths to avoid leaking internals.
 */

const PREFIX = '[Bully Auth]';

export function logAuthError(context: string, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  if (__DEV__) {
    console.warn(`${PREFIX} ${context}:`, message);
    if (err instanceof Error && err.stack) {
      console.warn(err.stack);
    }
  }
}

export function logAuthInfo(context: string, detail?: string): void {
  if (__DEV__) {
    console.log(`${PREFIX} ${context}`, detail ?? '');
  }
}

/**
 * Convert known Supabase/auth errors to user-facing messages.
 */
export function toUserFacingMessage(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes('invalid login') || msg.includes('invalid_credentials')) {
      return 'Invalid email or password.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Please confirm your email before signing in.';
    }
    if (msg.includes('user already registered') || msg.includes('already been registered')) {
      return 'An account with this email already exists. Try signing in.';
    }
    if (msg.includes('profile') || msg.includes('users') || msg.includes('row') || msg.includes('rls')) {
      return 'We couldn’t set up your profile. Please try again or contact support.';
    }
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('failed to fetch')) {
      return 'Network error. Check your connection and try again.';
    }
    return 'Something went wrong. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
