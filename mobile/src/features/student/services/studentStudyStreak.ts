import type { StudySessionsMap } from '@/features/student/services/studyProgressStorage';

function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function formatYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Consecutive calendar days ending at `endStr` where the user logged ≥1 session. */
export function consecutiveStudyDaysEndingAt(map: StudySessionsMap, endStr: string): number {
  let n = 0;
  const d = parseYmd(endStr);
  for (let i = 0; i < 400; i++) {
    const key = formatYmd(d);
    if ((map[key]?.sessions ?? 0) > 0) {
      n++;
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return n;
}

/** Longest run of consecutive calendar days with ≥1 session. */
export function longestStudyStreakDays(map: StudySessionsMap): number {
  const keys = Object.keys(map)
    .filter((k) => (map[k]?.sessions ?? 0) > 0)
    .sort();
  if (keys.length === 0) return 0;
  let best = 1;
  let run = 1;
  const dayMs = 86400000;
  for (let i = 1; i < keys.length; i++) {
    const prev = parseYmd(keys[i - 1]!);
    const cur = parseYmd(keys[i]!);
    if (cur.getTime() - prev.getTime() === dayMs) {
      run++;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }
  return best;
}

export function sessionsInRollingDays(map: StudySessionsMap, endStr: string, dayCount: number): number {
  const end = parseYmd(endStr);
  let sum = 0;
  for (let i = 0; i < dayCount; i++) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const key = formatYmd(d);
    sum += map[key]?.sessions ?? 0;
  }
  return sum;
}
