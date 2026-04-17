import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { GymWorkout } from '@/features/gym/data/gymWorkouts';
import { gymExerciseKey } from '@/features/gym/services/gymExerciseKey';
import {
  applyOutcomeToAdjustment,
  applyAdjustmentToWorkout,
  type WorkoutAdjustment,
} from '@/features/gym/services/gymAdaptive';
import { computeSessionVolume, parseRepsForVolume } from '@/features/gym/services/gymVolume';
import {
  appendSessionLog,
  loadActiveSession,
  loadExercisePerformances,
  loadSessionLogs,
  loadWorkoutAdjustments,
  saveActiveSession,
  saveExercisePerformances,
  saveWorkoutAdjustments,
  type ExercisePerformanceRecord,
  type SessionLogEntry,
} from '@/features/gym/services/gymOsStorage';
import type { GymLastSessionSummary } from '@/features/gym/services/gymWorkspaceStorage';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { incrementCompletedWorkoutsCount } from '@/features/gym/services/gymProgressStorage';
import { sendBehaviorNotification } from '@/shared/services/notificationService';

type GymOsContextValue = {
  ready: boolean;
  performances: Record<string, ExercisePerformanceRecord>;
  adjustments: Record<string, WorkoutAdjustment>;
  sessionLogs: SessionLogEntry[];
  lastSessionSummary: GymLastSessionSummary | null;
  activeWorkoutSession: GymWorkout | null;
  sessionExerciseCompleted: boolean[];
  sessionSetsDone: number[];
  exerciseWeightsKg: (number | null)[];
  /** Apply adaptive offsets to a base template workout. */
  getEffectiveWorkout: (base: GymWorkout | null) => GymWorkout | null;
  startWorkout: (workout: GymWorkout) => void;
  setSessionExerciseCompleted: React.Dispatch<React.SetStateAction<boolean[]>>;
  setSessionSetsDone: React.Dispatch<React.SetStateAction<number[]>>;
  setExerciseWeightsKg: React.Dispatch<React.SetStateAction<(number | null)[]>>;
  endWorkout: (outcome: 'completed' | 'abandoned') => Promise<void>;
  refreshLogs: () => Promise<void>;
};

const GymOsContext = createContext<GymOsContextValue | null>(null);

function emptyArrays(n: number) {
  return {
    completed: Array.from({ length: n }, () => false),
    sets: Array.from({ length: n }, () => 0),
    weights: Array.from({ length: n }, () => null as number | null),
  };
}

export function GymOsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [performances, setPerformances] = useState<Record<string, ExercisePerformanceRecord>>({});
  const [adjustments, setAdjustments] = useState<Record<string, WorkoutAdjustment>>({});
  const [sessionLogs, setSessionLogs] = useState<SessionLogEntry[]>([]);
  const [lastSessionSummary, setLastSessionSummary] = useState<GymLastSessionSummary | null>(null);
  const [activeWorkoutSession, setActiveWorkoutSession] = useState<GymWorkout | null>(null);
  const [sessionExerciseCompleted, setSessionExerciseCompleted] = useState<boolean[]>([]);
  const [sessionSetsDone, setSessionSetsDone] = useState<number[]>([]);
  const [exerciseWeightsKg, setExerciseWeightsKg] = useState<(number | null)[]>([]);
  const startedAtRef = useRef<string | null>(null);
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hydrate = useCallback(async () => {
    const [perf, adj, logs, active] = await Promise.all([
      loadExercisePerformances(),
      loadWorkoutAdjustments(),
      loadSessionLogs(),
      loadActiveSession(),
    ]);
    setPerformances(perf);
    setAdjustments(adj);
    setSessionLogs(logs);
    if (active?.workout?.exercises?.length) {
      setActiveWorkoutSession(active.workout);
      setSessionExerciseCompleted(
        active.sessionExerciseCompleted.length === active.workout.exercises.length
          ? active.sessionExerciseCompleted
          : emptyArrays(active.workout.exercises.length).completed
      );
      setSessionSetsDone(
        active.sessionSetsDone.length === active.workout.exercises.length
          ? active.sessionSetsDone
          : emptyArrays(active.workout.exercises.length).sets
      );
      const w = active.exerciseWeightsKg ?? [];
      setExerciseWeightsKg(
        w.length === active.workout.exercises.length
          ? w
          : emptyArrays(active.workout.exercises.length).weights
      );
      startedAtRef.current = active.startedAt;
    }
    setReady(true);
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const persistActive = useCallback(async () => {
    if (!activeWorkoutSession || !startedAtRef.current) {
      await saveActiveSession(null);
      return;
    }
    await saveActiveSession({
      workout: activeWorkoutSession,
      sessionExerciseCompleted,
      sessionSetsDone,
      exerciseWeightsKg,
      startedAt: startedAtRef.current,
    });
  }, [
    activeWorkoutSession,
    sessionExerciseCompleted,
    sessionSetsDone,
    exerciseWeightsKg,
  ]);

  useEffect(() => {
    if (!ready || !activeWorkoutSession) return;
    if (persistTimer.current) clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      void persistActive();
    }, 450);
    return () => {
      if (persistTimer.current) clearTimeout(persistTimer.current);
    };
  }, [ready, activeWorkoutSession, sessionExerciseCompleted, sessionSetsDone, exerciseWeightsKg, persistActive]);

  const getEffectiveWorkout = useCallback(
    (base: GymWorkout | null): GymWorkout | null => {
      if (!base) return null;
      const adj = adjustments[base.id];
      return applyAdjustmentToWorkout(base, adj);
    },
    [adjustments]
  );

  const startWorkout = useCallback((workout: GymWorkout) => {
    const n = workout.exercises.length;
    const { completed, sets, weights } = emptyArrays(n);
    startedAtRef.current = new Date().toISOString();
    setActiveWorkoutSession(workout);
    setSessionExerciseCompleted(completed);
    setSessionSetsDone(sets);
    setExerciseWeightsKg(weights);
  }, []);

  const refreshLogs = useCallback(async () => {
    const logs = await loadSessionLogs();
    setSessionLogs(logs);
  }, []);

  const endWorkout = useCallback(
    async (outcome: 'completed' | 'abandoned') => {
      const workout = activeWorkoutSession;
      if (!workout || !startedAtRef.current) {
        setActiveWorkoutSession(null);
        setSessionExerciseCompleted([]);
        setSessionSetsDone([]);
        setExerciseWeightsKg([]);
        startedAtRef.current = null;
        await saveActiveSession(null);
        return;
      }

      const end = Date.now();
      const startMs = new Date(startedAtRef.current).getTime();
      const durationSec = Math.max(0, Math.round((end - startMs) / 1000));
      const volume = computeSessionVolume(workout, sessionSetsDone, exerciseWeightsKg);
      const dateStr = getTodayDateStr();

      await appendSessionLog({
        date: dateStr,
        workoutId: workout.id,
        workoutName: workout.name,
        outcome,
        durationSec,
        volume,
      });

      if (outcome === 'abandoned') {
        void sendBehaviorNotification('missed_gym', { todayStr: dateStr });
      }

      const adjSnap = await loadWorkoutAdjustments();
      const nextAdj = applyOutcomeToAdjustment(adjSnap[workout.id], outcome);
      const adjMap = { ...adjSnap, [workout.id]: nextAdj };
      setAdjustments(adjMap);
      await saveWorkoutAdjustments(adjMap);

      if (outcome === 'completed') {
        const now = new Date().toISOString();
        const perfNext = { ...(await loadExercisePerformances()) };
        const previousCompleted = sessionLogs
          .filter((log) => log.workoutId === workout.id && log.outcome === 'completed')
          .slice(-1)[0];
        let newPrCount = 0;
        for (let i = 0; i < workout.exercises.length; i++) {
          const key = gymExerciseKey(workout.id, i);
          const ex = workout.exercises[i]!;
          const repsVal = parseRepsForVolume(ex.reps);
          const w = exerciseWeightsKg[i];
          const prev = perfNext[key];
          const lastWeight = w ?? prev?.lastWeight ?? null;
          const lastReps = repsVal;
          const bestWeight =
            w != null && w > 0
              ? Math.max(prev?.bestWeight ?? 0, w)
              : (prev?.bestWeight ?? null);
          const bestReps = Math.max(prev?.bestReps ?? 0, repsVal);
          if ((w != null && w > 0 && bestWeight != null && bestWeight > (prev?.bestWeight ?? 0)) || bestReps > (prev?.bestReps ?? 0)) {
            newPrCount += 1;
          }
          perfNext[key] = {
            lastWeight,
            lastReps,
            bestWeight: bestWeight && bestWeight > 0 ? bestWeight : null,
            bestReps: bestReps > 0 ? bestReps : null,
            lastUpdated: now,
          };
        }
        setPerformances(perfNext);
        await saveExercisePerformances(perfNext);
        await incrementCompletedWorkoutsCount();
        setLastSessionSummary({
          workoutId: workout.id,
          workoutName: workout.name,
          outcome,
          durationSec,
          volume,
          newPrCount,
          beatLastTime: previousCompleted ? volume > previousCompleted.volume : false,
          completedAt: now,
        });
      } else {
        setLastSessionSummary({
          workoutId: workout.id,
          workoutName: workout.name,
          outcome,
          durationSec,
          volume,
          newPrCount: 0,
          beatLastTime: false,
          completedAt: new Date().toISOString(),
        });
      }

      setActiveWorkoutSession(null);
      setSessionExerciseCompleted([]);
      setSessionSetsDone([]);
      setExerciseWeightsKg([]);
      startedAtRef.current = null;
      await saveActiveSession(null);
      await refreshLogs();
    },
    [activeWorkoutSession, sessionSetsDone, exerciseWeightsKg, refreshLogs, sessionLogs]
  );

  const value = useMemo<GymOsContextValue>(
    () => ({
      ready,
      performances,
      adjustments,
      sessionLogs,
      lastSessionSummary,
      activeWorkoutSession,
      sessionExerciseCompleted,
      sessionSetsDone,
      exerciseWeightsKg,
      getEffectiveWorkout,
      startWorkout,
      setSessionExerciseCompleted,
      setSessionSetsDone,
      setExerciseWeightsKg,
      endWorkout,
      refreshLogs,
    }),
    [
      ready,
      performances,
      adjustments,
      sessionLogs,
      lastSessionSummary,
      activeWorkoutSession,
      sessionExerciseCompleted,
      sessionSetsDone,
      exerciseWeightsKg,
      getEffectiveWorkout,
      startWorkout,
      endWorkout,
      refreshLogs,
    ]
  );

  return <GymOsContext.Provider value={value}>{children}</GymOsContext.Provider>;
}

export function useGymOs(): GymOsContextValue {
  const ctx = useContext(GymOsContext);
  if (!ctx) {
    throw new Error('useGymOs must be used within GymOsProvider');
  }
  return ctx;
}

/** Safe for screens that may render outside provider during tests. */
export function useGymOsOptional(): GymOsContextValue | null {
  return useContext(GymOsContext);
}
