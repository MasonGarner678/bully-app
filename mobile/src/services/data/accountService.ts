import { FunctionsHttpError } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/services/supabase/client';
import { logger } from '@/shared/services/logger';

/** Error from the delete-account function; `code` is its machine-readable reason. */
export class DeleteAccountError extends Error {
  constructor(public readonly code: string) {
    super(`delete-account failed: ${code}`);
  }
}

/**
 * Permanently deletes the signed-in user's account and all their server data
 * (Edge Function `delete-account`; the user is resolved server-side from the JWT).
 * Throws DeleteAccountError (e.g. code 'owns_group_with_members') or the transport error.
 * The caller is responsible for clearing local data and the session.
 */
export async function deleteAccountRemote(): Promise<void> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.functions.invoke<{ ok: boolean; error?: string }>(
    'delete-account',
    { method: 'POST' }
  );
  if (error instanceof FunctionsHttpError) {
    let code = `http_${error.context.status}`;
    try {
      code = ((await error.context.json()) as { error?: string }).error ?? code;
    } catch (parseError) {
      logger.debug('accountService.deleteAccount.parse', parseError);
    }
    throw new DeleteAccountError(code);
  }
  if (error) throw error;
  if (!data?.ok) throw new DeleteAccountError(data?.error ?? 'unknown');
}
