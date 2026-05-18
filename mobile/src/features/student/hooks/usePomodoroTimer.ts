/** TODO: Background timer + notifications for focus blocks. */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudyMethodTimerConfig } from '@/features/student/data/studyMethods';

export type PomodoroPhase = 'work' | 'break';

export type PomodoroState = {
  phase: PomodoroPhase;
  remainingSeconds: number;
  isRunning: boolean;
  completedWorkSessions: number;
};

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function usePomodoroTimer(initial: StudyMethodTimerConfig) {
  const [config, setConfig] = useState(initial);
  const [phase, setPhase] = useState<PomodoroPhase>('work');
  const [remainingSeconds, setRemainingSeconds] = useState(initial.workMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedWorkSessions, setCompletedWorkSessions] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTick = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  };

  useEffect(() => clearTick, []);

  useEffect(() => {
    if (!isRunning) {
      clearTick();
      return;
    }
    tickRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev > 1) return prev - 1;
        clearTick();
        setIsRunning(false);
        if (phase === 'work') {
          setCompletedWorkSessions((c) => c + 1);
          setPhase('break');
          return config.breakMinutes * 60;
        }
        setPhase('work');
        return config.workMinutes * 60;
      });
    }, 1000);
    return clearTick;
  }, [isRunning, phase, config.breakMinutes, config.workMinutes]);

  const updateConfig = useCallback((next: StudyMethodTimerConfig) => {
    setConfig(next);
    setPhase('work');
    setRemainingSeconds(next.workMinutes * 60);
    setIsRunning(false);
  }, []);

  const start = useCallback(() => setIsRunning(true), []);
  const pause = useCallback(() => setIsRunning(false), []);
  const reset = useCallback(() => {
    setIsRunning(false);
    setPhase('work');
    setRemainingSeconds(config.workMinutes * 60);
    setCompletedWorkSessions(0);
  }, [config.workMinutes]);

  const state: PomodoroState = { phase, remainingSeconds, isRunning, completedWorkSessions };

  return {
    config,
    state,
    start,
    pause,
    reset,
    updateConfig,
    timeLabel: formatTime(remainingSeconds),
  };
}
