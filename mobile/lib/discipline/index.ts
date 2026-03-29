export type {
  DisciplineDayMeta,
  DisciplineStateV1,
  DisciplineScoreInputs,
  DisciplineScoreResult,
} from '@/lib/discipline/types';
export { DEFAULT_DISCIPLINE_STATE, SCORE_MODES_FOR_CHECKLIST } from '@/lib/discipline/types';
export {
  getDisciplineState,
  setDisciplineState,
  hasGlobalCheckInForDate,
  recordGlobalCheckIn,
  recordGymExerciseCheckoff,
  recordWorkoutOutcome,
  cacheScoreForDate,
  weeklyAverageFromScores,
  scoreSeriesLastDays,
} from '@/lib/discipline/persistence';
export { loadDisciplineScoreInputs } from '@/lib/discipline/loadInputs';
export { computeDisciplineScore, statusLabelForScore } from '@/lib/discipline/engine';
