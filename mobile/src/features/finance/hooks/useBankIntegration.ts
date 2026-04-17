import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  getBankState,
  prepareBankLinkToken,
  connectBankFromPublicToken,
  syncBankTransactions,
  disconnectBank,
  type BankIntegrationState,
} from '@/shared/services/bank';

const LOCAL_USER_ID = 'local-user';

export function useBankIntegration() {
  const [state, setState] = useState<BankIntegrationState | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const next = await getBankState();
    setState(next);
    return next;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      void getBankState().then((next) => {
        if (cancelled) return;
        setState(next);
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const createLinkToken = useCallback(async () => {
    return prepareBankLinkToken(LOCAL_USER_ID);
  }, []);

  const connectWithPublicToken = useCallback(async (publicToken: string) => {
    const next = await connectBankFromPublicToken(LOCAL_USER_ID, publicToken);
    setState(next);
    return next;
  }, []);

  const syncNow = useCallback(async () => {
    const next = await syncBankTransactions(LOCAL_USER_ID);
    setState(next);
    return next;
  }, []);

  const disconnect = useCallback(async () => {
    const next = await disconnectBank();
    setState(next);
    return next;
  }, []);

  return {
    state,
    loading,
    refresh,
    createLinkToken,
    connectWithPublicToken,
    syncNow,
    disconnect,
  };
}
