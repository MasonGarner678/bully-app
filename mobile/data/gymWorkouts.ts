export type GymWorkoutCategory = 'chest' | 'back' | 'legs' | 'shoulders' | 'cardio' | 'custom' | 'full_body' | 'recovery' | 'rest';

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
    id: 'chest_tris_calisthenics',
    name: 'Chest + Triceps Calisthenics',
    category: 'chest',
    focus: 'Bodyweight pressing and triceps. No equipment needed.',
    exercises: [
      { name: 'Push-ups (standard)', sets: 4, reps: 12 },
      { name: 'Diamond push-ups', sets: 3, reps: 10 },
      { name: 'Decline push-ups', sets: 3, reps: 10 },
      { name: 'Pike push-ups', sets: 3, reps: 8 },
      { name: 'Triceps bench dips', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'chest_tris_endurance',
    name: 'Chest + Triceps Endurance',
    category: 'chest',
    focus: 'Higher reps, shorter rest. Build work capacity.',
    exercises: [
      { name: 'Dumbbell bench press', sets: 4, reps: 15 },
      { name: 'Cable fly', sets: 3, reps: 20 },
      { name: 'Push-downs', sets: 3, reps: 15 },
      { name: 'Close-grip push-ups', sets: 3, reps: 'max' },
    ],
  },
  {
    id: 'chest_tris_recovery',
    name: 'Chest + Triceps Recovery',
    category: 'chest',
    focus: 'Light pump. Blood flow without heavy loading.',
    exercises: [
      { name: 'Band chest press', sets: 2, reps: 15 },
      { name: 'Band fly', sets: 2, reps: 15 },
      { name: 'Light rope push-down', sets: 2, reps: 15 },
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
    id: 'back_width_builder',
    name: 'Back Width Builder',
    category: 'back',
    focus: 'Lats and width. Pull-downs and wide grips.',
    exercises: [
      { name: 'Wide-grip lat pulldown', sets: 4, reps: 10 },
      { name: 'Wide-grip pull-ups', sets: 3, reps: 'max' },
      { name: 'Straight-arm pulldown', sets: 3, reps: 12 },
      { name: 'Cable row (wide)', sets: 3, reps: 10 },
    ],
  },
  {
    id: 'back_thickness_strength',
    name: 'Back Thickness Strength',
    category: 'back',
    focus: 'Heavy rows and mid-back. Density and strength.',
    exercises: [
      { name: 'Barbell row', sets: 4, reps: 6 },
      { name: 'T-bar row', sets: 3, reps: 8 },
      { name: 'Chest-supported row', sets: 3, reps: 10 },
      { name: 'Rack pull', sets: 2, reps: 5 },
    ],
  },
  {
    id: 'pullup_progression',
    name: 'Pull-Up Progression',
    category: 'back',
    focus: 'Build to strict pull-ups. Negatives, bands, assistance.',
    exercises: [
      { name: 'Assisted pull-up', sets: 4, reps: 8 },
      { name: 'Negative pull-up', sets: 3, reps: 5 },
      { name: 'Scapular pull', sets: 3, reps: 10 },
      { name: 'Band pull-down', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'back_recovery_mobility',
    name: 'Back Recovery Mobility',
    category: 'back',
    focus: 'Light movement and mobility. No heavy loading.',
    exercises: [
      { name: 'Band pull-apart', sets: 2, reps: 15 },
      { name: 'Face pull (light)', sets: 2, reps: 15 },
      { name: 'Cat-cow stretch', sets: 1, reps: '1 min' },
      { name: 'Dead hang', sets: 2, reps: '30s' },
    ],
  },
  {
    id: 'legs_1',
    name: 'Leg Strength Day',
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
    id: 'explosive_legs',
    name: 'Explosive Legs',
    category: 'legs',
    focus: 'Power and speed. Jumps and explosive moves.',
    exercises: [
      { name: 'Box jump', sets: 4, reps: 6 },
      { name: 'Jump squat', sets: 3, reps: 8 },
      { name: 'Lunge jump', sets: 3, reps: 8 },
      { name: 'Broad jump', sets: 3, reps: 5 },
      { name: 'Sprint 20 m', sets: 4, reps: 1 },
    ],
  },
  {
    id: 'quad_endurance',
    name: 'Quad Endurance',
    category: 'legs',
    focus: 'Higher rep quads. Burn and endurance.',
    exercises: [
      { name: 'Leg extension', sets: 4, reps: 15 },
      { name: 'Goblet squat', sets: 3, reps: 15 },
      { name: 'Leg press (high rep)', sets: 3, reps: 20 },
      { name: 'Walking lunge', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'leg_recovery_flow',
    name: 'Leg Recovery Flow',
    category: 'legs',
    focus: 'Light movement. Mobility and blood flow.',
    exercises: [
      { name: 'Bodyweight squat', sets: 2, reps: 15 },
      { name: 'Calf stretch', sets: 2, reps: '30s' },
      { name: 'Hip flexor stretch', sets: 2, reps: '30s' },
      { name: 'Easy bike', sets: 1, reps: '10 min' },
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
    id: 'overhead_strength_focus',
    name: 'Overhead Strength Focus',
    category: 'shoulders',
    focus: 'Heavy pressing. Strict overhead strength.',
    exercises: [
      { name: 'Standing barbell OHP', sets: 4, reps: 6 },
      { name: 'Push press', sets: 3, reps: 5 },
      { name: 'Seated dumbbell OHP', sets: 3, reps: 8 },
      { name: 'Behind-neck press', sets: 2, reps: 8 },
    ],
  },
  {
    id: 'delts_endurance_circuit',
    name: 'Delts Endurance Circuit',
    category: 'shoulders',
    focus: 'High-rep delts. Pump and endurance.',
    exercises: [
      { name: 'Lateral raise', sets: 4, reps: 15 },
      { name: 'Front raise', sets: 3, reps: 12 },
      { name: 'Reverse fly', sets: 3, reps: 15 },
      { name: 'Face pull', sets: 3, reps: 20 },
    ],
  },
  {
    id: 'shoulder_recovery_pump',
    name: 'Shoulder Recovery Pump',
    category: 'shoulders',
    focus: 'Light pump. Recovery and mobility.',
    exercises: [
      { name: 'Band lateral raise', sets: 2, reps: 15 },
      { name: 'Band face pull', sets: 2, reps: 15 },
      { name: 'Wall slide', sets: 2, reps: 10 },
      { name: 'Shoulder circles', sets: 1, reps: '1 min' },
    ],
  },
  {
    id: 'sprint_intervals',
    name: 'Sprint Intervals',
    category: 'cardio',
    focus: 'Short, max effort. Speed and power.',
    exercises: [
      { name: 'Treadmill sprint', sets: 8, reps: '20s on / 40s off' },
      { name: 'Bike sprint', sets: 6, reps: '15s on / 45s off' },
      { name: 'Row sprint', sets: 6, reps: '250 m' },
    ],
  },
  {
    id: 'steady_state_conditioning',
    name: 'Steady State Conditioning',
    category: 'cardio',
    focus: 'Sustained effort. Base building.',
    exercises: [
      { name: 'Run or bike', sets: 1, reps: '25–30 min' },
      { name: 'Row', sets: 1, reps: '20 min' },
      { name: 'RPE 5–6 throughout', sets: 1, reps: 'continuous' },
    ],
  },
  {
    id: 'hiit_fat_burn',
    name: 'HIIT Fat Burn',
    category: 'cardio',
    focus: 'High intensity. Short rest. Calorie burn.',
    exercises: [
      { name: 'Burpees', sets: 5, reps: '30s on / 30s off' },
      { name: 'Mountain climbers', sets: 5, reps: '30s on / 30s off' },
      { name: 'Jump rope', sets: 5, reps: '45s on / 15s off' },
      { name: 'Kettlebell swing', sets: 4, reps: '20s on / 40s off' },
    ],
  },
  {
    id: 'recovery_cardio',
    name: 'Recovery Cardio',
    category: 'cardio',
    focus: 'Easy effort. Active recovery.',
    exercises: [
      { name: 'Walk or light jog', sets: 1, reps: '15–20 min' },
      { name: 'Easy bike', sets: 1, reps: '15 min' },
      { name: 'RPE 3–4 only', sets: 1, reps: 'continuous' },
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
  if (category === 'custom') return [];
  return GYM_WORKOUTS.filter((w) => w.category === category);
}

/** Default empty custom workout for the builder */
export function createEmptyCustomWorkout(): GymWorkout {
  return {
    id: 'custom',
    name: 'Custom',
    category: 'custom',
    focus: 'Your workout, your rules.',
    exercises: [],
  };
}

