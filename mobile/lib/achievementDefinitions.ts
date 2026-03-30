/**
 * Single source of truth for sticker & trophy catalog.
 */

import type { StickerDefinition, TrophyDefinition } from '@/lib/achievementTypes';

export const STICKER_DEFINITIONS = [
  // Total tasks
  {
    id: 'st-tasks-10',
    kind: 'sticker',
    title: 'First reps',
    subtitle: '10 tasks',
    criteria: 'Complete 10 tasks (all time).',
    category: 'tasks',
    emoji: '✓',
    sort: 10,
    minTotalTasks: 10,
  },
  {
    id: 'st-tasks-25',
    kind: 'sticker',
    title: 'Building habit',
    subtitle: '25 tasks',
    criteria: 'Complete 25 tasks (all time).',
    category: 'tasks',
    emoji: '🔥',
    sort: 20,
    minTotalTasks: 25,
  },
  {
    id: 'st-tasks-50',
    kind: 'sticker',
    title: 'Half century',
    subtitle: '50 tasks',
    criteria: 'Complete 50 tasks (all time).',
    category: 'tasks',
    emoji: '50',
    sort: 30,
    minTotalTasks: 50,
  },
  {
    id: 'st-tasks-100',
    kind: 'sticker',
    title: 'Triple digits',
    subtitle: '100 tasks',
    criteria: 'Complete 100 tasks (all time).',
    category: 'tasks',
    emoji: '💯',
    sort: 40,
    minTotalTasks: 100,
  },
  {
    id: 'st-tasks-250',
    kind: 'sticker',
    title: 'Volume club',
    subtitle: '250 tasks',
    criteria: 'Complete 250 tasks (all time).',
    category: 'tasks',
    emoji: '📈',
    sort: 50,
    minTotalTasks: 250,
  },
  {
    id: 'st-tasks-500',
    kind: 'sticker',
    title: 'Machine',
    subtitle: '500 tasks',
    criteria: 'Complete 500 tasks (all time).',
    category: 'tasks',
    emoji: '⚡',
    sort: 60,
    minTotalTasks: 500,
  },
  // Streak (longest ever)
  {
    id: 'st-streak-3',
    kind: 'sticker',
    title: 'On the board',
    subtitle: '3-day streak',
    criteria: 'Hit a 3-day completion streak.',
    category: 'streak',
    emoji: '3️⃣',
    sort: 110,
    minStreakLongest: 3,
  },
  {
    id: 'st-streak-7',
    kind: 'sticker',
    title: 'One week strong',
    subtitle: '7-day streak',
    criteria: 'Hit a 7-day completion streak.',
    category: 'streak',
    emoji: '📅',
    sort: 120,
    minStreakLongest: 7,
  },
  {
    id: 'st-streak-10',
    kind: 'sticker',
    title: 'Double digits',
    subtitle: '10-day streak',
    criteria: 'Hit a 10-day completion streak.',
    category: 'streak',
    emoji: '🔟',
    sort: 130,
    minStreakLongest: 10,
  },
  {
    id: 'st-streak-20',
    kind: 'sticker',
    title: 'Momentum',
    subtitle: '20-day streak',
    criteria: 'Hit a 20-day completion streak.',
    category: 'streak',
    emoji: '🚀',
    sort: 140,
    minStreakLongest: 20,
  },
  {
    id: 'st-streak-30',
    kind: 'sticker',
    title: 'Monthly disciple',
    subtitle: '30-day streak',
    criteria: 'Hit a 30-day completion streak.',
    category: 'streak',
    emoji: '🏅',
    sort: 150,
    minStreakLongest: 30,
  },
  {
    id: 'st-streak-60',
    kind: 'sticker',
    title: 'Two months',
    subtitle: '60-day streak',
    criteria: 'Hit a 60-day completion streak.',
    category: 'streak',
    emoji: '💎',
    sort: 160,
    minStreakLongest: 60,
  },
  {
    id: 'st-streak-90',
    kind: 'sticker',
    title: 'Quarter year',
    subtitle: '90-day streak',
    criteria: 'Hit a 90-day completion streak.',
    category: 'streak',
    emoji: '🌟',
    sort: 170,
    minStreakLongest: 90,
  },
  {
    id: 'st-streak-180',
    kind: 'sticker',
    title: 'Half year',
    subtitle: '180-day streak',
    criteria: 'Hit a 180-day completion streak.',
    category: 'streak',
    emoji: '👑',
    sort: 180,
    minStreakLongest: 180,
  },
  {
    id: 'st-streak-365',
    kind: 'sticker',
    title: 'Full orbit',
    subtitle: '365-day streak',
    criteria: 'Hit a 365-day completion streak.',
    category: 'streak',
    emoji: '🛰️',
    sort: 190,
    minStreakLongest: 365,
  },
  // Mode-specific
  {
    id: 'st-mode-gym-10',
    kind: 'sticker',
    title: 'Gym regular',
    subtitle: '10 gym tasks',
    criteria: 'Complete 10 gym-mode tasks (all time).',
    category: 'mode_gym',
    emoji: '🏋️',
    sort: 210,
    minModeTasks: { mode: 'gym', count: 10 },
  },
  {
    id: 'st-mode-school-10',
    kind: 'sticker',
    title: 'Study grinder',
    subtitle: '10 study tasks',
    criteria: 'Complete 10 school-mode tasks (all time).',
    category: 'mode_school',
    emoji: '📚',
    sort: 220,
    minModeTasks: { mode: 'school', count: 10 },
  },
  {
    id: 'st-mode-money-10',
    kind: 'sticker',
    title: 'Money sharp',
    subtitle: '10 finance tasks',
    criteria: 'Complete 10 money-mode tasks (all time).',
    category: 'mode_money',
    emoji: '💵',
    sort: 230,
    minModeTasks: { mode: 'money', count: 10 },
  },
  // Extra task milestones
  ...(
    [
      [15, 300],
      [35, 310],
      [75, 320],
      [150, 330],
      [300, 340],
      [400, 350],
      [600, 360],
      [750, 370],
      [1000, 380],
    ] as const
  ).map(([n, sort]) => ({
    id: `st-tasks-${n}`,
    kind: 'sticker' as const,
    title: `${n} club`,
    subtitle: `${n} tasks`,
    criteria: `Complete ${n} tasks (all time).`,
    category: 'tasks' as const,
    emoji: '🎯',
    sort,
    minTotalTasks: n,
  })),
  // Extra streak
  ...(
    [
      [14, 400],
      [45, 410],
      [120, 420],
      [270, 430],
    ] as const
  ).map(([n, sort]) => ({
    id: `st-streak-${n}`,
    kind: 'sticker' as const,
    title: `${n}-day peak`,
    subtitle: `${n}-day streak`,
    criteria: `Hit a ${n}-day completion streak.`,
    category: 'streak' as const,
    emoji: '⛓️',
    sort,
    minStreakLongest: n,
  })),
  // Mode depth
  ...(['gym', 'school', 'money'] as const).flatMap((mode, mi) => {
    const cat =
      mode === 'gym' ? ('mode_gym' as const) : mode === 'school' ? ('mode_school' as const) : ('mode_money' as const);
    const emoji = mode === 'gym' ? '🏋️' : mode === 'school' ? '📖' : '💰';
    return (
      [
        [25, 500 + mi * 20 + 1],
        [50, 500 + mi * 20 + 2],
      ] as const
    ).map(([n, sort]) => ({
      id: `st-mode-${mode}-${n}`,
      kind: 'sticker' as const,
      title: `${mode} ×${n}`,
      subtitle: `${n} ${mode} tasks`,
      criteria: `Complete ${n} ${mode}-mode tasks (all time).`,
      category: cat,
      emoji,
      sort,
      minModeTasks: { mode, count: n },
    }));
  }),
  // Check-ins (global daily check-in)
  ...(
    [
      [1, 600],
      [3, 605],
      [5, 610],
      [7, 615],
      [14, 620],
      [30, 625],
      [45, 630],
      [60, 635],
      [90, 640],
    ] as const
  ).map(([n, sort]) => ({
    id: `st-checkin-${n}`,
    kind: 'sticker' as const,
    title: n === 1 ? 'Checked in' : `${n} check-ins`,
    subtitle: `${n} day${n === 1 ? '' : 's'} checked in`,
    criteria: `Complete ${n} global check-in${n === 1 ? '' : 's'}.`,
    category: 'checkins' as const,
    emoji: '📣',
    sort,
    minCheckIns: n,
  })),
  // Discipline score peaks (best single day)
  ...(
    [
      [30, 700],
      [45, 705],
      [55, 710],
      [65, 715],
      [75, 720],
      [85, 725],
      [92, 730],
      [98, 735],
    ] as const
  ).map(([n, sort]) => ({
    id: `st-disc-peak-${n}`,
    kind: 'sticker' as const,
    title: `Score ${n}+`,
    subtitle: `${n}+ discipline`,
    criteria: `Reach a ${n}+ discipline score on any day.`,
    category: 'discipline_peak' as const,
    emoji: '🧠',
    sort,
    minDisciplinePeak: n,
  })),
].sort((a, b) => a.sort - b.sort) as StickerDefinition[];

export const TROPHY_DEFINITIONS = [
  {
    id: 'tr-bronze',
    kind: 'trophy',
    title: 'Bronze',
    criteria: 'Unlock any 5 stickers.',
    tier: 'bronze',
    sort: 10,
    minStickersUnlocked: 5,
  },
  {
    id: 'tr-silver',
    kind: 'trophy',
    title: 'Silver',
    criteria: 'Unlock any 12 stickers.',
    tier: 'silver',
    sort: 20,
    minStickersUnlocked: 12,
  },
  {
    id: 'tr-gold',
    kind: 'trophy',
    title: 'Gold',
    criteria: 'Unlock any 20 stickers.',
    tier: 'gold',
    sort: 30,
    minStickersUnlocked: 20,
  },
  {
    id: 'tr-platinum',
    kind: 'trophy',
    title: 'Platinum',
    criteria: 'Unlock any 30 stickers.',
    tier: 'platinum',
    sort: 40,
    minStickersUnlocked: 30,
  },
  {
    id: 'tr-legendary',
    kind: 'trophy',
    title: 'Legendary',
    criteria: 'Unlock any 50 stickers.',
    tier: 'legendary',
    sort: 50,
    minStickersUnlocked: 50,
  },
  {
    id: 'tr-iron',
    kind: 'trophy',
    title: 'Iron month',
    criteria: 'Reach a 30-day longest streak and 100 total tasks.',
    tier: 'special',
    sort: 60,
    requiresLongestStreak: 30,
    requiresTotalTasks: 100,
  },
  {
    id: 'tr-triad',
    kind: 'trophy',
    title: 'Triple threat',
    criteria: 'Complete at least 10 tasks in Gym, School, and Money modes.',
    tier: 'special',
    sort: 70,
    requiresMinPerMode: 10,
  },
  {
    id: 'tr-polyglot',
    kind: 'trophy',
    title: 'All-rounder',
    criteria: 'Complete at least one task in Gym, School, and Money modes.',
    tier: 'special',
    sort: 80,
    requiresTriMode: true,
  },
].sort((a, b) => a.sort - b.sort) as TrophyDefinition[];

const STICKER_BY_ID = new Map(STICKER_DEFINITIONS.map((s) => [s.id, s]));
const TROPHY_BY_ID = new Map(TROPHY_DEFINITIONS.map((t) => [t.id, t]));

export function getStickerDefinition(id: string): StickerDefinition | undefined {
  return STICKER_BY_ID.get(id);
}

export function getTrophyDefinition(id: string): TrophyDefinition | undefined {
  return TROPHY_BY_ID.get(id);
}

export function getAchievementLabel(id: string): string {
  return getStickerDefinition(id)?.title ?? getTrophyDefinition(id)?.title ?? 'Achievement';
}
