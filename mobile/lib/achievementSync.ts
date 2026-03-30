import { collectAchievementMetrics } from '@/lib/achievementMetrics';
import { evaluateUnlockedStickerIds, evaluateUnlockedTrophyIds } from '@/lib/achievementEngine';
import { mergeEligibleUnlocks } from '@/lib/achievementStorage';
import { getAchievementLabel } from '@/lib/achievementDefinitions';

export async function runAchievementSync(): Promise<{ newIds: string[]; titles: string[] }> {
  const metrics = await collectAchievementMetrics();
  const stickerIds = evaluateUnlockedStickerIds(metrics);
  const trophyIds = evaluateUnlockedTrophyIds(metrics, stickerIds.size);
  const allEligible = [...stickerIds, ...trophyIds];
  const newIds = await mergeEligibleUnlocks(allEligible);
  const titles = newIds.map(getAchievementLabel);
  return { newIds, titles };
}
