import { useState, useEffect, useCallback } from 'react';
import { checkSubscription, type PlusSubscriptionState } from '@/features/plus/services/plusService';
import { logger } from '@/shared/services/logger';

export function usePlusAccess(): {
  state: PlusSubscriptionState | null;
  loading: boolean;
  refresh: () => Promise<void>;
  isPlus: boolean;
} {
  const [state, setState] = useState<PlusSubscriptionState | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const s = await checkSubscription();
      setState(s);
    } catch (error) {
      logger.warn('usePlusAccess.refresh', error);
      setState({ isPlus: false, plan: 'none', renewsAt: null });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    state,
    loading,
    refresh,
    isPlus: state?.isPlus === true,
  };
}
