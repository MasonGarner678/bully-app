/**
 * Mode configuration and types.
 * Life areas the user can focus on (Gym, Money, School, etc.).
 */

export type ModeId = 'gym' | 'money' | 'school' | 'discipline' | 'confidence';

export interface Mode {
  id: ModeId;
  title: string;
  shortDescription: string;
  description: string;
  icon: string;
  color: string;
  /** Primary accent (icons, buttons, header). Falls back to color if omitted. */
  primaryColor?: string;
  /** Secondary accent (gradients, highlights). Falls back to primaryColor or color. */
  secondaryColor?: string;
  sampleGoals: string[];
}

export const MODES: Mode[] = [
  {
    id: 'gym',
    title: 'Gym',
    shortDescription: 'Fitness & strength',
    description: 'Track workouts, consistency, and strength goals. No excuses.',
    icon: 'fitness',
    color: '#ef4444',
    primaryColor: '#EF4444',
    secondaryColor: '#F97316',
    sampleGoals: ['Hit the gym', 'Complete 3 sets', '10k steps'],
  },
  {
    id: 'money',
    title: 'Money',
    shortDescription: 'Budget & finances',
    description: 'Stay on budget, save, and kill bad spending habits.',
    icon: 'attach-money',
    color: '#22c55e',
    primaryColor: '#14532D',
    secondaryColor: '#22C55E',
    sampleGoals: ['Log expenses', 'No unnecessary spend', 'Review budget'],
  },
  {
    id: 'school',
    title: 'School',
    shortDescription: 'Study & productivity',
    description: 'Get the grades. Put in the hours. No cramming excuses.',
    icon: 'school',
    color: '#3b82f6',
    primaryColor: '#1E3A8A',
    secondaryColor: '#3B82F6',
    sampleGoals: ['2 hours deep work', 'Complete assignment', 'Review notes'],
  },
  {
    id: 'discipline',
    title: 'Discipline',
    shortDescription: 'Habits & routine',
    description: "Build habits that stick. Break the ones that don't serve you.",
    icon: 'schedule',
    color: '#a855f7',
    sampleGoals: ['Wake by 6am', 'No phone first hour', 'Evening review'],
  },
  {
    id: 'confidence',
    title: 'Confidence',
    shortDescription: 'Mindset & growth',
    description: 'Show up. Speak up. Stop doubting yourself.',
    icon: 'psychology',
    color: '#eab308',
    sampleGoals: ['One uncomfortable conversation', 'Journal', 'Gratitude list'],
  },
];

export function getModeById(id: ModeId): Mode | undefined {
  return MODES.find((m) => m.id === id);
}
