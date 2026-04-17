/**
 * Student deadlines: load, add, update, delete. Used by Study Calendar and Deadlines section.
 */

import { useState, useCallback, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  getDeadlines,
  addDeadline as addDeadlineStorage,
  updateDeadline as updateDeadlineStorage,
  deleteDeadline as deleteDeadlineStorage,
  getDeadlinesForDate,
  getUpcomingDeadlines,
  type Deadline,
} from '@/features/student/services/deadlineStorage';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { scheduleDeadlineReminder, cancelDeadlineReminder } from '@/shared/services/notificationService';

export function useDeadlines(): {
  deadlines: Deadline[];
  isLoading: boolean;
  addDeadline: (d: Omit<Deadline, 'id'>) => Promise<Deadline>;
  updateDeadline: (id: string, updates: Partial<Omit<Deadline, 'id'>>) => Promise<void>;
  deleteDeadline: (id: string) => Promise<void>;
  getForDate: (dateStr: string) => Deadline[];
  getUpcoming: (fromDateStr: string) => Deadline[];
  refresh: () => Promise<void>;
} {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const list = await getDeadlines();
    setDeadlines(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setIsLoading(true);
      getDeadlines().then((list) => {
        if (!cancelled) {
          setDeadlines(list);
          setIsLoading(false);
        }
      });
      return () => { cancelled = true; };
    }, [])
  );

  useEffect(() => {
    const today = getTodayDateStr();
    for (const d of deadlines) {
      if (d.dateStr >= today) {
        void scheduleDeadlineReminder({
          deadlineId: d.id,
          dueDateStr: d.dateStr,
          title: d.title,
        });
      }
    }
  }, [deadlines]);

  const addDeadline = useCallback(async (d: Omit<Deadline, 'id'>) => {
    const added = await addDeadlineStorage(d);
    setDeadlines((prev) => [...prev, added].sort((a, b) => a.dateStr.localeCompare(b.dateStr)));
    return added;
  }, []);

  const updateDeadline = useCallback(async (id: string, updates: Partial<Omit<Deadline, 'id'>>) => {
    await updateDeadlineStorage(id, updates);
    setDeadlines((prev) => {
      const next = prev.map((x) => (x.id === id ? { ...x, ...updates } : x));
      return next.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    });
  }, []);

  const deleteDeadline = useCallback(async (id: string) => {
    await cancelDeadlineReminder(id);
    await deleteDeadlineStorage(id);
    setDeadlines((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const getForDate = useCallback(
    (dateStr: string) => getDeadlinesForDate(deadlines, dateStr),
    [deadlines]
  );

  const getUpcoming = useCallback(
    (fromDateStr: string) => getUpcomingDeadlines(deadlines, fromDateStr),
    [deadlines]
  );

  return {
    deadlines,
    isLoading,
    addDeadline,
    updateDeadline,
    deleteDeadline,
    getForDate,
    getUpcoming,
    refresh,
  };
}
