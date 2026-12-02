import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { CustomStudySet } from '@/features/student/types/studyContent';
import {
  loadCustomStudySetsRemote,
  saveCustomStudySetsRemote,
} from '@/services/data/studentService';
import { logger } from '@/shared/services/logger';

function isValidSet(x: unknown): x is CustomStudySet {
  if (!x || typeof x !== 'object') return false;
  const o = x as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.title !== 'string') return false;
  if (
    o.mode !== 'flashcards' &&
    o.mode !== 'quiz' &&
    o.mode !== 'guide' &&
    o.mode !== 'custom'
  ) {
    return false;
  }
  if (typeof o.createdAt !== 'string' || typeof o.updatedAt !== 'string') return false;
  const masteryOk =
    o.masteryLevel === undefined ||
    (typeof o.masteryLevel === 'string' &&
      ['not_started', 'in_progress', 'reviewed', 'strong'].includes(o.masteryLevel as string));
  if (!masteryOk) return false;
  if (o.lastStudiedAt !== undefined && typeof o.lastStudiedAt !== 'string') return false;
  if (o.sessionCount !== undefined && (typeof o.sessionCount !== 'number' || o.sessionCount < 0)) {
    return false;
  }
  return true;
}

export async function loadCustomStudySets(): Promise<CustomStudySet[]> {
  try {
    const remote = await loadCustomStudySetsRemote();
    await AsyncStorage.setItem(STORAGE_KEYS.studyContentCustom, JSON.stringify(remote));
    return remote;
  } catch (error) {
    logger.warn('studyContentStorage.loadCustomStudySets', error);
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.studyContentCustom);
    if (raw == null) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidSet);
    } catch (err) {
      logger.debug('studyContentStorage.loadCustomStudySets.parseCache', err);
      return [];
    }
  }
}

export async function saveCustomStudySets(items: CustomStudySet[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.studyContentCustom, JSON.stringify(items));
  try {
    await saveCustomStudySetsRemote(items);
  } catch (error) {
    logger.warn('studyContentStorage.saveCustomStudySets', error);
    // local cache remains available offline
  }
}

