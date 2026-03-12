export type GymWorkoutCategory = 'chest' | 'back' | 'legs' | 'shoulders' | 'cardio' | 'full_body' | 'recovery' | 'rest';

export interface GymExercise {
  name: string;
  sets: number;
  reps: number | string;
}

export interface GymWorkout {
  id: string;
  name: string;
  category: GymWorkoutCategory;
  focus: string;
  exercises: GymExercise[];
}

export interface WorkoutDayPlan {
  /** 0 (Sunday) – 6 (Saturday) */
  weekday: number;
  name: string;
  /** Default workout for this day. */
  defaultWorkoutId: string;
  /** Checklist template to seed gym tasks. */
  checklistTemplate: string[];
}

// Simple mock program for the week.
export const GYM_WORKOUTS: GymWorkout[] = [
  {
    id: 'chest_tris_1',
    name: 'Chest + Triceps Power',
    category: 'chest',
    focus: 'Pressing strength and triceps volume.',
    exercises: [
      { name: 'Barbell bench press', sets: 4, reps: 6 },
      { name: 'Incline dumbbell press', sets: 3, reps: 8 },
      { name: 'Cable fly', sets: 3, reps: 12 },
      { name: 'Triceps dips', sets: 3, reps: 10 },
      { name: 'Rope push-down', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'back_bis_1',
    name: 'Back + Biceps Pull',
    category: 'back',
    focus: 'Upper back thickness and arm pull strength.',
    exercises: [
      { name: 'Pull-ups or assisted pull-ups', sets: 4, reps: 'max' },
      { name: 'Bent-over row', sets: 3, reps: 8 },
      { name: 'Lat pulldown', sets: 3, reps: 10 },
      { name: 'Seated cable row', sets: 3, reps: 12 },
      { name: 'EZ-bar curl', sets: 3, reps: 10 },
    ],
  },
  {
    id: 'legs_1',
    name: 'Legs Strength Day',
    category: 'legs',
    focus: 'Heavy compounds plus hamstrings and quads.',
    exercises: [
      { name: 'Back squat', sets: 4, reps: 6 },
      { name: 'Romanian deadlift', sets: 3, reps: 8 },
      { name: 'Leg press', sets: 3, reps: 10 },
      { name: 'Walking lunge', sets: 3, reps: 12 },
      { name: 'Calf raises', sets: 3, reps: 15 },
    ],
  },
  {
    id: 'shoulders_cardio_1',
    name: 'Shoulders + Cardio Burner',
    category: 'shoulders',
    focus: 'Delts plus conditioning.',
    exercises: [
      { name: 'Overhead press', sets: 4, reps: 6 },
      { name: 'Lateral raises', sets: 3, reps: 12 },
      { name: 'Face pulls', sets: 3, reps: 15 },
      { name: 'Treadmill intervals', sets: 10, reps: '30s on / 30s off' },
    ],
  },
  {
    id: 'full_body_1',
    name: 'Full Body Circuit',
    category: 'full_body',
    focus: 'All-round strength and conditioning.',
    exercises: [
      { name: 'Goblet squat', sets: 3, reps: 12 },
      { name: 'Push-ups', sets: 3, reps: 12 },
      { name: 'Inverted row', sets: 3, reps: 10 },
      { name: 'Plank', sets: 3, reps: '45s' },
      { name: 'Bike or rower', sets: 1, reps: '10–15 min easy' },
    ],
  },
  {
    id: 'active_recovery_1',
    name: 'Active Recovery',
    category: 'recovery',
    focus: 'Move, don’t grind. Keep blood flowing.',
    exercises: [
      { name: '10–15 min easy walk', sets: 1, reps: 'continuous' },
      { name: 'Light mobility circuit', sets: 2, reps: 'full body' },
      { name: 'Breathing / stretch', sets: 1, reps: '5–10 min' },
    ],
  },
  {
    id: 'rest_day',
    name: 'Rest',
    category: 'rest',
    focus: 'Full recovery. No forced training.',
    exercises: [
      { name: 'No formal workout', sets: 0, reps: 0 },
    ],
  },
];

// Map weekdays to a plan.
export const WORKOUT_WEEK: WorkoutDayPlan[] = [
  {
    weekday: 0,
    name: 'Rest',
    defaultWorkoutId: 'rest_day',
    checklistTemplate: ['Full rest', 'Light walk if needed', 'Sleep 7–9 hours'],
  },
  {
    weekday: 1,
    name: 'Chest + Triceps',
    defaultWorkoutId: 'chest_tris_1',
    checklistTemplate: ['Warm up 5–10 minutes', 'Complete main presses', 'Finish accessory work', 'Optional cardio finisher'],
  },
  {
    weekday: 2,
    name: 'Back + Biceps',
    defaultWorkoutId: 'back_bis_1',
    checklistTemplate: ['Warm up 5–10 minutes', 'Hit main pulls', 'Finish accessory work', 'Easy cooldown'],
  },
  {
    weekday: 3,
    name: 'Legs',
    defaultWorkoutId: 'legs_1',
    checklistTemplate: ['Warm up hips/ankles', 'Heavy compound sets', 'Accessory legs work', 'Cool down'],
  },
  {
    weekday: 4,
    name: 'Shoulders + Cardio',
    defaultWorkoutId: 'shoulders_cardio_1',
    checklistTemplate: ['Warm shoulders', 'Main shoulder press', 'Accessory delts', 'Cardio intervals'],
  },
  {
    weekday: 5,
    name: 'Full Body',
    defaultWorkoutId: 'full_body_1',
    checklistTemplate: ['Full-body warm up', 'Complete all circuits', 'Log weights used', 'Short cooldown'],
  },
  {
    weekday: 6,
    name: 'Active Recovery',
    defaultWorkoutId: 'active_recovery_1',
    checklistTemplate: ['Walk or light cardio', 'Mobility work', 'Sleep on time'],
  },
];

export function getPlanForDate(date: Date): WorkoutDayPlan {
  const weekday = date.getDay();
  return WORKOUT_WEEK.find((p) => p.weekday === weekday) ?? WORKOUT_WEEK[0];
}

export function getWorkoutById(id: string | null | undefined): GymWorkout | null {
  if (!id) return null;
  return GYM_WORKOUTS.find((w) => w.id === id) ?? null;
}

export function getWorkoutsByCategory(category: GymWorkoutCategory): GymWorkout[] {
  return GYM_WORKOUTS.filter((w) => w.category === category);
}

