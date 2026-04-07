import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { loadCustomStudySets, saveCustomStudySets } from '@/features/student/services/studyContentStorage';
import type { CustomStudySet } from '@/features/student/types/studyContent';

export function useStudyContent() {
  const [customSets, setCustomSets] = useState<CustomStudySet[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const data = await loadCustomStudySets();
    setCustomSets(data);
    return data;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      loadCustomStudySets().then((data) => {
        if (!cancelled) {
          setCustomSets(data);
          setLoading(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const persist = useCallback(async (next: CustomStudySet[]) => {
    await saveCustomStudySets(next);
    setCustomSets(next);
  }, []);

  const upsertSet = useCallback(
    async (set: CustomStudySet) => {
      const current = await loadCustomStudySets();
      const idx = current.findIndex((x) => x.id === set.id);
      const next =
        idx >= 0 ? current.map((x) => (x.id === set.id ? set : x)) : [set, ...current];
      await persist(next);
    },
    [persist]
  );

  const removeSet = useCallback(
    async (id: string) => {
      const current = await loadCustomStudySets();
      await persist(current.filter((s) => s.id !== id));
    },
    [persist]
  );

  return { customSets, loading, refresh, upsertSet, removeSet };
}

