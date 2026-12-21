import { useCallback, useEffect, useState } from 'react';

import { getAccountInfo, onAccountChange, type AccountInfo } from '@/services/auth/session';
import { logger } from '@/shared/services/logger';

/** Current account state ({ isAnonymous, email, providers, ... }), kept fresh via onAuthStateChange. */
export function useAccountInfo(): { account: AccountInfo | null; refresh: () => Promise<void> } {
  const [account, setAccount] = useState<AccountInfo | null>(null);

  const refresh = useCallback(async () => {
    try {
      setAccount(await getAccountInfo());
    } catch (error) {
      logger.warn('useAccountInfo.refresh', error);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return onAccountChange(setAccount);
  }, [refresh]);

  return { account, refresh };
}
