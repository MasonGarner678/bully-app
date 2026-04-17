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
  subtitle?: string;
  estimatedMinutes?: number;
  mainMuscles?: string[];
  kind?: 'standard' | 'custom' | 'recovery' | 'rest' | 'benchmark';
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
    kind: 'recovery',
    subtitle: 'Flush the push muscles without digging a fatigue hole.',
    estimatedMinutes: 28,
    mainMuscles: ['Chest', 'Triceps'],
    exercises: [
      { name: 'Band chest press', sets: 2, reps: 15 },
      { name: 'Band fly', sets: 2, reps: 15 },
      { name: 'Light rope push-down', sets: 2, reps: 15 },
    ],
  },
  {
    id: 'upper_chest_builder',
    name: 'Upper Chest Builder',
    category: 'chest',
    focus: 'Bias the clavicular pecs and front delts with incline volume.',
    subtitle: 'Incline-heavy push day for a cleaner upper shelf.',
    estimatedMinutes: 44,
    mainMuscles: ['Upper chest', 'Front delts'],
    exercises: [
      { name: 'Incline barbell bench press', sets: 4, reps: 6 },
      { name: 'Incline dumbbell press', sets: 3, reps: 8 },
      { name: 'Low-to-high cable fly', sets: 3, reps: 12 },
      { name: 'Feet-elevated push-up', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'push_strength_benchmark',
    name: 'Push Strength Benchmark',
    category: 'chest',
    focus: 'Track heavy pressing output and compare against last time.',
    subtitle: 'Benchmark day. Beat your last top sets or stop pretending.',
    estimatedMinutes: 50,
    mainMuscles: ['Chest', 'Triceps'],
    kind: 'benchmark',
    exercises: [
      { name: 'Barbell bench press', sets: 5, reps: 5 },
      { name: 'Weighted dip', sets: 4, reps: 6 },
      { name: 'Incline dumbbell press', sets: 3, reps: 8 },
      { name: 'Cable fly', sets: 3, reps: 12 },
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
    kind: 'recovery',
    subtitle: 'Undo desk posture and get the back awake again.',
    estimatedMinutes: 24,
    mainMuscles: ['Upper back', 'Spine'],
    exercises: [
      { name: 'Band pull-apart', sets: 2, reps: 15 },
      { name: 'Face pull (light)', sets: 2, reps: 15 },
      { name: 'Cat-cow stretch', sets: 1, reps: '1 min' },
      { name: 'Dead hang', sets: 2, reps: '30s' },
    ],
  },
  {
    id: 'rear_delt_posture_focus',
    name: 'Rear Delt + Posture Focus',
    category: 'back',
    focus: 'Rear delts, mid traps, and scap control for posture and shoulder health.',
    subtitle: 'Clean up the posture before you chase more load.',
    estimatedMinutes: 34,
    mainMuscles: ['Rear delts', 'Mid back'],
    exercises: [
      { name: 'Face pull', sets: 4, reps: 15 },
      { name: 'Reverse pec deck', sets: 3, reps: 15 },
      { name: 'Chest-supported rear delt row', sets: 3, reps: 12 },
      { name: 'Band pull-apart', sets: 3, reps: 20 },
    ],
  },
  {
    id: 'deadlift_support_pull_day',
    name: 'Deadlift Support Pull Day',
    category: 'back',
    focus: 'Posterior chain and lat strength that carries over to heavy pulls.',
    subtitle: 'Build the back that keeps your deadlift from folding.',
    estimatedMinutes: 48,
    mainMuscles: ['Lats', 'Posterior chain'],
    exercises: [
      { name: 'Rack pull', sets: 4, reps: 5 },
      { name: 'Romanian deadlift', sets: 3, reps: 8 },
      { name: 'Chest-supported row', sets: 3, reps: 10 },
      { name: 'Straight-arm pulldown', sets: 3, reps: 12 },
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
    kind: 'recovery',
    subtitle: 'Recover the legs without losing the habit.',
    estimatedMinutes: 25,
    mainMuscles: ['Quads', 'Hips'],
    exercises: [
      { name: 'Bodyweight squat', sets: 2, reps: 15 },
      { name: 'Calf stretch', sets: 2, reps: '30s' },
      { name: 'Hip flexor stretch', sets: 2, reps: '30s' },
      { name: 'Easy bike', sets: 1, reps: '10 min' },
    ],
  },
  {
    id: 'glute_ham_builder',
    name: 'Glute + Hamstring Builder',
    category: 'legs',
    focus: 'Posterior-chain dominant lower body for stronger hinges and sprint pop.',
    subtitle: 'Glutes and hammies. Stop pretending leg day is just quads.',
    estimatedMinutes: 46,
    mainMuscles: ['Glutes', 'Hamstrings'],
    exercises: [
      { name: 'Romanian deadlift', sets: 4, reps: 8 },
      { name: 'Barbell hip thrust', sets: 4, reps: 10 },
      { name: 'Lying leg curl', sets: 3, reps: 12 },
      { name: 'Walking lunge', sets: 3, reps: 10 },
    ],
  },
  {
    id: 'athletic_lower_body',
    name: 'Athletic Lower Body',
    category: 'legs',
    focus: 'Explosive unilateral work, jumps, and athletic stability.',
    subtitle: 'Move like an athlete instead of just surviving the set.',
    estimatedMinutes: 42,
    mainMuscles: ['Legs', 'Core'],
    exercises: [
      { name: 'Front squat', sets: 4, reps: 5 },
      { name: 'Box jump', sets: 4, reps: 5 },
      { name: 'Bulgarian split squat', sets: 3, reps: 8 },
      { name: 'Single-leg RDL', sets: 3, reps: 8 },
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
    kind: 'recovery',
    subtitle: 'Blood flow and control for shoulders that feel cooked.',
    estimatedMinutes: 24,
    mainMuscles: ['Delts', 'Upper back'],
    exercises: [
      { name: 'Band lateral raise', sets: 2, reps: 15 },
      { name: 'Band face pull', sets: 2, reps: 15 },
      { name: 'Wall slide', sets: 2, reps: 10 },
      { name: 'Shoulder circles', sets: 1, reps: '1 min' },
    ],
  },
  {
    id: 'rear_delt_stability',
    name: 'Rear Delt Stability',
    category: 'shoulders',
    focus: 'Rear delts, cuff support, and shoulder stability under fatigue.',
    subtitle: 'Make the shoulders stable enough to earn more pressing.',
    estimatedMinutes: 32,
    mainMuscles: ['Rear delts', 'Rotator cuff'],
    exercises: [
      { name: 'Face pull', sets: 4, reps: 15 },
      { name: 'Reverse fly', sets: 3, reps: 15 },
      { name: 'Band external rotation', sets: 3, reps: 15 },
      { name: 'Scaption raise', sets: 3, reps: 12 },
    ],
  },
  {
    id: 'pressing_support_day',
    name: 'Pressing Support Day',
    category: 'shoulders',
    focus: 'Supplement chest day with shoulder/triceps pressing volume.',
    subtitle: 'Support the heavy presses without frying the joints.',
    estimatedMinutes: 40,
    mainMuscles: ['Shoulders', 'Triceps'],
    exercises: [
      { name: 'Seated dumbbell press', sets: 4, reps: 8 },
      { name: 'Arnold press', sets: 3, reps: 10 },
      { name: 'Lateral raise', sets: 3, reps: 15 },
      { name: 'Rope push-down', sets: 3, reps: 12 },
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
    kind: 'recovery',
    subtitle: 'Keep the engine warm without acting heroic.',
    estimatedMinutes: 22,
    mainMuscles: ['Conditioning'],
    exercises: [
      { name: 'Walk or light jog', sets: 1, reps: '15–20 min' },
      { name: 'Easy bike', sets: 1, reps: '15 min' },
      { name: 'RPE 3–4 only', sets: 1, reps: 'continuous' },
    ],
  },
  {
    id: 'incline_walk_conditioning',
    name: 'Incline Walk Conditioning',
    category: 'cardio',
    focus: 'Low-impact conditioning with enough incline to force honest effort.',
    subtitle: 'Simple. Unsexy. Effective. That’s why most people avoid it.',
    estimatedMinutes: 30,
    mainMuscles: ['Conditioning', 'Calves'],
    exercises: [
      { name: 'Incline treadmill walk', sets: 1, reps: '20 min' },
      { name: 'Farmer carry', sets: 4, reps: '30m' },
      { name: 'Bike easy spin', sets: 1, reps: '8 min' },
    ],
  },
  {
    id: 'athletic_engine_builder',
    name: 'Athletic Engine Builder',
    category: 'cardio',
    focus: 'Mixed intervals that build repeat sprint capacity and conditioning.',
    subtitle: 'Build an engine that doesn’t disappear when effort gets real.',
    estimatedMinutes: 36,
    mainMuscles: ['Conditioning', 'Full body'],
    exercises: [
      { name: 'Row sprint', sets: 6, reps: '200 m' },
      { name: 'Assault bike', sets: 6, reps: '15 cal' },
      { name: 'Jump rope', sets: 4, reps: '60s' },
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
    kind: 'recovery',
    subtitle: 'Recovery still counts if you actually do it.',
    estimatedMinutes: 20,
    mainMuscles: ['Recovery'],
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
    kind: 'rest',
    subtitle: 'Recover on purpose so tomorrow doesn’t feel fake.',
    estimatedMinutes: 10,
    mainMuscles: ['Recovery'],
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
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: 'Custom mission',
    category: 'custom',
    focus: 'Your workout, your rules.',
    subtitle: 'Build a mission that fits today.',
    estimatedMinutes: 35,
    mainMuscles: ['Custom'],
    kind: 'custom',
    exercises: [],
  };
}

export function estimateWorkoutMinutes(workout: GymWorkout | null): number {
  if (!workout) return 0;
  if (typeof workout.estimatedMinutes === 'number') return workout.estimatedMinutes;
  return Math.max(18, workout.exercises.length * 7 + 10);
}

export function getWorkoutKind(workout: GymWorkout | null): NonNullable<GymWorkout['kind']> {
  if (!workout) return 'standard';
  if (workout.kind) return workout.kind;
  if (workout.category === 'custom') return 'custom';
  if (workout.category === 'rest') return 'rest';
  if (workout.category === 'recovery') return 'recovery';
  return 'standard';
}

