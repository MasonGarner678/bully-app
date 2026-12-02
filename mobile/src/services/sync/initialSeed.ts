/**
 * One-time upload of this device's local data for the signed-in user.
 * Runs after ensureSession(); until it succeeds, storage modules stay local-only
 * (see remoteReady.ts). Safe to call on every launch: it no-ops once seeded.
 */

import { pushLocalToRemote as pushFinance } from '@/features/finance/services/financeStorage';
import { pushLocalToRemote as pushGymOs } from '@/features/gym/services/gymOsStorage';
import { pushLocalToRemote as pushGymProgress } from '@/features/gym/services/gymProgressStorage';
import { pushLocalToRemote as pushStreak } from '@/features/streaks/services/streakStorage';
import { pushLocalToRemote as pushDeadlines } from '@/features/student/services/deadlineStorage';
import { pushLocalToRemote as pushStudyContent } from '@/features/student/services/studyContentStorage';
import { pushLocalToRemote as pushStudyProgress } from '@/features/student/services/studyProgressStorage';
import { getSessionUserId } from '@/services/auth/session';
import { isRemoteReady, markRemoteSeeded } from '@/services/sync/remoteReady';
import { logger } from '@/shared/services/logger';

type Seeder = { name: string; push: () => Promise<void> };

// One entry per storage module that syncs with Supabase; each uploads that module's local state.
// Seeders that insert rows (gymOs logs, deadlines, study sessions) skip rows already on the
// server, so a retry after a partial failure doesn't duplicate.
const SEEDERS: Seeder[] = [
  { name: 'streakStorage', push: pushStreak },
  { name: 'financeStorage', push: pushFinance },
  { name: 'gymOsStorage', push: pushGymOs },
  { name: 'gymProgressStorage', push: pushGymProgress },
  { name: 'deadlineStorage', push: pushDeadlines },
  { name: 'studyContentStorage', push: pushStudyContent },
  { name: 'studyProgressStorage', push: pushStudyProgress },
];

let running: Promise<boolean> | null = null;

/** Returns true when the device is (now) seeded for the current user. */
export function runInitialSeed(): Promise<boolean> {
  if (!running) {
    running = (async () => {
      const userId = await getSessionUserId();
      if (!userId) return false;
      if (await isRemoteReady()) return true;

      for (const seeder of SEEDERS) {
        try {
          await seeder.push();
        } catch (error) {
          // Stay local-only; we'll retry on next launch.
          logger.warn(`initialSeed.${seeder.name}`, error);
          return false;
        }
      }
      await markRemoteSeeded(userId);
      logger.info('initialSeed.done');
      return true;
    })().finally(() => {
      running = null;
    });
  }
  return running;
}
