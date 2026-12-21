/**
 * Typed results for account upgrade / sign-in flows, and mapping of Supabase AuthError codes.
 * Nothing in these flows throws to the UI: every outcome is one of these variants.
 */

import { isAuthError } from '@supabase/supabase-js';

export type AuthMethod = 'email' | 'apple' | 'google';

export type AuthResult =
  | { status: 'ok'; userId: string; userChanged: boolean; synced: boolean }
  | { status: 'cancelled' }
  /** The email / Apple / Google identity already belongs to another Bully account. */
  | { status: 'conflict'; method: AuthMethod }
  | { status: 'unavailable'; reason: string }
  | { status: 'error'; message: string; code?: string };

/** Result of a step that only sends a code (no session change yet). */
export type SendCodeResult = Exclude<AuthResult, { status: 'ok' }> | { status: 'sent' };

/** Codes meaning "this identity / email is already used by another account". */
export const CONFLICT_CODES: readonly string[] = [
  'identity_already_exists',
  'email_exists',
  'user_already_exists',
  'conflict',
];

/** Codes meaning the backend isn't set up for this method (dashboard setting). */
const UNAVAILABLE_CODES: Record<string, string> = {
  manual_linking_disabled: 'Linking sign-in methods is turned off on the server.',
  email_provider_disabled: 'Email sign-in is turned off on the server.',
  provider_disabled: 'This sign-in method is turned off on the server.',
  oauth_provider_not_supported: 'This sign-in method is not set up on the server.',
};

const FRIENDLY_MESSAGES: Record<string, string> = {
  otp_expired: 'That code is wrong or has expired. Request a new one.',
  otp_disabled: 'No account uses that email. Check it, or save this account instead.',
  user_not_found: 'No account uses that email. Check it, or save this account instead.',
  signup_disabled: 'No account uses that email. Check it, or save this account instead.',
  email_address_invalid: 'That email address doesn’t look right.',
  validation_failed: 'That email address doesn’t look right.',
  email_address_not_authorized:
    'The server can’t send email to that address yet (email sender not configured).',
  over_email_send_rate_limit: 'Too many emails sent. Wait a minute and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  captcha_failed: 'Bot check failed. Try again.',
  user_banned: 'This account is blocked.',
};

/** Maps any thrown value or AuthError into an AuthResult (never 'ok'). */
export function toFailure(error: unknown, method: AuthMethod): Exclude<AuthResult, { status: 'ok' }> {
  const code = isAuthError(error) ? error.code : undefined;
  if (code && CONFLICT_CODES.includes(code)) return { status: 'conflict', method };
  if (code && UNAVAILABLE_CODES[code]) return { status: 'unavailable', reason: UNAVAILABLE_CODES[code] };
  if (code && FRIENDLY_MESSAGES[code]) return { status: 'error', message: FRIENDLY_MESSAGES[code], code };
  return {
    status: 'error',
    message: 'Something went wrong. Check your connection and try again.',
    code,
  };
}
