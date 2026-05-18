/** TODO: Sync custom study sets with Supabase when student cloud ships. */

import { useCallback, useEffect, useState } from 'react';
import type { CustomStudySet } from '@/features/student/types/studyContent';
import { loadCustomStudySets, saveCustomStudySets } from '@/features/student/services/studyContentStorage';

export function useStudyContent() {
  const [customSets, setCustomSets] = useState<CustomStudySet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void loadCustomStudySets().then((sets) => {
      if (!cancelled) {
        setCustomSets(sets);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const upsertSet = useCallback(async (set: CustomStudySet) => {
    setCustomSets((prev) => {
      const idx = prev.findIndex((s) => s.id === set.id);
      const next = idx >= 0 ? prev.map((s, i) => (i === idx ? set : s)) : [set, ...prev];
      void saveCustomStudySets(next);
      return next;
    });
  }, []);

  const removeSet = useCallback(async (id: string) => {
    setCustomSets((prev) => {
      const next = prev.filter((s) => s.id !== id);
      void saveCustomStudySets(next);
      return next;
    });
  }, []);

  return { customSets, loading, upsertSet, removeSet };
}
