import { useCallback, useState } from 'react';

import {
  signInWithApple,
  signInWithGoogle,
  upgradeWithApple,
  upgradeWithGoogle,
  type AuthMethod,
  type AuthResult,
} from '@/services/auth/accountUpgrade';

export type AccountFlowMode = 'upgrade' | 'signin';
type IdProvider = 'apple' | 'google';

const RUNNERS: Record<AccountFlowMode, Record<IdProvider, () => Promise<AuthResult>>> = {
  upgrade: { apple: upgradeWithApple, google: upgradeWithGoogle },
  signin: { apple: signInWithApple, google: signInWithGoogle },
};

/** Drives the Apple / Google buttons: busy state, conflict and messages. */
export function useProviderAuth() {
  const [busy, setBusy] = useState<IdProvider | null>(null);
  const [conflict, setConflict] = useState<AuthMethod | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = useCallback(async (provider: IdProvider, mode: AccountFlowMode) => {
    setBusy(provider);
    setError(null);
    setNotice(null);
    const result = await RUNNERS[mode][provider]();
    setBusy(null);
    switch (result.status) {
      case 'ok':
        setConflict(null);
        setNotice(
          mode === 'upgrade'
            ? 'Account saved. Your progress is safe.'
            : result.synced
              ? 'Signed in. Items only on this phone were added to your account.'
              : 'Signed in. Items only on this phone will be added when you’re back online.'
        );
        break;
      case 'conflict':
        setConflict(result.method);
        break;
      case 'unavailable':
        setError(result.reason);
        break;
      case 'error':
        setError(result.message);
        break;
      case 'cancelled':
        break;
    }
  }, []);

  const clearConflict = useCallback(() => setConflict(null), []);

  return { busy, conflict, error, notice, run, clearConflict };
}
