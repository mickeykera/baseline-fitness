import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Bundle the planner straight from TypeScript so this check runs without a
// separate compile step or a browser.
const bundle = await build({
  stdin: {
    contents: [
      "export { generatePlan, suggestionFor, isoAddDays, weekStart, kgToDisplay, round } from './src/lib'",
      "export { EXERCISES, EQUIP_SETS } from './src/data'",
    ].join('\n'),
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  logLevel: 'silent',
})

const mod = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
)
const { generatePlan, suggestionFor, isoAddDays, weekStart, kgToDisplay, round, EXERCISES, EQUIP_SETS } = mod

const goals = ['fat', 'muscle', 'recomp', 'strength']
const base = {
  name: 'Plan check',
  sex: 'male',
  age: 30,
  heightCm: 175,
  weightKg: 75,
  experience: 'intermediate',
  days: 3,
  equipment: 'gym',
  activity: 'light',
  units: 'metric',
}

const byId = new Map(EXERCISES.map((e) => [e.id, e]))

function signature(plan) {
  return plan.days
    .map((day) => day.exercises.map((e) => `${e.exerciseId}:${e.sets}:${e.repMin}-${e.repMax}`).join(','))
    .join('|')
}

function setTotal(plan) {
  return plan.days.reduce((n, d) => n + d.exercises.reduce((m, e) => m + e.sets, 0), 0)
}

let checked = 0

// 1. Every goal must produce a genuinely different plan at every split size.
for (const days of [1, 2, 3, 4, 5, 6]) {
  const plans = goals.map((goal) => generatePlan({ ...base, days, goal }))

  assert.equal(
    new Set(plans.map(signature)).size,
    goals.length,
    `${days} day(s): fat, muscle, recomp and strength must all produce different exercises or volume`,
  )

  const totals = plans.map(setTotal)
  assert.ok(
    new Set(totals).size >= 3,
    `${days} day(s): set totals should differ by goal, got ${totals.join(', ')}`,
  )

  for (const plan of plans) {
    assert.equal(plan.days.length, days, `${days} day(s): plan should contain ${days} sessions`)
    for (const day of plan.days) {
      assert.ok(day.exercises.length >= 4, `${days} day(s): ${day.name} is too short`)
      const ids = day.exercises.map((e) => e.exerciseId)
      assert.equal(new Set(ids).size, ids.length, `${days} day(s): ${day.name} repeats an exercise`)

      for (const entry of day.exercises) {
        const exercise = byId.get(entry.exerciseId)
        assert.ok(exercise, `Unknown exercise id: ${entry.exerciseId}`)
        assert.equal(exercise.pattern, entry.pattern, `${entry.exerciseId} does not match slot pattern`)
        assert.ok(entry.sets >= 2 && entry.sets <= 4, `${entry.exerciseId} has ${entry.sets} sets`)
        assert.ok(entry.repMin > 0 && entry.repMin <= entry.repMax, `${entry.exerciseId} has bad reps`)
      }
    }
  }

  checked += 1
}

// 2. Strength work stays heavy and low-rep; hypertrophy and fat-loss add reps.
const strength = generatePlan({ ...base, goal: 'strength' })
const muscle = generatePlan({ ...base, goal: 'muscle' })
const strongest = strength.days.at(0).exercises.find((e) => e.pattern === 'squat')
const hypertrophic = muscle.days.at(0).exercises.find((e) => e.pattern === 'squat')
assert.ok(strongest.repMax <= 6, 'strength squats should stay at or below 6 reps')
assert.ok(hypertrophic.repMax >= 8, 'muscle squats should reach at least 8 reps')
assert.ok(setTotal(muscle) > setTotal(strength), 'muscle plans should carry more total volume than strength')

// 3. Equipment choices must never invent unavailable gear.
for (const equipment of ['home', 'bodyweight']) {
  const allowed = EQUIP_SETS[equipment]
  for (const goal of goals) {
    const plan = generatePlan({ ...base, equipment, goal, days: 4 })
    for (const day of plan.days) {
      for (const entry of day.exercises) {
        const exercise = byId.get(entry.exerciseId)
        assert.ok(
          exercise.equipment.some((item) => allowed.includes(item)),
          `${equipment} plan chose ${exercise.id}, which needs ${exercise.equipment.join('/')}`,
        )
      }
    }
  }
}

// 4. Body measurements move the calorie targets, not the exercise menu.
const lighter = generatePlan({ ...base, goal: 'fat', weightKg: 60 })
const heavier = generatePlan({ ...base, goal: 'fat', weightKg: 95 })
assert.ok(heavier.calories > lighter.calories, 'heavier profiles should get more calories')
assert.ok(heavier.protein > lighter.protein, 'heavier profiles should get more protein')
assert.equal(signature(lighter), signature(heavier), 'body weight should not change exercise selection')

// 5. Hitting the top of the rep range must raise the load the logger shows.
const lastSet = (weight) => [{ exercises: [{ exerciseId: 'x', sets: [{ weight, reps: 12, done: true }] }] }]
for (let kg = 2.5; kg <= 200; kg += 2.5) {
  const next = round(suggestionFor('x', lastSet(kg), 8, 12).weight, 2.5)
  assert.ok(next > kg, `${kg} kg should progress, got ${next}`)
}
for (let lb = 5; lb <= 400; lb += 5) {
  const stored = Math.round((lb / 2.2046226218) * 10) / 10
  const next = round(kgToDisplay(suggestionFor('x', lastSet(stored), 8, 12).weight, 'imperial'), 5)
  assert.ok(next > lb, `${lb} lb should progress, got ${next}`)
}

// 6. Calendar maths must not depend on the device time zone.
for (const tz of ['UTC', 'Pacific/Auckland', 'Pacific/Kiritimati', 'America/Los_Angeles']) {
  process.env.TZ = tz
  assert.equal(isoAddDays('2026-12-25', 0), '2026-12-25', `${tz}: adding zero days`)
  assert.equal(isoAddDays('2026-12-31', 1), '2027-01-01', `${tz}: crossing a year`)
  assert.equal(weekStart('2026-12-25'), '2026-12-21', `${tz}: Monday week start`)
}

console.log(
  `plan-check: ${checked * goals.length} plans across ${checked} split sizes are goal-specific, ` +
    `equipment-safe and within volume bounds`,
)
