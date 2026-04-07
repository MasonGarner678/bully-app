import { useCallback, useEffect, useRef, useState } from 'react';

export type PomodoroPhase = 'work' | 'break';

export interface PomodoroConfig {
  workMinutes: number;
  breakMinutes: number;
}

export interface PomodoroState {
  phase: PomodoroPhase;
  remainingSeconds: number;
  isRunning: boolean;
  completedWorkSessions: number;
}

export function usePomodoroTimer(initialConfig: PomodoroConfig = { workMinutes: 25, breakMinutes: 5 }) {
  const [config, setConfig] = useState<PomodoroConfig>(initialConfig);
  const [state, setState] = useState<PomodoroState>({
    phase: 'work',
    remainingSeconds: initialConfig.workMinutes * 60,
    isRunning: false,
    completedWorkSessions: 0,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const tick = useCallback(() => {
    setState((prev) => {
      if (!prev.isRunning) return prev;
      if (prev.remainingSeconds <= 1) {
        // Switch phase
        if (prev.phase === 'work') {
          return {
            phase: 'break',
            remainingSeconds: config.breakMinutes * 60,
            isRunning: true,
            completedWorkSessions: prev.completedWorkSessions + 1,
          };
        }
        return {
          phase: 'work',
          remainingSeconds: config.workMinutes * 60,
          isRunning: true,
          completedWorkSessions: prev.completedWorkSessions,
        };
      }
      return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
    });
  }, [config.breakMinutes, config.workMinutes]);

  useEffect(() => {
    if (state.isRunning && !intervalRef.current) {
      intervalRef.current = setInterval(tick, 1000);
    }
    if (!state.isRunning && intervalRef.current) {
      clearTimer();
    }
    return clearTimer;
  }, [state.isRunning, tick]);

  const start = useCallback(() => {
    setState((prev) => ({ ...prev, isRunning: true }));
  }, []);

  const pause = useCallback(() => {
    setState((prev) => ({ ...prev, isRunning: false }));
  }, []);

  const reset = useCallback(() => {
    setState((prev) => ({
      ...prev,
      phase: 'work',
      remainingSeconds: config.workMinutes * 60,
      isRunning: false,
    }));
  }, [config.workMinutes]);

  const updateConfig = useCallback((next: PomodoroConfig) => {
    setConfig(next);
    setState((prev) => ({
      ...prev,
      phase: 'work',
      remainingSeconds: next.workMinutes * 60,
      isRunning: false,
    }));
  }, []);

  const minutes = Math.floor(state.remainingSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (state.remainingSeconds % 60).toString().padStart(2, '0');

  return {
    config,
    state,
    start,
    pause,
    reset,
    updateConfig,
    timeLabel: `${minutes}:${seconds}`,
  };
}

