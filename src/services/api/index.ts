/**
 * Supabase API service — aggregates all API modules
 */

export {
  createUser,
  getUserProfile,
  getUserModes,
  activateMode,
  updateUserProfile,
} from './userApi';

export { logWorkout, getWorkoutsByDateRange } from './workoutApi';
export { logStudySession, getStudySessionsByDateRange } from './studyApi';
export { logFinanceEntry, getFinanceLogsByDateRange } from './financeApi';
export { getStreak, updateStreak, resetStreak } from './streakApi';
export { getRandomInsult, logInsultNotification } from './insultApi';
export { checkSubscriptionStatus, setSubscriptionStatus } from './subscriptionApi';
