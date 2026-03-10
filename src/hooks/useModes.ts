import { useState, useEffect, useCallback } from 'react';
import { getUserModes, activateMode } from '@/services/api';
import type { UserMode, ModeType } from '@/types/modeTypes';

export function useModes(userId: string | null) {
  const [modes, setModes] = useState<UserMode[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchModes = useCallback(async () => {
    if (!userId) {
      setModes([]);
      return;
    }
    setLoading(true);
    try {
      const list = await getUserModes(userId);
      setModes(list);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchModes();
  }, [fetchModes]);

  const activate = useCallback(
    async (modeType: ModeType) => {
      if (!userId) return null;
      const mode = await activateMode(modeType);
      if (mode) await fetchModes();
      return mode;
    },
    [userId, fetchModes]
  );

  const hasMode = useCallback(
    (modeType: ModeType) => modes.some((m) => m.mode_type === modeType),
    [modes]
  );

  return {
    modes,
    loading,
    fetchModes,
    activate,
    hasMode,
  };
}
