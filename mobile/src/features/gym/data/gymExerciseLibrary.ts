/**
 * Expandable exercise catalog for Gym mode library search.
 * `imageKey` is a placeholder token today; swap for require() or remote URLs later.
 */

import type { GymExercise } from '@/features/gym/data/gymWorkouts';

export type ExerciseLibraryCategory =
  | 'weights'
  | 'bodyweight'
  | 'calisthenics'
  | 'yoga'
  | 'cardio'
  | 'mobility'
  | 'stretching'
  | 'recovery';

export type ExerciseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface ExerciseLibraryEntry {
  id: string;
  name: string;
  category: ExerciseLibraryCategory;
  /** Lowercase slugs for search/filter, e.g. chest, hamstrings */
  muscles: string[];
  /** Lowercase slugs, e.g. barbell, dumbbell, bodyweight */
  equipment: string[];
  description: string;
  defaultSets: number;
  defaultReps: number | string;
  difficulty?: ExerciseDifficulty;
  /**
   * Visual reference: `placeholder:<category>` uses themed placeholder UI.
   * Future: `asset:<id>` or `https://...` without changing consumers much.
   */
  imageKey: string;
}

export const EXERCISE_LIBRARY_CATEGORY_LABELS: { id: ExerciseLibraryCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'weights', label: 'Weights' },
  { id: 'bodyweight', label: 'Bodyweight' },
  { id: 'calisthenics', label: 'Calisthenics' },
  { id: 'yoga', label: 'Yoga' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'stretching', label: 'Stretching' },
  { id: 'recovery', label: 'Recovery' },
];

function e(
  id: string,
  name: string,
  category: ExerciseLibraryCategory,
  muscles: string[],
  equipment: string[],
  description: string,
  defaultSets: number,
  defaultReps: number | string,
  difficulty?: ExerciseDifficulty
): ExerciseLibraryEntry {
  return {
    id,
    name,
    category,
    muscles,
    equipment,
    description,
    defaultSets,
    defaultReps,
    difficulty,
    imageKey: `placeholder:${category}`,
  };
}

/** Broad catalog: common + niche movements across all required categories. */
export const EXERCISE_LIBRARY: ExerciseLibraryEntry[] = [
  // —— Weights (compound + accessories) ——
  e('w-bench', 'Bench Press', 'weights', ['chest', 'triceps', 'shoulders'], ['barbell', 'bench'], 'Barbell horizontal press. Staple chest strength.', 4, 6, 'intermediate'),
  e('w-incline-db', 'Incline Dumbbell Press', 'weights', ['chest', 'shoulders'], ['dumbbell', 'bench'], 'Upper chest emphasis on incline.', 3, 10),
  e('w-squat', 'Back Squat', 'weights', ['quads', 'glutes', 'core'], ['barbell', 'rack'], 'High-bar or low-bar squat pattern.', 4, 5, 'intermediate'),
  e('w-front-squat', 'Front Squat', 'weights', ['quads', 'core', 'upper_back'], ['barbell', 'rack'], 'Upright torso squat variation.', 4, 6, 'advanced'),
  e('w-deadlift', 'Conventional Deadlift', 'weights', ['hamstrings', 'glutes', 'back'], ['barbell'], 'Hinge pattern pulling from floor.', 3, 5, 'intermediate'),
  e('w-rdl', 'Romanian Deadlift', 'weights', ['hamstrings', 'glutes', 'back'], ['barbell', 'dumbbell'], 'Hip hinge with soft knees.', 3, 10),
  e('w-good-morning', 'Good Morning', 'weights', ['hamstrings', 'glutes', 'back'], ['barbell'], 'Hinge with bar on upper back.', 3, 10, 'intermediate'),
  e('w-jefferson-curl', 'Jefferson Curl', 'weights', ['hamstrings', 'spine'], ['barbell', 'plates'], 'Controlled loaded forward flexion; advanced spine mobility.', 3, 8, 'advanced'),
  e('w-ohp', 'Overhead Press', 'weights', ['shoulders', 'triceps', 'core'], ['barbell', 'rack'], 'Strict vertical press.', 4, 6),
  e('w-db-shoulder', 'Dumbbell Shoulder Press', 'weights', ['shoulders', 'triceps'], ['dumbbell'], 'Seated or standing DB press.', 3, 10),
  e('w-bent-row', 'Bent-Over Row', 'weights', ['back', 'biceps'], ['barbell', 'dumbbell'], 'Hinge row to torso.', 4, 8),
  e('w-chest-supported-row', 'Chest-Supported Row', 'weights', ['back', 'biceps'], ['dumbbell', 'bench'], 'Prone row, reduced low-back demand.', 3, 12),
  e('w-lat-pulldown', 'Lat Pulldown', 'weights', ['back', 'biceps'], ['machine', 'cable'], 'Vertical pull to clavicle or chest.', 3, 10),
  e('w-leg-press', 'Leg Press', 'weights', ['quads', 'glutes'], ['machine'], 'Machine squat pattern.', 4, 12),
  e('w-leg-curl', 'Lying Leg Curl', 'weights', ['hamstrings'], ['machine'], 'Knee-flexion hamstring isolation.', 3, 12),
  e('w-leg-ext', 'Leg Extension', 'weights', ['quads'], ['machine'], 'Open-chain quad work.', 3, 15),
  e('w-calf-raise', 'Standing Calf Raise', 'weights', ['calves'], ['machine', 'barbell'], 'Gastroc emphasis.', 4, 12),
  e('w-tgu', 'Turkish Get-Up', 'weights', ['shoulders', 'core', 'glutes'], ['kettlebell'], 'Full-body loaded get-up sequence.', 3, '1-2/side', 'advanced'),
  e('w-kb-swing', 'Kettlebell Swing', 'weights', ['glutes', 'hamstrings', 'core'], ['kettlebell'], 'Hip snap ballistic hinge.', 4, 15),
  e('w-farmer', 'Farmer Carry', 'weights', ['forearms', 'core', 'traps'], ['dumbbell', 'kettlebell'], 'Heavy bilateral carry.', 3, '40m'),
  e('w-shrug', 'Barbell Shrug', 'weights', ['traps'], ['barbell', 'dumbbell'], 'Upper trap elevation.', 3, 12),
  e('w-skull', 'Skull Crusher', 'weights', ['triceps'], ['barbell', 'dumbbell', 'ez_bar'], 'Lying triceps extension.', 3, 12),
  e('w-hammer-curl', 'Hammer Curl', 'weights', ['biceps', 'forearms'], ['dumbbell'], 'Neutral-grip curl.', 3, 12),
  e('w-preacher', 'Preacher Curl', 'weights', ['biceps'], ['barbell', 'dumbbell', 'machine'], 'Elbows fixed on pad.', 3, 10),
  e('w-hack-squat', 'Hack Squat', 'weights', ['quads', 'glutes'], ['machine'], 'Fixed-path squat machine.', 4, 10),
  e('w-hip-thrust', 'Barbell Hip Thrust', 'weights', ['glutes', 'hamstrings'], ['barbell', 'bench'], 'Loaded glute bridge.', 4, 10),

  // —— Bodyweight ——
  e('bw-pushup', 'Push-Up', 'bodyweight', ['chest', 'triceps', 'shoulders'], ['bodyweight'], 'Classic horizontal press.', 3, 15, 'beginner'),
  e('bw-archer', 'Archer Push-Up', 'bodyweight', ['chest', 'triceps', 'core'], ['bodyweight'], 'Unilateral loading with straight assist arm.', 3, '6-8/side', 'advanced'),
  e('bw-dip', 'Parallel Bar Dip', 'bodyweight', ['chest', 'triceps'], ['bodyweight', 'bars'], 'Vertical press on parallel bars.', 3, 10, 'intermediate'),
  e('bw-pullup', 'Pull-Up', 'bodyweight', ['back', 'biceps'], ['bodyweight', 'bar'], 'Overhand vertical pull.', 4, 'max', 'intermediate'),
  e('bw-chinup', 'Chin-Up', 'bodyweight', ['back', 'biceps'], ['bodyweight', 'bar'], 'Supinated vertical pull.', 4, 'max'),
  e('bw-inverted-row', 'Inverted Row', 'bodyweight', ['back', 'biceps'], ['bodyweight', 'bar'], 'Bodyweight row, feet on ground.', 3, 12),
  e('bw-lunge', 'Walking Lunge', 'bodyweight', ['quads', 'glutes'], ['bodyweight'], 'Alternating forward lunge.', 3, '12/side'),
  e('bw-step-up', 'Step-Up', 'bodyweight', ['quads', 'glutes'], ['bodyweight', 'bench'], 'Single-leg step to box.', 3, '10/side'),
  e('bw-plank', 'Plank', 'bodyweight', ['core', 'shoulders'], ['bodyweight'], 'Isometric anti-extension.', 3, '45s'),
  e('bw-dead-bug', 'Dead Bug', 'bodyweight', ['core'], ['bodyweight'], 'Supine anti-extension pattern.', 3, 12),
  e('bw-glute-bridge', 'Glute Bridge', 'bodyweight', ['glutes', 'hamstrings'], ['bodyweight'], 'Hip extension on floor.', 3, 15),
  e('bw-calf-raise', 'Single-Leg Calf Raise', 'bodyweight', ['calves'], ['bodyweight'], 'Unilateral calf raise.', 3, '15/side'),

  // —— Calisthenics ——
  e('cal-ring-dip', 'Ring Dip', 'calisthenics', ['chest', 'triceps', 'shoulders'], ['rings', 'bodyweight'], 'Unstable dip on rings.', 3, 8, 'advanced'),
  e('cal-muscle-up', 'Muscle-Up', 'calisthenics', ['back', 'chest', 'triceps'], ['bar', 'rings'], 'Pull to transition over bar/rings.', 3, '3-5', 'advanced'),
  e('cal-lsit', 'L-Sit', 'calisthenics', ['core', 'hip_flexors'], ['bodyweight', 'bars', 'floor'], 'Compressed hip flexion hold.', 4, '10-20s', 'advanced'),
  e('cal-dragon', 'Dragon Flag', 'calisthenics', ['core'], ['bench'], 'Strict anti-extension lever.', 3, '5-8', 'advanced'),
  e('cal-pistol', 'Pistol Squat', 'calisthenics', ['quads', 'glutes'], ['bodyweight'], 'Single-leg squat to depth.', 3, '5/side', 'advanced'),
  e('cal-nordic', 'Nordic Curl', 'calisthenics', ['hamstrings'], ['bodyweight', 'bench'], 'Kneeling hamstring eccentric.', 3, '4-6', 'advanced'),
  e('cal-sissy', 'Sissy Squat', 'calisthenics', ['quads', 'core'], ['bodyweight'], 'Knees-forward quad lean.', 3, 10, 'intermediate'),
  e('cal-handstand', 'Handstand Hold', 'calisthenics', ['shoulders', 'core'], ['bodyweight', 'wall'], 'Inverted balance.', 5, '20-40s', 'advanced'),
  e('cal-planche-lean', 'Planche Lean', 'calisthenics', ['shoulders', 'core'], ['bodyweight'], 'Forward lean on hands, protraction.', 4, '10-15s', 'intermediate'),
  e('cal-front-lever-tuck', 'Front Lever Tuck Hold', 'calisthenics', ['back', 'core'], ['bar'], 'Tuck front lever isometric.', 4, '10s', 'advanced'),

  // —— Yoga ——
  e('y-sun-a', 'Sun Salutation A', 'yoga', ['full_body', 'core'], ['yoga_mat'], 'Linked standing flow.', 2, '5 rounds', 'beginner'),
  e('y-warrior-2', 'Warrior II', 'yoga', ['quads', 'glutes', 'shoulders'], ['yoga_mat'], 'Lateral stance strength pose.', 2, '30s/side'),
  e('y-chair', 'Chair Pose', 'yoga', ['quads', 'glutes', 'core'], ['yoga_mat'], 'Utkatasana squat hold.', 2, '30s'),
  e('y-downdog', 'Downward Dog', 'yoga', ['shoulders', 'hamstrings', 'calves'], ['yoga_mat'], 'Inverted V stretch + shoulder load.', 2, '45s'),
  e('y-pigeon', 'Pigeon Pose', 'yoga', ['glutes', 'hips'], ['yoga_mat'], 'Hip external rotation stretch.', 2, '60s/side'),
  e('y-bridge-yoga', 'Bridge Pose', 'yoga', ['chest', 'hips', 'spine'], ['yoga_mat'], 'Supine backbend.', 2, '30s'),
  e('y-tree', 'Tree Pose', 'yoga', ['calves', 'core'], ['yoga_mat'], 'Single-leg balance.', 2, '30s/side'),

  // —— Cardio ——
  e('c-row', 'Row Erg', 'cardio', ['full_body', 'back', 'legs'], ['machine'], 'Concept2-style rowing intervals.', 5, '250m'),
  e('c-bike', 'Assault Bike', 'cardio', ['full_body', 'legs'], ['machine'], 'Air bike intervals.', 6, '10 cal'),
  e('c-ski', 'Ski Erg', 'cardio', ['back', 'core', 'shoulders'], ['machine'], 'Upper-body cardio erg.', 5, '12 cal'),
  e('c-run', 'Treadmill Run', 'cardio', ['quads', 'calves', 'cardio'], ['machine'], 'Steady or interval run.', 1, '20 min'),
  e('c-jump-rope', 'Jump Rope', 'cardio', ['calves', 'cardio'], ['rope'], 'Rhythm skipping.', 5, '60s'),
  e('c-burpee', 'Burpee', 'cardio', ['full_body', 'chest'], ['bodyweight'], 'Drop, plank, jump.', 4, 10),
  e('c-mountain', 'Mountain Climber', 'cardio', ['core', 'shoulders'], ['bodyweight'], 'Alternating knee drive plank.', 4, 30),
  e('c-battle-rope', 'Battle Ropes', 'cardio', ['shoulders', 'core'], ['rope', 'other'], 'Wave slams or alternates.', 5, '20s'),

  // —— Mobility ——
  e('m-9090', '90/90 Hip Switch', 'mobility', ['hips'], ['bodyweight'], 'Hip internal/external rotation flow.', 2, '8/side'),
  e('m-cat-cow', 'Cat-Cow', 'mobility', ['spine', 'core'], ['bodyweight'], 'Spinal flexion-extension.', 2, 12),
  e('m-world', 'World’s Greatest Stretch', 'mobility', ['hips', 'thoracic'], ['bodyweight'], 'Lunge with rotation reach.', 2, '5/side'),
  e('m-shoulder-cars', 'Shoulder CARs', 'mobility', ['shoulders'], ['bodyweight'], 'Controlled articular rotations.', 2, '5/side'),
  e('m-ankle', 'Knee-to-Wall Ankle Mobilization', 'mobility', ['ankles', 'calves'], ['bodyweight', 'wall'], 'Dorsiflexion drill.', 2, '12/side'),

  // —— Stretching ——
  e('s-hamstring', 'Seated Hamstring Stretch', 'stretching', ['hamstrings'], ['bodyweight'], 'Straight-leg forward fold.', 2, '45s'),
  e('s-quad', 'Standing Quad Stretch', 'stretching', ['quads'], ['bodyweight'], 'Heel to glute hold.', 2, '30s/side'),
  e('s-cross-body', 'Cross-Body Shoulder Stretch', 'stretching', ['shoulders'], ['bodyweight'], 'Posterior cuff stretch.', 2, '30s/side'),
  e('s-lats-wall', 'Lat Wall Stretch', 'stretching', ['back', 'lats'], ['wall'], 'Hinge hands on wall.', 2, '30s'),
  e('s-butterfly', 'Butterfly Stretch', 'stretching', ['hips', 'adductors'], ['bodyweight'], 'Sole-to-sole lean forward.', 2, '45s'),

  // —— Recovery ——
  e('r-breath', 'Box Breathing', 'recovery', ['core', 'mind'], ['bodyweight'], '4-4-4-4 nasal rhythm.', 4, '4 min', 'beginner'),
  e('r-walk', 'Easy Walk', 'recovery', ['cardio', 'full_body'], ['bodyweight'], 'Low-intensity active recovery.', 1, '15 min'),
  e('r-foam-quad', 'Foam Roll Quads', 'recovery', ['quads'], ['foam_roller'], 'Slow quad rolling.', 1, '60s/side'),
  e('r-foam-back', 'Foam Roll Thoracic', 'recovery', ['back', 'spine'], ['foam_roller'], 'Extension over roller.', 1, '8 passes'),
  e('r-band-pull', 'Band Pull-Apart', 'recovery', ['shoulders', 'upper_back'], ['bands'], 'Light rear delt / posture.', 3, 20),

  // —— Extra breadth (common gym floor) ——
  e('w-goblet', 'Goblet Squat', 'weights', ['quads', 'core'], ['dumbbell', 'kettlebell'], 'Front-loaded squat for depth and posture.', 4, 10),
  e('w-pendlay', 'Pendlay Row', 'weights', ['back', 'biceps'], ['barbell'], 'Dead-stop bent row from floor each rep.', 4, 6),
  e('w-face-pull', 'Face Pull', 'weights', ['shoulders', 'upper_back'], ['cable', 'bands'], 'External rotation finish, rear delts.', 3, 15),
  e('w-cable-cross', 'Cable Crossover', 'weights', ['chest'], ['cable'], 'Standing fly from high or low pulleys.', 3, 12),
  e('w-arnold', 'Arnold Press', 'weights', ['shoulders', 'triceps'], ['dumbbell'], 'Rotation from palms-in to press.', 3, 10),
  e('w-zottman', 'Zottman Curl', 'weights', ['biceps', 'forearms'], ['dumbbell'], 'Supinate up, pronate down.', 3, 10),
  e('w-sldl', 'Single-Leg RDL', 'weights', ['hamstrings', 'glutes'], ['dumbbell', 'kettlebell'], 'Unilateral hinge for balance.', 3, '8/side'),
  e('w-copenhagen', 'Copenhagen Plank', 'weights', ['adductors', 'core'], ['bench', 'bodyweight'], 'Side plank top leg on bench.', 3, '20s/side', 'intermediate'),
  e('bw-pike-pushup', 'Pike Push-Up', 'bodyweight', ['shoulders', 'triceps'], ['bodyweight'], 'Hips high, vertical press angle.', 4, 10),
  e('bw-hollow', 'Hollow Body Hold', 'bodyweight', ['core'], ['bodyweight'], 'Global flexion isometric.', 4, '20-30s'),
  e('cal-back-lever-tuck', 'Back Lever Tuck', 'calisthenics', ['back', 'biceps', 'core'], ['bar'], 'Skin the cat progression tuck.', 4, '8s', 'advanced'),
  e('y-warrior-3', 'Warrior III', 'yoga', ['hamstrings', 'glutes', 'core'], ['yoga_mat'], 'Single-leg hinge airplane pose.', 2, '20s/side'),
  e('c-elliptical', 'Elliptical', 'cardio', ['quads', 'full_body'], ['machine'], 'Low-impact steady cardio.', 1, '25 min'),
  e('c-stair', 'Stair Climber', 'cardio', ['quads', 'glutes', 'calves'], ['machine'], 'Step mill endurance.', 1, '15 min'),
  e('m-thoracic-rotation', 'Quadruped Thoracic Rotation', 'mobility', ['thoracic'], ['bodyweight'], 'Open book from all fours.', 2, '8/side'),
  e('s-triceps-overhead', 'Overhead Triceps Stretch', 'stretching', ['triceps', 'lats'], ['bodyweight'], 'Elbow bent behind head.', 2, '30s/side'),
  e('r-legs-up-wall', 'Legs-Up-the-Wall', 'recovery', ['calves', 'mind'], ['wall'], 'Passive inversion for downshift.', 1, '5 min'),
];

export function libraryEntryToGymExercise(entry: ExerciseLibraryEntry): GymExercise {
  return {
    name: entry.name,
    sets: entry.defaultSets,
    reps: entry.defaultReps,
  };
}

/** Unique muscle slugs for filter chips (sorted). */
export function getExerciseLibraryMuscleOptions(entries: ExerciseLibraryEntry[]): string[] {
  const set = new Set<string>();
  for (const ex of entries) {
    for (const m of ex.muscles) set.add(m);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

/** Unique equipment slugs for filter chips. */
export function getExerciseLibraryEquipmentOptions(entries: ExerciseLibraryEntry[]): string[] {
  const set = new Set<string>();
  for (const ex of entries) {
    for (const eq of ex.equipment) set.add(eq);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}
