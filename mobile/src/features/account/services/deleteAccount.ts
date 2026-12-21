/**
 * Permanent account deletion (ADR 0003 §6, App Store guideline 5.1.1(v)).
 * Server first: if it fails, nothing local is touched and the user can retry.
 */
import { DeleteAccountError, deleteAccountRemote } from '@/services/data/accountService';
import { clearAllLocalAppData } from '@/shared/services/storage';
import { deactivatePlus } from '@/features/plus/services/plusService';
import { logger } from '@/shared/services/logger';

export type DeleteAccountResult = { status: 'deleted' } | { status: 'error'; message: string };

export async function deleteAccountAndLocalData(): Promise<DeleteAccountResult> {
  try {
    await deleteAccountRemote();
  } catch (error) {
    logger.warn('deleteAccount.remote', error);
    if (error instanceof DeleteAccountError && error.code === 'owns_group_with_members') {
      return {
        status: 'error',
        message:
          'You own a group that other people are in. Deleting your account would delete their posts too, so this isn’t possible yet.',
      };
    }
    return {
      status: 'error',
      message: "We couldn't delete your account. Check your connection and try again.",
    };
  }
  try {
    await deactivatePlus();
    await clearAllLocalAppData();
  } catch (error) {
    // The server account is gone; leftover local data is cleared on the next reset.
    logger.warn('deleteAccount.local', error);
  }
  return { status: 'deleted' };
}
