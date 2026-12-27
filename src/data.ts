export type Pattern =
  | 'squat' | 'hinge' | 'pushH' | 'pushV' | 'pullH' | 'pullV'
  | 'lunge' | 'shoulder' | 'arms' | 'core' | 'calf'
  | ActivityPattern

/** Slots that are not lifting: logged in minutes, or seconds for a stretch. */
export type ActivityPattern = 'cardio' | 'warmup' | 'intervals' | 'cooldown' | 'yoga' | 'sport' | 'stretch'

export type Equip = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'bands'

export interface Exercise {
  id: string
  name: string
  pattern: Pattern
  equipment: Equip[]
  primary: string
  compound?: boolean
  /** Timed hold: logged in seconds, not reps. */
  hold?: boolean
  /** Logged in minutes instead of weight and reps. */
  minutes?: boolean
  /** Held for seconds, with nothing to progress. */
  stretch?: boolean
  /** Hard enough that each minute counts double towards the weekly target. */
  vigorous?: boolean
  cue: string
}

/** Seconds for timed holds. */
export const HOLD_RANGE: [number, number] = [20, 45]
/** Two rounds reach the 60 seconds per muscle that ACSM recommends. */
export const STRETCH_RANGE: [number, number] = [20, 30]

/** The movement library. Every template slot is a pattern, so any equipment
 *  setup can be filled without inventing exercises on the fly. */
export const EXERCISES: Exercise[] = [
  // ---- squat
  { id: 'back-squat', name: 'Barbell Back Squat', pattern: 'squat', equipment: ['barbell'], primary: 'Quads · glutes', compound: true, cue: 'Brace, sit between your hips, knees track over toes. Depth before load.' },
  { id: 'front-squat', name: 'Front Squat', pattern: 'squat', equipment: ['barbell'], primary: 'Quads · upper back', compound: true, cue: 'Elbows high, upright torso, full depth.' },
  { id: 'goblet-squat', name: 'Goblet Squat', pattern: 'squat', equipment: ['dumbbell'], primary: 'Quads · glutes', compound: true, cue: 'Hold the bell at your chest, elbows inside knees at the bottom.' },
  { id: 'hack-squat', name: 'Hack Squat', pattern: 'squat', equipment: ['machine'], primary: 'Quads', compound: true, cue: 'Full range, control the eccentric, keep your back against the pad.' },
  { id: 'leg-press', name: 'Leg Press', pattern: 'squat', equipment: ['machine'], primary: 'Quads · glutes', compound: true, cue: 'Feet shoulder-width, stop just short of your lower back rounding.' },
  { id: 'bw-squat', name: 'Bodyweight Squat', pattern: 'squat', equipment: ['bodyweight'], primary: 'Quads · glutes', compound: true, cue: 'Slow down, pause at the bottom, drive up hard.' },
  { id: 'band-squat', name: 'Banded Squat', pattern: 'squat', equipment: ['bands'], primary: 'Quads · glutes', compound: true, cue: 'Stand on the band, keep tension throughout, sit down and stand tall.' },

  // ---- hinge
  { id: 'deadlift', name: 'Conventional Deadlift', pattern: 'hinge', equipment: ['barbell'], primary: 'Hamstrings · back', compound: true, cue: 'Bar over midfoot, push the floor away, lock hips and knees together.' },
  { id: 'rdl', name: 'Romanian Deadlift', pattern: 'hinge', equipment: ['barbell', 'dumbbell'], primary: 'Hamstrings · glutes', compound: true, cue: 'Hips back, soft knees, stop when your hamstrings say stop.' },
  { id: 'trap-bar', name: 'Trap-Bar Deadlift', pattern: 'hinge', equipment: ['barbell', 'machine'], primary: 'Glutes · quads · back', compound: true, cue: 'Neutral spine, stand tall, don\u2019t lean back at the top.' },
  { id: 'hip-thrust', name: 'Hip Thrust', pattern: 'hinge', equipment: ['barbell', 'machine'], primary: 'Glutes', compound: true, cue: 'Chin tucked, ribs down, squeeze at the top for a full second.' },
  { id: 'db-rdl', name: 'Dumbbell RDL', pattern: 'hinge', equipment: ['dumbbell'], primary: 'Hamstrings · glutes', compound: true, cue: 'Dumbbells close to your legs, hinge from the hips, neutral spine.' },
  { id: 'back-extension', name: 'Back Extension', pattern: 'hinge', equipment: ['machine', 'bodyweight'], primary: 'Glutes · lower back', cue: 'Round-to-extend slowly, never hyperextend at the top.' },
  { id: 'good-morning', name: 'Banded Good Morning', pattern: 'hinge', equipment: ['bands'], primary: 'Hamstrings · glutes', cue: 'Band under feet, hinge back, keep the spine long.' },
  { id: 'glute-bridge', name: 'Glute Bridge', pattern: 'hinge', equipment: ['bodyweight'], primary: 'Glutes', cue: 'Press heels down, lift hips, pause and squeeze.' },

  // ---- horizontal push
  { id: 'bench', name: 'Barbell Bench Press', pattern: 'pushH', equipment: ['barbell'], primary: 'Chest · triceps', compound: true, cue: 'Shoulder blades pinned, bar to lower chest, elbows near 45°.' },
  { id: 'db-bench', name: 'Dumbbell Bench Press', pattern: 'pushH', equipment: ['dumbbell'], primary: 'Chest · triceps', compound: true, cue: 'Slight arch, control the descent, press without clanging the bells.' },
  { id: 'incline-db', name: 'Incline Dumbbell Press', pattern: 'pushH', equipment: ['dumbbell'], primary: 'Upper chest', compound: true, cue: 'Bench at ~30°, press up and slightly back.' },
  { id: 'machine-press', name: 'Chest Press Machine', pattern: 'pushH', equipment: ['machine'], primary: 'Chest · triceps', compound: true, cue: 'Handles at mid-chest, press smoothly, control the return.' },
  { id: 'cable-fly', name: 'Cable Fly', pattern: 'pushH', equipment: ['cable'], primary: 'Chest', cue: 'Soft elbows, hug a barrel, squeeze at the midline.' },
  { id: 'pushup', name: 'Push-Up', pattern: 'pushH', equipment: ['bodyweight'], primary: 'Chest · triceps · core', compound: true, cue: 'Body in one line, elbows tucked, chest to the floor.' },
  { id: 'band-press', name: 'Banded Chest Press', pattern: 'pushH', equipment: ['bands'], primary: 'Chest · triceps', compound: true, cue: 'Band behind your back, press forward, resist the return.' },

  // ---- vertical push
  { id: 'ohp', name: 'Overhead Press', pattern: 'pushV', equipment: ['barbell'], primary: 'Shoulders · triceps', compound: true, cue: 'Squeeze glutes, press around your face, finish with biceps by your ears.' },
  { id: 'db-ohp', name: 'Seated Dumbbell Press', pattern: 'pushV', equipment: ['dumbbell'], primary: 'Shoulders · triceps', compound: true, cue: 'Ribs down, press up, stop short of banging the bells.' },
  { id: 'machine-shoulder', name: 'Shoulder Press Machine', pattern: 'pushV', equipment: ['machine'], primary: 'Shoulders', compound: true, cue: 'Full range, keep your back on the pad.' },
  { id: 'pike-pushup', name: 'Pike Push-Up', pattern: 'pushV', equipment: ['bodyweight'], primary: 'Shoulders', compound: true, cue: 'Hips high, lower your head toward the floor, press away.' },
  { id: 'band-ohp', name: 'Banded Overhead Press', pattern: 'pushV', equipment: ['bands'], primary: 'Shoulders', compound: true, cue: 'Stand on the band, press overhead, keep your core braced.' },

  // ---- horizontal pull
  { id: 'barbell-row', name: 'Barbell Row', pattern: 'pullH', equipment: ['barbell'], primary: 'Back · biceps', compound: true, cue: 'Hinge to ~45°, pull to your lower ribs, no body English.' },
  { id: 'db-row', name: 'One-Arm Dumbbell Row', pattern: 'pullH', equipment: ['dumbbell'], primary: 'Lats · mid-back', compound: true, cue: 'Brace on the bench, drive the elbow toward your hip.' },
  { id: 'cable-row', name: 'Seated Cable Row', pattern: 'pullH', equipment: ['cable', 'machine'], primary: 'Mid-back · lats', compound: true, cue: 'Tall chest, pull to the navel, let the shoulder blades move.' },
  { id: 'chest-supported-row', name: 'Chest-Supported Row', pattern: 'pullH', equipment: ['machine', 'dumbbell'], primary: 'Mid-back', compound: true, cue: 'Chest pinned to the pad, pull with your elbows, squeeze.' },
  { id: 'inverted-row', name: 'Inverted Row', pattern: 'pullH', equipment: ['bodyweight'], primary: 'Back · biceps', compound: true, cue: 'Use a low bar or a sturdy table. Straight line from heels to head, chest to the bar.' },
  { id: 'band-row', name: 'Banded Row', pattern: 'pullH', equipment: ['bands'], primary: 'Back · biceps', compound: true, cue: 'Anchor the band, pull to your ribs, pause at the squeeze.' },

  // ---- vertical pull
  { id: 'pullup', name: 'Pull-Up', pattern: 'pullV', equipment: ['bodyweight'], primary: 'Lats · biceps', compound: true, cue: 'Needs a bar. Start from a dead hang, pull your chest to the bar, control down.' },
  { id: 'lat-pulldown', name: 'Lat Pulldown', pattern: 'pullV', equipment: ['cable', 'machine'], primary: 'Lats', compound: true, cue: 'Slight lean back, pull the bar to your collarbone, elbows down.' },
  { id: 'assisted-pullup', name: 'Assisted Pull-Up', pattern: 'pullV', equipment: ['machine'], primary: 'Lats', compound: true, cue: 'Use the least assistance that lets you complete every rep cleanly.' },
  { id: 'band-pulldown', name: 'Banded Pulldown', pattern: 'pullV', equipment: ['bands'], primary: 'Lats', compound: true, cue: 'Anchor high, drive elbows to your ribs, slow return.' },

  // ---- lunge / unilateral
  { id: 'walking-lunge', name: 'Walking Lunge', pattern: 'lunge', equipment: ['dumbbell', 'bodyweight'], primary: 'Quads · glutes', compound: true, cue: 'Long step, knee tracks over toes, push through the whole foot.' },
  { id: 'split-squat', name: 'Bulgarian Split Squat', pattern: 'lunge', equipment: ['dumbbell', 'bodyweight'], primary: 'Quads · glutes', compound: true, cue: 'Rear foot elevated, front shin near vertical, own the bottom.' },
  { id: 'step-up', name: 'Step-Up', pattern: 'lunge', equipment: ['dumbbell', 'bodyweight'], primary: 'Glutes · quads', compound: true, cue: 'Drive through the top leg, don\u2019t push off the floor leg.' },
  { id: 'leg-extension', name: 'Leg Extension', pattern: 'lunge', equipment: ['machine'], primary: 'Quads', cue: 'Pause at the top, lower under control.' },
  { id: 'reverse-lunge', name: 'Reverse Lunge', pattern: 'lunge', equipment: ['dumbbell', 'bodyweight'], primary: 'Glutes · quads', compound: true, cue: 'Step back, keep the front foot flat, stand tall.' },

  // ---- shoulders / arms / core / calves
  { id: 'lateral-raise', name: 'Lateral Raise', pattern: 'shoulder', equipment: ['dumbbell', 'cable', 'machine'], primary: 'Side delts', cue: 'Lead with your elbows, stop at shoulder height, no swinging.' },
  { id: 'rear-delt-fly', name: 'Rear Delt Fly', pattern: 'shoulder', equipment: ['dumbbell', 'machine', 'cable'], primary: 'Rear delts', cue: 'Light load, elbows slightly bent, pull out and back.' },
  { id: 'face-pull', name: 'Face Pull', pattern: 'shoulder', equipment: ['cable', 'bands'], primary: 'Rear delts · rotators', cue: 'Pull to your forehead, thumbs back, pause at the end.' },
  { id: 'wall-slide', name: 'Wall Slide', pattern: 'shoulder', equipment: ['bodyweight'], primary: 'Shoulders · upper back', cue: 'Back against the wall, slide the arms overhead without shrugging or arching.' },
  { id: 'curl', name: 'Dumbbell Curl', pattern: 'arms', equipment: ['dumbbell', 'barbell', 'cable', 'bands'], primary: 'Biceps', cue: 'Elbows pinned, full stretch at the bottom, squeeze at the top.' },
  { id: 'hammer-curl', name: 'Hammer Curl', pattern: 'arms', equipment: ['dumbbell', 'cable'], primary: 'Biceps · forearms', cue: 'Neutral grip, no swing, control the lowering.' },
  { id: 'triceps-pushdown', name: 'Triceps Pushdown', pattern: 'arms', equipment: ['cable', 'bands'], primary: 'Triceps', cue: 'Elbows fixed, extend fully, resist the return.' },
  { id: 'skull-crusher', name: 'Skull Crusher', pattern: 'arms', equipment: ['dumbbell', 'barbell'], primary: 'Triceps', cue: 'Upper arms still, lower behind the head, extend hard.' },
  { id: 'dip', name: 'Parallel Bar Dip', pattern: 'arms', equipment: ['bodyweight'], primary: 'Chest · triceps', compound: true, cue: 'Lean forward for chest, stay upright for triceps, control depth.' },
  { id: 'diamond-pushup', name: 'Diamond Push-Up', pattern: 'arms', equipment: ['bodyweight'], primary: 'Triceps · chest', compound: true, cue: 'Hands under your chest, elbows tight, lower under control.' },
  { id: 'plank', name: 'Plank', pattern: 'core', equipment: ['bodyweight'], primary: 'Core', hold: true, cue: 'Squeeze glutes, tuck ribs, breathe. Stop when form breaks.' },
  { id: 'dead-bug', name: 'Dead Bug', pattern: 'core', equipment: ['bodyweight'], primary: 'Deep core', cue: 'Press your lower back into the floor the whole time.' },
  { id: 'hanging-knee-raise', name: 'Hanging Knee Raise', pattern: 'core', equipment: ['bodyweight', 'machine'], primary: 'Abs', cue: 'Curl your pelvis up, no swinging, lower slowly.' },
  { id: 'cable-crunch', name: 'Cable Crunch', pattern: 'core', equipment: ['cable', 'machine'], primary: 'Abs', cue: 'Flex your spine, hips fixed, exhale hard at the bottom.' },
  { id: 'side-plank', name: 'Side Plank', pattern: 'core', equipment: ['bodyweight'], primary: 'Obliques', hold: true, cue: 'Hold each side. Stack shoulders over hips, lift the bottom rib away from the floor.' },
  { id: 'standing-calf', name: 'Standing Calf Raise', pattern: 'calf', equipment: ['machine', 'dumbbell', 'bodyweight'], primary: 'Calves', cue: 'Full stretch at the bottom, pause at the top, no bouncing.' },
  { id: 'seated-calf', name: 'Seated Calf Raise', pattern: 'calf', equipment: ['machine', 'dumbbell'], primary: 'Calves', cue: 'Slow tempo, hold the top contraction for a second.' },

  // ---- easy cardio
  { id: 'brisk-walk', name: 'Brisk Walk', pattern: 'cardio', equipment: ['bodyweight'], primary: 'Heart and lungs · low impact', minutes: true, cue: 'Walk fast enough that you can talk but not sing.' },
  { id: 'cycling', name: 'Cycling', pattern: 'cardio', equipment: ['machine', 'bodyweight'], primary: 'Heart and lungs · legs · low impact', minutes: true, cue: 'Indoors or outdoors. Keep a pace where you can speak in full sentences.' },
  { id: 'easy-run', name: 'Easy Run', pattern: 'cardio', equipment: ['bodyweight'], primary: 'Heart and lungs · legs', minutes: true, vigorous: true, cue: 'Slow down until you can chat. Mix in walking whenever you need to.' },
  { id: 'swimming', name: 'Swimming', pattern: 'cardio', equipment: ['bodyweight'], primary: 'Whole body · low impact', minutes: true, cue: 'Any stroke. Rest at the wall as often as you like and count the whole session.' },
  { id: 'rowing', name: 'Rowing Machine', pattern: 'cardio', equipment: ['machine'], primary: 'Whole body · low impact', minutes: true, cue: 'Push with the legs first, then lean back, then pull. Reverse it on the way in.' },
  { id: 'elliptical', name: 'Elliptical', pattern: 'cardio', equipment: ['machine'], primary: 'Heart and lungs · low impact', minutes: true, cue: 'Stand tall, keep your heels down and hold a steady rhythm.' },
  { id: 'stair-climber', name: 'Stair Climber', pattern: 'cardio', equipment: ['machine'], primary: 'Heart and lungs · glutes', minutes: true, cue: 'Take full steps and keep your weight off the handrails.' },
  { id: 'hiking', name: 'Hiking', pattern: 'cardio', equipment: ['bodyweight'], primary: 'Heart and lungs · legs', minutes: true, cue: 'Pick a route with some hills and take short steps on the way up.' },
  { id: 'warm-up', name: 'Easy Warm-Up', pattern: 'warmup', equipment: ['bodyweight'], primary: 'Whole body', minutes: true, cue: 'Do the same activity slowly, and build up until you are warm and breathing deeper.' },
  { id: 'cool-down', name: 'Easy Cool-Down', pattern: 'cooldown', equipment: ['bodyweight'], primary: 'Whole body', minutes: true, cue: 'Slow right down until your breathing settles.' },

  // ---- intervals
  { id: 'interval-bike', name: 'Bike Intervals', pattern: 'intervals', equipment: ['machine', 'bodyweight'], primary: 'Fitness · legs · low impact', minutes: true, vigorous: true, cue: 'Hard should feel like 8 out of 10. Pedal easily between efforts.' },
  { id: 'interval-hill', name: 'Uphill Walk Intervals', pattern: 'intervals', equipment: ['bodyweight', 'machine'], primary: 'Fitness · glutes · low impact', minutes: true, vigorous: true, cue: 'Use a hill or a treadmill incline. Walk hard up, then easily on the flat.' },
  { id: 'interval-run', name: 'Run Intervals', pattern: 'intervals', equipment: ['bodyweight'], primary: 'Fitness · legs', minutes: true, vigorous: true, cue: 'Run hard but in control, never flat out. Walk or jog between efforts.' },
  { id: 'interval-row', name: 'Row Intervals', pattern: 'intervals', equipment: ['machine'], primary: 'Fitness · whole body', minutes: true, vigorous: true, cue: 'Drive with the legs and keep your back long. Paddle lightly between efforts.' },
  { id: 'interval-swim', name: 'Swim Intervals', pattern: 'intervals', equipment: ['bodyweight'], primary: 'Fitness · whole body · low impact', minutes: true, vigorous: true, cue: 'Swim hard, then rest at the wall until your breathing settles.' },

  // ---- yoga, Pilates and tai chi
  { id: 'yoga-flow', name: 'Yoga', pattern: 'yoga', equipment: ['bodyweight'], primary: 'Balance · flexibility', minutes: true, cue: 'Follow a class or your own flow. Ease out of anything that pinches.' },
  { id: 'pilates', name: 'Pilates', pattern: 'yoga', equipment: ['bodyweight'], primary: 'Core · control', minutes: true, cue: 'Slow, controlled reps. Quality matters more than range.' },
  { id: 'tai-chi', name: 'Tai Chi', pattern: 'yoga', equipment: ['bodyweight'], primary: 'Balance · coordination', minutes: true, cue: 'Move slowly, with soft knees and steady breathing.' },

  // ---- sport and classes
  { id: 'team-sport', name: 'Team Sport', pattern: 'sport', equipment: ['bodyweight'], primary: 'Fitness · agility', minutes: true, cue: 'Football, basketball, netball and similar. Warm up before you sprint or jump.' },
  { id: 'racket-sport', name: 'Racket Sport', pattern: 'sport', equipment: ['bodyweight'], primary: 'Fitness · agility', minutes: true, cue: 'Tennis, badminton, squash, padel or pickleball.' },
  { id: 'dance', name: 'Dance', pattern: 'sport', equipment: ['bodyweight'], primary: 'Fitness · coordination', minutes: true, cue: 'A class, a video or your kitchen all count.' },
  { id: 'martial-arts', name: 'Boxing or Martial Arts', pattern: 'sport', equipment: ['bodyweight'], primary: 'Fitness · whole body', minutes: true, cue: 'Log the active time, including pads, drills and sparring.' },
  { id: 'climbing', name: 'Climbing', pattern: 'sport', equipment: ['bodyweight'], primary: 'Grip · back · core', minutes: true, cue: 'Warm up on easy routes and rest your fingers between hard ones.' },
  { id: 'fitness-class', name: 'Fitness Class', pattern: 'sport', equipment: ['bodyweight'], primary: 'Fitness · whole body', minutes: true, cue: 'Spin, step, aqua or any other class.' },

  // ---- stretching
  { id: 'hip-flexor-stretch', name: 'Kneeling Hip Flexor Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Front of hips', stretch: true, cue: 'Half kneel, tuck your pelvis under and shift forward. Hold each side.' },
  { id: 'hamstring-stretch', name: 'Hamstring Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Back of thighs', stretch: true, cue: 'One heel forward, soft knee, hinge with a long back. Hold each side.' },
  { id: 'calf-stretch', name: 'Wall Calf Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Calves', stretch: true, cue: 'Back leg straight, heel down, lean into the wall. Hold each side.' },
  { id: 'doorway-stretch', name: 'Doorway Chest Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Chest · front of shoulders', stretch: true, cue: 'Forearms on the frame, step through until you feel a gentle pull.' },
  { id: 'figure-four', name: 'Figure-Four Glute Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Glutes', stretch: true, cue: 'On your back, ankle over the other knee, draw the leg in. Hold each side.' },
  { id: 'childs-pose', name: 'Child’s Pose', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Back · lats', stretch: true, cue: 'Sit back towards your heels, reach forward and breathe slowly.' },
  { id: 'quad-stretch', name: 'Standing Quad Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Front of thighs', stretch: true, cue: 'Hold a wall, heel towards your glutes, knees together. Hold each side.' },
  { id: 'thoracic-rotation', name: 'Open Book Rotation', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Upper back', stretch: true, cue: 'On your side with knees bent, open the top arm and follow it with your eyes. Hold each side.' },
  { id: 'cross-body-stretch', name: 'Cross-Body Shoulder Stretch', pattern: 'stretch', equipment: ['bodyweight'], primary: 'Back of shoulders', stretch: true, cue: 'Draw one arm across your chest without shrugging. Hold each side.' },
]

const ACTIVITY_PATTERNS: Pattern[] = ['cardio', 'warmup', 'intervals', 'cooldown', 'yoga', 'sport', 'stretch']
export const isActivity = (pattern: Pattern): pattern is ActivityPattern => ACTIVITY_PATTERNS.includes(pattern)

/** Lifts need the right kit. Anyone can choose any activity. */
export function canDo(ex: Exercise, equipment: 'gym' | 'home' | 'bodyweight'): boolean {
  return isActivity(ex.pattern) || ex.equipment.some((q) => EQUIP_SETS[equipment].includes(q))
}

/** Equipment that each training environment can actually load. */
export const EQUIP_SETS: Record<'gym' | 'home' | 'bodyweight', Equip[]> = {
  gym: ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'bands'],
  home: ['dumbbell', 'bands', 'bodyweight'],
  bodyweight: ['bodyweight'],
}

/** Preference order when several exercises match a pattern. */
const EQUIP_PREF: Record<'gym' | 'home' | 'bodyweight', Equip[]> = {
  gym: ['barbell', 'machine', 'cable', 'dumbbell', 'bands', 'bodyweight'],
  home: ['dumbbell', 'bands', 'bodyweight'],
  bodyweight: ['bodyweight'],
}

export type DayType =
  | 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'arms' | 'circuit'
  | 'cardio' | 'intervals' | 'yoga' | 'sport' | 'stretch'

export type DayGroup = 'Lifting' | 'Cardio' | 'Flexibility and sport'
export const DAY_INFO: Record<DayType, { label: string; group: DayGroup; focus: string }> = {
  full: { label: 'Full Body', group: 'Lifting', focus: 'Every major muscle' },
  upper: { label: 'Upper Body', group: 'Lifting', focus: 'Chest, back, shoulders, arms' },
  lower: { label: 'Lower Body', group: 'Lifting', focus: 'Legs, glutes, calves' },
  push: { label: 'Push', group: 'Lifting', focus: 'Chest, shoulders, triceps' },
  pull: { label: 'Pull', group: 'Lifting', focus: 'Back, rear delts, biceps' },
  legs: { label: 'Legs', group: 'Lifting', focus: 'Quads, glutes, hamstrings' },
  arms: { label: 'Shoulders and Arms', group: 'Lifting', focus: 'Shoulders, biceps, triceps' },
  circuit: { label: 'Circuit', group: 'Lifting', focus: 'Full body with short rests' },
  cardio: { label: 'Easy Cardio', group: 'Cardio', focus: 'Steady, at a pace you can talk' },
  intervals: { label: 'Intervals', group: 'Cardio', focus: 'Short hard efforts with easy breaks' },
  yoga: { label: 'Yoga or Pilates', group: 'Flexibility and sport', focus: 'Balance, control and flexibility' },
  stretch: { label: 'Stretching', group: 'Flexibility and sport', focus: 'Whole-body flexibility' },
  sport: { label: 'Sport or Class', group: 'Flexibility and sport', focus: 'Something you enjoy' },
}
export const isLifting = (type: DayType) => DAY_INFO[type].group === 'Lifting'

/** Workout types where the person also picks what they do. */
export const ACTIVITY_CHOICE: Partial<Record<DayType, ActivityPattern>> = {
  cardio: 'cardio', intervals: 'intervals', yoga: 'yoga', sport: 'sport',
}
export type PlanGoal = 'fat' | 'muscle' | 'recomp' | 'strength'

export const DAY_SLOTS: Record<DayType, Pattern[]> = {
  full: ['squat', 'pushH', 'pullV', 'hinge', 'pushV', 'pullH', 'core'],
  upper: ['pushH', 'pullV', 'pushV', 'pullH', 'shoulder', 'arms', 'core'],
  lower: ['squat', 'hinge', 'lunge', 'calf', 'core', 'arms'],
  push: ['pushH', 'pushV', 'shoulder', 'arms', 'core'],
  pull: ['pullV', 'pullH', 'shoulder', 'arms', 'core'],
  legs: ['squat', 'hinge', 'lunge', 'calf', 'core'],
  arms: ['pushV', 'arms', 'arms', 'shoulder', 'arms', 'arms', 'core'],
  circuit: ['squat', 'pushH', 'pullH', 'lunge', 'hinge', 'core'],
  cardio: ['cardio'],
  intervals: ['warmup', 'intervals', 'cooldown'],
  yoga: ['yoga'],
  sport: ['sport'],
  stretch: ['stretch', 'stretch', 'stretch', 'stretch', 'stretch', 'stretch'],
}

/** Goals change the session template: strength days are shorter and
 *  compound-led; hypertrophy days add isolation volume; fat-loss and
 *  recomposition days keep more full-body movement. */
export const GOAL_DAY_SLOTS: Record<PlanGoal, Partial<Record<DayType, Pattern[]>>> = {
  strength: {
    full: ['squat', 'pushH', 'hinge', 'pullV', 'pushV', 'core'],
    upper: ['pushH', 'pullV', 'pushV', 'pullH', 'arms', 'core'],
    lower: ['squat', 'hinge', 'lunge', 'calf', 'core'],
    push: ['pushH', 'pushV', 'shoulder', 'arms'],
    pull: ['pullV', 'pullH', 'shoulder', 'arms'],
    legs: ['squat', 'hinge', 'lunge', 'calf', 'core'],
  },
  muscle: {
    full: ['squat', 'pushH', 'pullV', 'hinge', 'pushV', 'pullH', 'shoulder', 'arms'],
    upper: ['pushH', 'pullV', 'pushV', 'pullH', 'shoulder', 'arms', 'arms', 'core'],
    lower: ['squat', 'hinge', 'lunge', 'calf', 'core', 'arms'],
    push: ['pushH', 'pushH', 'pushV', 'shoulder', 'arms', 'arms'],
    pull: ['pullV', 'pullH', 'pullH', 'shoulder', 'arms', 'core'],
    legs: ['squat', 'hinge', 'lunge', 'calf', 'core', 'core'],
  },
  fat: {
    full: ['squat', 'pushH', 'pullV', 'hinge', 'pushV', 'pullH', 'lunge', 'core'],
    upper: ['pushH', 'pullV', 'pushV', 'pullH', 'shoulder', 'arms', 'core'],
    lower: ['squat', 'hinge', 'lunge', 'calf', 'arms', 'core'],
    push: ['pushH', 'pushV', 'shoulder', 'arms', 'core'],
    pull: ['pullV', 'pullH', 'shoulder', 'arms', 'core'],
    legs: ['squat', 'hinge', 'lunge', 'calf', 'core'],
  },
  recomp: {},
}

export function slotsFor(type: DayType, goal: PlanGoal): Pattern[] {
  return GOAL_DAY_SLOTS[goal][type] ?? DAY_SLOTS[type]
}

/** Goal-first exercise ordering. Equipment availability is still applied on
 *  top, so a home or bodyweight setup always gets a valid movement. */
const GOAL_PICKS: Record<PlanGoal, Partial<Record<Pattern, string[]>>> = {
  strength: {
    squat: ['back-squat', 'front-squat', 'leg-press', 'hack-squat', 'goblet-squat', 'bw-squat'],
    hinge: ['deadlift', 'rdl', 'trap-bar', 'hip-thrust', 'db-rdl', 'back-extension', 'glute-bridge', 'good-morning'],
    pushH: ['bench', 'incline-db', 'db-bench', 'machine-press', 'pushup', 'band-press', 'cable-fly'],
    pushV: ['ohp', 'db-ohp', 'machine-shoulder', 'pike-pushup', 'band-ohp'],
    pullH: ['barbell-row', 'chest-supported-row', 'cable-row', 'db-row', 'inverted-row', 'band-row'],
    pullV: ['pullup', 'lat-pulldown', 'assisted-pullup', 'band-pulldown'],
    lunge: ['split-squat', 'walking-lunge', 'reverse-lunge', 'step-up', 'leg-extension'],
    shoulder: ['face-pull', 'lateral-raise', 'rear-delt-fly', 'wall-slide'],
    arms: ['dip', 'curl', 'triceps-pushdown', 'hammer-curl', 'skull-crusher', 'diamond-pushup'],
    core: ['hanging-knee-raise', 'plank', 'cable-crunch', 'dead-bug', 'side-plank'],
    calf: ['standing-calf', 'seated-calf'],
  },
  muscle: {
    squat: ['hack-squat', 'leg-press', 'back-squat', 'goblet-squat', 'front-squat', 'bw-squat', 'band-squat'],
    hinge: ['hip-thrust', 'rdl', 'db-rdl', 'deadlift', 'back-extension', 'good-morning', 'glute-bridge', 'trap-bar'],
    pushH: ['incline-db', 'db-bench', 'machine-press', 'bench', 'cable-fly', 'pushup', 'band-press'],
    pushV: ['db-ohp', 'machine-shoulder', 'ohp', 'pike-pushup', 'band-ohp'],
    pullH: ['chest-supported-row', 'cable-row', 'db-row', 'barbell-row', 'band-row', 'inverted-row'],
    pullV: ['lat-pulldown', 'pullup', 'assisted-pullup', 'band-pulldown'],
    lunge: ['leg-extension', 'split-squat', 'walking-lunge', 'step-up', 'reverse-lunge'],
    shoulder: ['lateral-raise', 'rear-delt-fly', 'face-pull', 'wall-slide'],
    arms: ['curl', 'triceps-pushdown', 'hammer-curl', 'skull-crusher', 'dip', 'diamond-pushup'],
    core: ['cable-crunch', 'hanging-knee-raise', 'dead-bug', 'plank', 'side-plank'],
    calf: ['seated-calf', 'standing-calf'],
  },
  fat: {
    squat: ['goblet-squat', 'bw-squat', 'leg-press', 'back-squat', 'hack-squat', 'band-squat', 'front-squat'],
    hinge: ['db-rdl', 'glute-bridge', 'hip-thrust', 'rdl', 'back-extension', 'deadlift', 'good-morning'],
    pushH: ['pushup', 'db-bench', 'machine-press', 'band-press', 'incline-db', 'bench', 'cable-fly'],
    pushV: ['db-ohp', 'pike-pushup', 'machine-shoulder', 'ohp', 'band-ohp'],
    pullH: ['inverted-row', 'db-row', 'cable-row', 'band-row', 'chest-supported-row', 'barbell-row'],
    pullV: ['assisted-pullup', 'lat-pulldown', 'band-pulldown', 'pullup'],
    lunge: ['walking-lunge', 'reverse-lunge', 'step-up', 'split-squat', 'leg-extension'],
    shoulder: ['face-pull', 'lateral-raise', 'rear-delt-fly', 'wall-slide'],
    arms: ['diamond-pushup', 'dip', 'triceps-pushdown', 'curl', 'hammer-curl', 'skull-crusher'],
    core: ['dead-bug', 'plank', 'side-plank', 'hanging-knee-raise', 'cable-crunch'],
    calf: ['standing-calf', 'seated-calf'],
  },
  recomp: {},
}

export interface DaySpec { name: string; type: DayType; focus: string }
export const SPLITS: Record<number, DaySpec[]> = {
  1: [{ name: 'Full Body', type: 'full', focus: 'Whole body, once a week' }],
  2: [
    { name: 'Full Body A', type: 'full', focus: 'Squat & press' },
    { name: 'Full Body B', type: 'full', focus: 'Hinge & pull' },
  ],
  3: [
    { name: 'Full Body A', type: 'full', focus: 'Squat focus' },
    { name: 'Full Body B', type: 'full', focus: 'Hinge focus' },
    { name: 'Full Body C', type: 'full', focus: 'Pull focus' },
  ],
  4: [
    { name: 'Upper A', type: 'upper', focus: 'Horizontal emphasis' },
    { name: 'Lower A', type: 'lower', focus: 'Squat emphasis' },
    { name: 'Upper B', type: 'upper', focus: 'Vertical emphasis' },
    { name: 'Lower B', type: 'lower', focus: 'Hinge emphasis' },
  ],
  5: [
    { name: 'Push', type: 'push', focus: 'Chest, shoulders, triceps' },
    { name: 'Pull', type: 'pull', focus: 'Back, rear delts, biceps' },
    { name: 'Legs', type: 'legs', focus: 'Quads, glutes, hamstrings' },
    { name: 'Upper', type: 'upper', focus: 'Full upper body' },
    { name: 'Lower', type: 'lower', focus: 'Full lower body' },
  ],
  6: [
    { name: 'Push A', type: 'push', focus: 'Chest-led' },
    { name: 'Pull A', type: 'pull', focus: 'Width-led' },
    { name: 'Legs A', type: 'legs', focus: 'Squat-led' },
    { name: 'Push B', type: 'push', focus: 'Shoulder-led' },
    { name: 'Pull B', type: 'pull', focus: 'Thickness-led' },
    { name: 'Legs B', type: 'legs', focus: 'Hinge-led' },
  ],
}

/** One workout in a week the person arranged themselves. */
export interface WeekDay { type: DayType; activity?: string }

export type PresetId = 'auto' | 'full' | 'ppl' | 'mixed' | 'cardio' | 'gentle'
const cycle = (types: DayType[], n: number): WeekDay[] => Array.from({ length: n }, (_, i) => ({ type: types[i % types.length] }))
const first = (types: DayType[], n: number): WeekDay[] => types.slice(0, n).map((type) => ({ type }))

/** Ready-made weeks. `week` is undefined when the goal should decide. */
export const PRESETS: { id: PresetId; label: string; desc: string; days: [number, number]; week: (n: number) => WeekDay[] | undefined }[] = [
  { id: 'auto', label: 'Best for my goal', desc: 'Lifting, split to suit your days', days: [1, 6], week: () => undefined },
  { id: 'mixed', label: 'Lifting and cardio', desc: 'A balance of strength and fitness', days: [2, 6],
    week: (n) => first(n < 5 ? ['full', 'cardio', 'full', 'cardio'] : ['upper', 'cardio', 'lower', 'intervals', 'full', 'cardio'], n) },
  { id: 'cardio', label: 'Mostly cardio', desc: 'Fitness first, with strength to back it up', days: [2, 6],
    week: (n) => first(['cardio', 'full', 'intervals', 'full', 'cardio', 'cardio'], n) },
  { id: 'gentle', label: 'Low impact', desc: 'Walking, yoga, stretching and light strength', days: [2, 6],
    week: (n) => first(['cardio', 'full', 'yoga', 'full', 'cardio', 'stretch'], n).map((d) => (d.type === 'cardio' ? { ...d, activity: 'brisk-walk' } : d)) },
  { id: 'full', label: 'Full body', desc: 'The same muscles every time you lift', days: [2, 4], week: (n) => cycle(['full'], n) },
  { id: 'ppl', label: 'Push, pull, legs', desc: 'One area each day', days: [3, 6], week: (n) => cycle(['push', 'pull', 'legs'], n) },
]
export const presetWeek = (id: PresetId, days: number): WeekDay[] | undefined => {
  const p = PRESETS.find((x) => x.id === id)
  return p && days >= p.days[0] && days <= p.days[1] ? p.week(days) : undefined
}

/** Names and focus for each day, adding A, B and C when a type repeats. */
export function weekSpec(week: WeekDay[]): DaySpec[] {
  const total: Partial<Record<DayType, number>> = {}
  for (const d of week) total[d.type] = (total[d.type] ?? 0) + 1
  const seen: Partial<Record<DayType, number>> = {}
  return week.map(({ type }) => {
    const i = seen[type] ?? 0
    seen[type] = i + 1
    const { label, focus } = DAY_INFO[type]
    return { name: total[type]! > 1 ? `${label} ${String.fromCharCode(65 + i)}` : label, type, focus }
  })
}

/** Pick an exercise for a slot, varying between same-type days (A/B) and
 *  biasing the order toward the training goal. */
export function pickExercise(
  pattern: Pattern,
  equipment: ('gym' | 'home' | 'bodyweight'),
  variant = 0,
  exclude: string[] = [],
  goal: PlanGoal = 'recomp',
  muscle?: 'Biceps' | 'Triceps',
): Exercise | null {
  const pref = EQUIP_PREF[equipment]
  const goalOrder = GOAL_PICKS[goal][pattern] ?? []
  const pool = EXERCISES.filter(
    (e) => e.pattern === pattern && canDo(e, equipment) && !exclude.includes(e.id) && (!muscle || e.primary.includes(muscle)),
  )
  if (!pool.length) return null
  const score = (e: Exercise) => {
    const best = Math.min(...e.equipment.map((q) => pref.indexOf(q)).filter((i) => i >= 0))
    const goalRank = goalOrder.indexOf(e.id)
    return (goalRank >= 0 ? goalRank * 2 : 80) + (e.compound ? 0 : 10) + (best === Infinity ? 20 : best)
  }
  // Activities keep the order they are listed in: gentlest first.
  const sorted = isActivity(pattern) ? pool : [...pool].sort((a, b) => score(a) - score(b))
  return sorted[variant % sorted.length]
}

export const PATTERN_LABEL: Record<Pattern, string> = {
  squat: 'Squat', hinge: 'Hinge', pushH: 'Horizontal push', pushV: 'Vertical push',
  pullH: 'Horizontal pull', pullV: 'Vertical pull', lunge: 'Single leg',
  shoulder: 'Shoulder', arms: 'Arms', core: 'Core', calf: 'Calves',
  cardio: 'Cardio', warmup: 'Warm-up', intervals: 'Intervals', cooldown: 'Cool-down',
  yoga: 'Yoga and Pilates', sport: 'Sport', stretch: 'Stretch',
}
