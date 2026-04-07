import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { CustomStudySet } from '@/features/student/types/studyContent';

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
  return typeof o.createdAt === 'string' && typeof o.updatedAt === 'string';
}

export async function loadCustomStudySets(): Promise<CustomStudySet[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.studyContentCustom);
  if (raw == null) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSet);
  } catch {
    return [];
  }
}

export async function saveCustomStudySets(items: CustomStudySet[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.studyContentCustom, JSON.stringify(items));
}

