/**
 * Suggested study methods by category. Mirrors Gym's Suggested Workouts pattern.
 */

export type StudyMethodCategory =
  | 'deep_work'
  | 'pomodoro'
  | 'review'
  | 'writing'
  | 'exam_prep'
  | 'custom';

export interface StudyMethodTimerConfig {
  workMinutes: number;
  breakMinutes: number;
}

export interface StudyMethod {
  id: string;
  name: string;
  description: string;
  category: StudyMethodCategory;
  /** When set, Study Planner shows timer with these defaults */
  timerConfig?: StudyMethodTimerConfig;
}

export const STUDY_METHOD_CATEGORIES: { id: StudyMethodCategory; label: string }[] = [
  { id: 'deep_work', label: 'Deep Work' },
  { id: 'pomodoro', label: 'Pomodoro' },
  { id: 'review', label: 'Review' },
  { id: 'writing', label: 'Writing' },
  { id: 'exam_prep', label: 'Exam Prep' },
  { id: 'custom', label: 'Custom' },
];

export const STUDY_METHODS: StudyMethod[] = [
  // Pomodoro
  {
    id: 'pomodoro_classic',
    name: 'Classic 25/5',
    description: '25 min focus, 5 min break. The standard.',
    category: 'pomodoro',
    timerConfig: { workMinutes: 25, breakMinutes: 5 },
  },
  {
    id: 'pomodoro_extended',
    name: 'Extended 50/10',
    description: 'Longer blocks for flow state.',
    category: 'pomodoro',
    timerConfig: { workMinutes: 50, breakMinutes: 10 },
  },
  {
    id: 'pomodoro_sprint',
    name: 'Sprint Focus 15/3',
    description: 'Short bursts. Good for quick wins.',
    category: 'pomodoro',
    timerConfig: { workMinutes: 15, breakMinutes: 3 },
  },
  {
    id: 'pomodoro_heavy',
    name: 'Heavy Work Block 90/20',
    description: 'Deep dive. One big block.',
    category: 'pomodoro',
    timerConfig: { workMinutes: 90, breakMinutes: 20 },
  },
  // Deep Work
  {
    id: 'deep_2hr',
    name: '2-Hour Deep Focus',
    description: 'No distractions. One outcome.',
    category: 'deep_work',
    timerConfig: { workMinutes: 120, breakMinutes: 15 },
  },
  {
    id: 'deep_no_phone',
    name: 'No-Phone Focus Block',
    description: 'Phone off. Timer on.',
    category: 'deep_work',
    timerConfig: { workMinutes: 45, breakMinutes: 10 },
  },
  {
    id: 'deep_thesis',
    name: 'Thesis Work Session',
    description: 'Writing or research. One chapter or section.',
    category: 'deep_work',
    timerConfig: { workMinutes: 90, breakMinutes: 20 },
  },
  {
    id: 'deep_reading',
    name: 'Reading + Notes Block',
    description: 'Read and summarize. Active reading.',
    category: 'deep_work',
    timerConfig: { workMinutes: 50, breakMinutes: 10 },
  },
  // Review
  {
    id: 'review_flashcard',
    name: 'Flashcard Review',
    description: 'Run through decks. Spaced repetition.',
    category: 'review',
    timerConfig: { workMinutes: 25, breakMinutes: 5 },
  },
  {
    id: 'review_notes',
    name: 'Notes Cleanup',
    description: 'Organize and condense notes.',
    category: 'review',
    timerConfig: { workMinutes: 30, breakMinutes: 5 },
  },
  {
    id: 'review_recall',
    name: 'Active Recall Session',
    description: 'Close the book. Recall from memory.',
    category: 'review',
    timerConfig: { workMinutes: 25, breakMinutes: 5 },
  },
  {
    id: 'review_mistakes',
    name: 'Mistake Review',
    description: 'Go over errors. Understand why.',
    category: 'review',
    timerConfig: { workMinutes: 30, breakMinutes: 5 },
  },
  // Writing
  {
    id: 'writing_draft',
    name: 'Essay Draft Session',
    description: 'Get words on the page. Edit later.',
    category: 'writing',
    timerConfig: { workMinutes: 45, breakMinutes: 10 },
  },
  {
    id: 'writing_revision',
    name: 'Revision Sprint',
    description: 'One pass: structure and clarity.',
    category: 'writing',
    timerConfig: { workMinutes: 30, breakMinutes: 5 },
  },
  {
    id: 'writing_outline',
    name: 'Outline Builder',
    description: 'Structure first. Then fill in.',
    category: 'writing',
    timerConfig: { workMinutes: 25, breakMinutes: 5 },
  },
  {
    id: 'writing_citations',
    name: 'Citation Cleanup',
    description: 'Format refs. Check consistency.',
    category: 'writing',
    timerConfig: { workMinutes: 20, breakMinutes: 5 },
  },
  // Exam Prep
  {
    id: 'exam_practice',
    name: 'Practice Test Session',
    description: 'Timed. No peeking. Then review.',
    category: 'exam_prep',
    timerConfig: { workMinutes: 60, breakMinutes: 15 },
  },
  {
    id: 'exam_recall',
    name: 'Recall Drill',
    description: 'Test yourself. No notes.',
    category: 'exam_prep',
    timerConfig: { workMinutes: 25, breakMinutes: 5 },
  },
  {
    id: 'exam_timed',
    name: 'Timed Review Block',
    description: 'Review under time pressure.',
    category: 'exam_prep',
    timerConfig: { workMinutes: 45, breakMinutes: 10 },
  },
  {
    id: 'exam_weak',
    name: 'Weak Spot Review',
    description: 'Focus on what you get wrong.',
    category: 'exam_prep',
    timerConfig: { workMinutes: 30, breakMinutes: 5 },
  },
];

export function getStudyMethodsByCategory(
  category: StudyMethodCategory
): StudyMethod[] {
  if (category === 'custom') return [];
  return STUDY_METHODS.filter((m) => m.category === category);
}

export function getStudyMethodById(id: string | null): StudyMethod | null {
  if (!id) return null;
  return STUDY_METHODS.find((m) => m.id === id) ?? null;
}
