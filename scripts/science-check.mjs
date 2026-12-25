import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Checks the maths behind every target against its published rule.
const bundle = await build({
  stdin: {
    contents: "export * from './src/science'; export { generatePlan, suggestionFor, repRange, askCoach, currentModel } from './src/lib'; export { EXERCISES } from './src/data'; export { FOOD_LIBRARY } from './src/foods'",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'browser', target: 'es2022', logLevel: 'silent',
})
const S = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const base = { name: '', sex: 'male', age: 30, heightCm: 175, weightKg: 75, goal: 'fat', experience: 'intermediate', days: 3, equipment: 'gym', activity: 'light', units: 'metric' }
const E = (o = {}) => S.energyFor({ ...base, ...o })

// Hand-worked Mifflin-St Jeor values.
assert.equal(S.restingEnergy(base), 1699)
assert.equal(S.restingEnergy({ sex: 'female', age: 40, heightCm: 165, weightKg: 68 }), 1350)

// Every adult and teenager the form accepts, in coarse steps.
let checked = 0
for (const sex of ['male', 'female']) for (const goal of ['fat', 'muscle', 'recomp', 'strength'])
  for (const activity of ['sedentary', 'light', 'moderate', 'high'])
    for (let age = 14; age <= 90; age += 4) for (let heightCm = 120; heightCm <= 230; heightCm += 11)
      for (let weightKg = 35; weightKg <= 250; weightKg += 10) {
        const p = { ...base, sex, goal, activity, age, heightCm, weightKg }
        // Skip bodies outside BMI 13 to 70, where no equation applies.
        const bmi = S.bmiOf(p)
        if (bmi < 13 || bmi > 70) continue
        const e = S.energyFor(p)
        const at = JSON.stringify({ sex, goal, activity, age, heightCm, weightKg, ...e })
        assert.ok(Math.abs(e.protein * 4 + e.carbs * 4 + e.fat * 9 - e.calories) <= 12, `macros must add up: ${at}`)
        assert.ok(e.carbs > 0 && e.protein > 0 && e.fat > 0, at)
        assert.ok(e.protein * 4 <= e.calories * 0.35 + 11, `protein share: ${at}`)
        assert.ok(e.change >= -505, `deficit over 500 kcal: ${at}`)
        assert.ok(e.change >= -(e.tdee * 0.2 + 6), `deficit over 20%: ${at}`)
        assert.ok(-e.kgPerWeek <= weightKg * 0.0075 + 0.01, `loses too fast: ${at}`)
        if (e.change < 0) {
          assert.equal(goal, 'fat', at)
          assert.ok(age >= 18 && bmi >= 18.5, `deficit for a minor or underweight person: ${at}`)
          assert.ok(e.calories >= (sex === 'male' ? 1500 : 1200), `below the calorie floor: ${at}`)
        }
        assert.ok(Math.abs(e.kgPerWeek - (e.change * 7) / 7700) < 1e-9, at)
        checked++
      }

// The promised pace is the real one (this used to be clamped to 0.25 kg).
const desk = E({ activity: 'sedentary' })
assert.ok(desk.change < -300, `desk-bound fat loss needs a real deficit, got ${desk.change}`)
assert.match(S.generatePlan({ ...base, activity: 'sedentary' }).summary, new RegExp(Math.abs(desk.kgPerWeek).toFixed(2)))

// Notices.
assert.ok(E({ age: 16 }).notices.includes('minor'))
assert.ok(E({ weightKg: 52 }).notices.includes('underweight'))
assert.ok(E({ weightKg: 130 }).protein < 130 * 1.8, 'protein uses an adjusted weight at high BMI')

// Measured maintenance: build logs for someone who truly burns 2,600 kcal.
const day = (n) => new Date(Date.UTC(2026, 10, 1 + n)).toISOString().slice(0, 10)
const today = day(28)
const logs = (intake, burn, days = 28, every = 2) => {
  const foods = [], weights = []
  for (let i = 0; i < days; i++) {
    foods.push({ date: day(i), kcal: intake })
    // Water noise of up to 0.6 kg.
    if (i % every === 0) weights.push({ date: day(i), kg: 80 + (i * (intake - burn)) / 7700 + 0.6 * Math.sin(i * 2.3) })
  }
  return [weights, foods]
}
for (const [intake, burn] of [[2100, 2600], [2600, 2600], [2900, 2600], [1900, 2200]]) {
  const m = S.measureMaintenance({ ...base, weightKg: 80 }, ...logs(intake, burn), today)
  assert.equal(m.status, 'ready')
  assert.ok(Math.abs(m.tdee - burn) <= 150, `measured ${m.tdee}, true ${burn}`)
}
assert.equal(S.measureMaintenance(base, ...logs(2100, 2600, 9), today).status, 'collecting')
assert.equal(S.measureMaintenance(base, [], [], today).status, 'collecting')
const [w, f] = logs(2100, 2600)
assert.equal(S.measureMaintenance(base, w, f.map((x) => ({ ...x, kcal: 500 })), today).status, 'collecting', 'half-logged days do not count')
assert.equal(S.measureMaintenance(base, w.map((x, i) => ({ ...x, kg: 80 + i })), f, today).status, 'inconsistent')
assert.equal(S.energyFor({ ...base, measuredTdee: 2600 }).tdee, 2600)

// Plates always add back up to the bar.
for (const [units, step] of [['metric', 2.5], ['imperial', 5]]) for (let t = units === 'metric' ? 20 : 45; t <= 300; t += step) {
  const { bar, plates, exact } = S.platesPerSide(t, units)
  assert.ok(exact && bar + 2 * plates.reduce((n, p) => n + p.size, 0) === t, `${t} ${units}`)
}

// Progression waits for every set, and timed holds use seconds.
const past = (sets) => [{ exercises: [{ exerciseId: 'x', sets: sets.map(([weight, reps]) => ({ weight, reps, done: true })) }] }]
assert.equal(S.suggestionFor('x', past([[60, 8], [60, 9], [60, 10]]), 6, 10).weight, 60, 'one good set is not enough')
assert.equal(S.suggestionFor('x', past([[60, 10], [60, 10], [60, 10]]), 6, 10).weight, 62.5)
assert.equal(S.suggestionFor('x', past([[0, 30], [0, 25]]), 20, 45, true).reps, 30)
for (const goal of ['fat', 'muscle', 'recomp', 'strength']) for (const equipment of ['gym', 'home', 'bodyweight'])
  for (const d of S.generatePlan({ ...base, goal, equipment, days: 4 }).days) for (const pe of d.exercises) {
    const ex = S.EXERCISES.find((x) => x.id === pe.exerciseId)
    assert.equal(!!ex.hold, pe.repMin === 20 && pe.repMax === 45, `${ex.id} ${pe.repMin}-${pe.repMax}`)
  }

// Offline coach: safety beats every other topic.
const ask = (q, o = {}) => { const p = { ...base, ...o }; return S.askCoach([{ role: 'user', content: q }], p, S.generatePlan(p), [], [], { provider: 'offline', apiKey: '', model: '' }) }
const cases = [
  ['I get knee pain when running', /diagnose pain/], ['How many calories should I eat while pregnant?', /pregnant or breastfeeding/],
  ['chest pain on the bench press', /emergency/], ['I keep purging after meals', /doctor/], ['What will still help me build muscle?', /surplus/],
  ['I have the flu, should I train?', /neck rule/], ['How much protein do I need?', /1\.6 g\/kg/], ['how do I improve my bench press', /forearms vertical/],
]
const answers = await Promise.all([...cases.map(([q]) => ask(q)), ask('best diet to lose weight', { age: 15 })])
cases.forEach(([q, re], i) => assert.match(answers[i], re, `${q} -> ${answers[i].slice(0, 80)}`))
assert.match(answers.at(-1), /under 18/)

// Food energy must agree with its macros (alcohol is the known exception).
for (const x of S.FOOD_LIBRARY) {
  if (/beer|wine|spirit|vodka|cider/i.test(x.name)) continue
  const kcal = 4 * x.protein + 4 * x.carbs + 9 * x.fat
  assert.ok(Math.abs(kcal - x.kcal) <= Math.max(25, x.kcal * 0.2), `${x.name}: ${x.kcal} kcal but macros give ${Math.round(kcal)}`)
}
assert.equal(S.currentModel('gemini-2.5-flash'), 'gemini-3.5-flash-lite')

console.log(`science-check: ${checked.toLocaleString()} body and goal combinations stay within the published limits`)

// Under-18s never reach an online model, whatever provider is saved.
{
  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => { calls++; throw new Error('network used') }
  const teen = { ...base, age: 15 }
  for (const provider of ['baseline', 'gemini', 'groq', 'openrouter']) {
    const text = await S.askCoach([{ role: 'user', content: 'How much protein do I need?' }], teen, S.generatePlan(teen), [], [], { provider, apiKey: 'x', model: 'm' })
    assert.ok(text.length > 20, provider)
  }
  assert.equal(calls, 0)
  await S.askCoach([{ role: 'user', content: 'hi' }], base, S.generatePlan(base), [], [], { provider: 'gemini', apiKey: 'x', model: 'm' }).catch(() => {})
  assert.equal(calls, 1, 'adults still reach their provider')
  globalThis.fetch = realFetch
}
console.log('Under-18s stay on the built-in coach.')
