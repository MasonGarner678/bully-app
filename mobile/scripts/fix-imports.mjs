/**
 * One-shot codemod: map legacy @/ paths to feature-first src/ layout.
 * Run: node scripts/fix-imports.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

/** Order: longest match first */
const REPLACEMENTS = [
  ['@/components/discipline/DisciplineScoreWeekBars', '@/features/streaks/components/DisciplineScoreWeekBars'],
  ['@/components/discipline/DisciplineScoreStrip', '@/features/streaks/components/DisciplineScoreStrip'],
  ['@/components/achievements/AchievementUnlockToast', '@/features/streaks/components/AchievementUnlockToast'],
  ['@/components/ui/WeeklyPlanner', '@/features/gym/components/WeeklyPlanner'],
  ['@/components/ui/StudyCalendar', '@/features/student/components/StudyCalendar'],
  ['@/components/ui/CollapsibleChecklist', '@/features/dashboard/components/CollapsibleChecklist'],
  ['@/components/ui/ModeAccentCard', '@/features/dashboard/components/ModeAccentCard'],
  ['@/components/ui/ProgressBar', '@/shared/ui/primitives/ProgressBar'],
  ['@/components/ui/ProgressRing', '@/shared/ui/primitives/ProgressRing'],
  ['@/components/ui/icon-symbol', '@/shared/ui/primitives/icon-symbol'],
  ['@/components/buttons', '@/shared/ui/buttons'],
  ['@/components/cards', '@/shared/ui/cards'],
  ['@/components/haptic-tab', '@/shared/ui/haptic-tab'],
  ['@/components/onboarding-step-dots', '@/features/auth/components/onboarding-step-dots'],
  ['@/components/onboarding-guard', '@/features/auth/components/onboarding-guard'],
  ['@/components/mode/GymDashboardSection', '@/features/gym/components/GymDashboardSection'],
  ['@/components/mode/StudentDashboardSection', '@/features/student/components/StudentDashboardSection'],
  ['@/components/mode/studentDashboardStyles', '@/features/student/components/studentDashboardStyles'],
  ['@/components/hero/HomeHeroBand', '@/features/dashboard/components/hero/HomeHeroBand'],
  ['@/components/hero/MoneyHeroStreakStrip', '@/features/dashboard/components/hero/MoneyHeroStreakStrip'],
  ['@/components/hero/CompactHeroStreaks', '@/features/dashboard/components/hero/CompactHeroStreaks'],
  ['@/components/finance', '@/features/finance/components'],
  ['@/components/gym/ExerciseLibraryThumbnail', '@/features/gym/components/ExerciseLibraryThumbnail'],
  ['@/contexts/AppearanceContext', '@/shared/contexts/AppearanceContext'],
  ['@/contexts/AchievementContext', '@/features/streaks/contexts/AchievementContext'],
  ['@/hooks/useFinance', '@/features/finance/hooks/useFinance'],
  ['@/hooks/useShoppingList', '@/features/finance/hooks/useShoppingList'],
  ['@/hooks/useStreak', '@/features/streaks/hooks/useStreak'],
  ['@/hooks/useStudyProgress', '@/features/student/hooks/useStudyProgress'],
  ['@/hooks/useStudyContent', '@/features/student/hooks/useStudyContent'],
  ['@/hooks/useDeadlines', '@/features/student/hooks/useDeadlines'],
  ['@/hooks/usePomodoroTimer', '@/features/student/hooks/usePomodoroTimer'],
  ['@/hooks/useDisciplineScore', '@/features/streaks/hooks/useDisciplineScore'],
  ['@/hooks/useTodayTasks', '@/features/dashboard/hooks/useTodayTasks'],
  ['@/hooks/useStoredPreferences', '@/features/auth/hooks/useStoredPreferences'],
  ['@/hooks/use-color-scheme.web', '@/shared/hooks/use-color-scheme.web'],
  ['@/hooks/use-color-scheme', '@/shared/hooks/use-color-scheme'],
  ['@/hooks/use-theme-color', '@/shared/hooks/use-theme-color'],
  ['@/lib/discipline/types', '@/features/streaks/services/discipline/types'],
  ['@/lib/discipline/persistence', '@/features/streaks/services/discipline/persistence'],
  ['@/lib/discipline', '@/features/streaks/services/discipline'],
  ['@/lib/taskStorage', '@/features/dashboard/services/taskStorage'],
  ['@/lib/studyContentStorage', '@/features/student/services/studyContentStorage'],
  ['@/lib/deadlineStorage', '@/features/student/services/deadlineStorage'],
  ['@/lib/studyProgressStorage', '@/features/student/services/studyProgressStorage'],
  ['@/lib/financeStorage', '@/features/finance/services/financeStorage'],
  ['@/lib/financeMetrics', '@/features/finance/services/financeMetrics'],
  ['@/lib/financeInsights', '@/features/finance/services/financeInsights'],
  ['@/lib/financePace', '@/features/finance/services/financePace'],
  ['@/lib/shoppingListStorage', '@/features/finance/services/shoppingListStorage'],
  ['@/lib/shoppingListCoaching', '@/features/finance/services/shoppingListCoaching'],
  ['@/lib/shoppingListSort', '@/features/finance/services/shoppingListSort'],
  ['@/lib/gymCustomWorkoutBridge', '@/features/gym/services/gymCustomWorkoutBridge'],
  ['@/lib/gymExerciseSearch', '@/features/gym/services/gymExerciseSearch'],
  ['@/lib/streakStorage', '@/features/streaks/services/streakStorage'],
  ['@/lib/achievementDefinitions', '@/features/streaks/services/achievementDefinitions'],
  ['@/lib/achievementUiState', '@/features/streaks/services/achievementUiState'],
  ['@/lib/achievementEvents', '@/features/streaks/services/achievementEvents'],
  ['@/lib/achievementSync', '@/features/streaks/services/achievementSync'],
  ['@/lib/achievementStorage', '@/features/streaks/services/achievementStorage'],
  ['@/lib/achievementEngine', '@/features/streaks/services/achievementEngine'],
  ['@/lib/achievementMetrics', '@/features/streaks/services/achievementMetrics'],
  ['@/lib/achievementTypes', '@/features/streaks/services/achievementTypes'],
  ['@/lib/storage', '@/shared/services/storage'],
  ['@/lib/theme', '@/shared/theme/theme'],
  ['@/lib/utils', '@/shared/utils/utils'],
  ['@/lib/appearancePalette', '@/shared/theme/appearancePalette'],
  ['@/lib/cardElevation', '@/shared/theme/cardElevation'],
  ['@/lib/colorUtils', '@/shared/theme/colorUtils'],
  ['@/lib/heroGradient', '@/shared/theme/heroGradient'],
  ['@/lib/bullyEngine', '@/shared/services/bullyEngine'],
  ['@/lib/semanticSurfaces', '@/shared/theme/semanticSurfaces'],
  ['@/data/realityCheckMessages', '@/shared/data/realityCheckMessages'],
  ['@/data/financeCopy', '@/features/finance/data/financeCopy'],
  ['@/data/gymWorkouts', '@/features/gym/data/gymWorkouts'],
  ['@/data/gymExerciseLibrary', '@/features/gym/data/gymExerciseLibrary'],
  ['@/data/studyMethods', '@/features/student/data/studyMethods'],
  ['@/data/studyContentLibrary', '@/features/student/data/studyContentLibrary'],
  ['@/data/modes', '@/shared/data/modes'],
  ['@/data/mock', '@/shared/data/mock'],
  ['@/types/shoppingList', '@/features/finance/types/shoppingList'],
  ['@/types/studyContent', '@/features/student/types/studyContent'],
  ['@/types/finance', '@/features/finance/types/finance'],
  ['@/types/groupTypes', '@/shared/types/groupTypes'],
];

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'dist') continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(name)) out.push(p);
  }
  return out;
}

let changed = 0;
for (const file of walk(root)) {
  let s = fs.readFileSync(file, 'utf8');
  const orig = s;
  for (const [a, b] of REPLACEMENTS) {
    s = s.split(a).join(b);
  }
  if (s !== orig) {
    fs.writeFileSync(file, s);
    changed++;
  }
}
console.log('Updated files:', changed);
