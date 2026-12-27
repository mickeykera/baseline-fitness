import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Checks that food advice respects diets and allergies, and only claims what the log shows.
const bundle = await build({
  stdin: {
    contents: "export * from './src/nutrition'; export * from './src/foods'; export { generatePlan, askCoach, todayISO, isoAddDays } from './src/lib'",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'browser', target: 'es2022', logLevel: 'silent',
})
const N = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const base = { name: '', sex: 'male', age: 30, heightCm: 175, weightKg: 75, goal: 'recomp', experience: 'intermediate', days: 3, equipment: 'gym', activity: 'light', units: 'metric' }
const today = N.todayISO()

// Every food and meal says what it contains, and nothing extra is listed.
const ids = N.FOOD_LIBRARY.map((f) => f.id)
assert.deepEqual(ids.filter((id) => N.CONTAINS[id] == null), [], 'foods without ingredients listed')
assert.deepEqual(Object.keys(N.CONTAINS).filter((id) => !ids.includes(id)), [], 'ingredients for foods that do not exist')
for (const m of N.MEAL_IDEAS) assert.ok(N.mealCodes(m.id) != null, `${m.id} has no ingredients`)

// Independent word check: a name or recipe that mentions an ingredient must be flagged for it.
const WORDS = {
  g: /bread|bagel|(?<!corn )tortilla|pasta(?! sauce)|couscous|barley|\boats?\b|oatmeal|beer|seitan|pretzel|granola|soy sauce|toast|porridge/i,
  d: /(?<!coconut |soy )\bmilk\b(?! chocolate)|cheese|yogurt|\bwhey\b|casein|butter(?!nut)|latte|ice cream|halloumi|feta|mozzarella|ricotta|skyr|cheddar|parmesan/i,
  e: /\beggs?\b|mayo/i, n: /almond|walnut|cashew|peanut|\bnuts?\b|granola/i, f: /salmon|tuna|\bcod\b|sardine|mackerel/i, s: /shrimp|prawn/i,
  y: /\bsoy\b|tofu|tempeh|edamame/i, t: /sesame|tahini|hummus|bagel/i, p: /\bpork\b|\bham\b/i, m: /chicken|turkey|beef|pork|\bham\b/i, h: /honey/i,
}
const text = (s) => s.replace(/(peanut|almond) butter/gi, '$1')
for (const [code, re] of Object.entries(WORDS)) {
  for (const f of N.FOOD_LIBRARY) if (re.test(text(f.name))) assert.ok(N.CONTAINS[f.id].includes(code), `${f.name} should be marked ${code}`)
  for (const m of N.MEAL_IDEAS) if (re.test(text(`${m.name} ${m.description}`))) assert.ok(N.mealCodes(m.id).includes(code), `${m.name} should be marked ${code}`)
}
const has = (re, id) => re.test(N.CONTAINS[id])
for (const f of N.FOOD_LIBRARY) if (f.tags.includes('vegan')) assert.ok(!has(/[mrxpfsdeh]/, f.id), `${f.name} is tagged vegan`)
for (const m of N.MEAL_IDEAS) {
  if (m.tags.includes('vegan')) assert.doesNotMatch(N.mealCodes(m.id), /[mrxpfsdeh]/, `${m.name} is tagged vegan`)
  const kcal = 4 * m.protein + 4 * m.carbs + 9 * m.fat
  assert.ok(Math.abs(kcal - m.kcal) <= m.kcal * 0.15, `${m.name}: ${m.kcal} kcal but macros give ${kcal}`)
}

// Nothing a person avoids may ever be suggested, for each diet with every pair of things to avoid.
const BAN = { any: '', pescatarian: 'mrxp', vegetarian: 'mrxpfs', vegan: 'mrxpfsdeh' }
const CODE = { gluten: 'g', dairy: 'd', egg: 'e', nuts: 'n', fish: 'f', shellfish: 's', soy: 'y', sesame: 't', pork: 'p' }
const avoids = Object.keys(CODE)
const pairs = [[], ...avoids.map((a) => [a]), ...avoids.flatMap((a, i) => avoids.slice(i + 1).map((b) => [a, b])), avoids]
const log = (id, qty, back) => N.foodItemToEntry(N.FOOD_BY_ID.get(id), { date: N.isoAddDays(today, -back), meal: 'lunch', qty })
const poor = [1, 2, 3, 4, 5].flatMap((d) => [log('white-rice', 5, d), log('lean-ham', 1, d), log('lean-beef', 2, d), log('cola', 2, d)])
let people = 0, suggestions = 0
for (const diet of Object.keys(BAN)) for (const avoid of pairs) for (const goal of ['fat', 'muscle']) {
  const p = { ...base, goal, diet, avoid }
  const plan = N.generatePlan(p)
  const banned = BAN[diet] + avoid.map((a) => CODE[a]).join('')
  const safe = (codes, what) => { suggestions++; assert.ok(codes != null && ![...codes].some((c) => banned.includes(c)), `${diet} avoiding ${avoid}: ${what}`) }
  const foods = [
    ...N.foodGroups(p, plan).flatMap((g) => g.foods), ...N.proteinFoods(p), ...N.fibreFoods(p),
    ...N.foodTips(p, plan, poor, today, 99).flatMap((t) => t.foods ?? []), ...N.foodSwaps(p, poor, today, 99).map((s) => s.to),
    ...plan.days.flatMap((d) => { const w = N.workoutFuel(d, 60, p); return [...w.beforeFoods, ...w.afterFoods] }),
  ]
  foods.forEach((f) => safe(N.CONTAINS[f.id], f.name))
  assert.ok(N.proteinFoods(p).length >= 2, `${diet} avoiding ${avoid}: too few protein foods`)
  for (const slot of ['breakfast', 'lunch', 'dinner', 'snack']) {
    const ideas = N.mealIdeasFor(p, { kcal: 2000, protein: 120 }, slot)
    ideas.forEach((m) => safe(N.mealCodes(m.id), m.name))
    if (avoid.length <= 1) assert.equal(ideas[0]?.slot, slot, `${diet} avoiding ${avoid}: no ${slot}`)
  }
  people++
}

// Tips follow the log.
const plan = N.generatePlan(base)
const tipIds = (foods, p = base) => N.foodTips(p, N.generatePlan(p), foods, today, 99).map((t) => t.id)
const days = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1)).flat()
assert.deepEqual(tipIds([]), [], 'no log, no claims')
assert.deepEqual(tipIds(days(2, (d) => [log('white-rice', 9, d)])), [], 'two days is not a pattern')
assert.deepEqual(tipIds([log('white-rice', 9, 0), log('white-rice', 9, 0), log('white-rice', 9, 0)]), [], 'today is not judged')
assert.deepEqual(tipIds(days(5, (d) => [log('banana', 1, d)])), [], 'half-logged days are ignored')
const rice = tipIds(days(5, (d) => [log('white-rice', 9, d)]))
for (const id of ['protein', 'fibre', 'veg', 'fish']) assert.ok(rice.includes(id), `rice only: ${id}`)
assert.ok(!rice.includes('low') && !rice.includes('processed') && !rice.includes('red'))
assert.ok(tipIds(days(5, (d) => [log('white-rice', 5, d)])).includes('low'))
const good = (d) => [log('chicken-breast', 3, d), log('salmon', 1.5, d), log('lentils', 2, d), log('broccoli', 2, d), log('apple', 2, d), log('brown-rice', 2, d), log('olive-oil', 2, d), log('oats', 1, d)]
assert.deepEqual(tipIds(days(6, good)), ['good'])
assert.ok(tipIds(days(3, (d) => [log('lean-beef', 2, d), log('white-rice', 7, d)])).includes('red'), '600 g of beef')
assert.ok(!tipIds(days(2, (d) => [log('lean-beef', 2, d), log('white-rice', 7, d)])).includes('red'), '400 g is within the advice')
const manual = days(5, (d) => [{ id: `m${d}`, date: N.isoAddDays(today, -d), name: 'Dinner out', kcal: 2300, protein: 160, carbs: 250, fat: 70, source: 'manual' }])
assert.deepEqual(tipIds(manual), ['good'], 'typed-in meals must not be read as having no vegetables, fish or fibre')
assert.ok(tipIds([], { ...base, diet: 'vegan' }).includes('b12'))
assert.ok(!tipIds(days(5, (d) => [log('white-rice', 9, d)]), { ...base, diet: 'vegetarian' }).includes('fish'))
assert.deepEqual([N.portions(N.FOOD_BY_ID.get('broccoli')), N.portions(N.FOOD_BY_ID.get('apple')), N.portions(N.FOOD_BY_ID.get('potato'))], [1.875, 1, 0])
for (const f of N.FOOD_LIBRARY) assert.doesNotMatch(N.foodNote(f, plan).text, /undefined|NaN|\bbad\b|guilt|junk|cheat/i)

// The built-in coach gives the same advice, and safety still wins.
const ask = (q, o = {}, foods = []) => { const p = { ...base, ...o }; return N.askCoach([{ role: 'user', content: q }], p, N.generatePlan(p), [], foods, { provider: 'offline', apiKey: '', model: '' }) }
const cases = [
  ['What should I eat before a workout?', {}, /Before: .*After: /s], ['foods high in protein', { diet: 'vegan' }, /Tofu/],
  ['Is white rice good for me?', {}, /260 kcal/], ['what should I eat for dinner', { diet: 'vegan' }, /chilli|curry|stir-fry/i],
  ['healthier alternative to white bread', {}, /whole-wheat bread/], ['can I change my types of workout?', {}, /Change my week/],
  ['how can I eat better?', {}, /Log your food for 3 days/], ['is chicken healthy while pregnant', {}, /pregnant or breastfeeding/],
  ['what should I eat after I binge and purge', {}, /dietitian/], ['best diet foods to get lean', { age: 15 }, /under 18/],
  ['How much protein do I need?', {}, /1\.6 g\/kg/], ['How much cardio should I do?', {}, /lifting days/], ['is creatine safe', {}, /3–5 g/],
]
const answers = await Promise.all(cases.map(([q, o]) => ask(q, o)))
cases.forEach(([q, , re], i) => assert.match(answers[i], re, `${q} -> ${answers[i].slice(0, 120)}`))
assert.doesNotMatch(answers[1] + answers[3], /chicken|whey|egg|yogurt|salmon/i, 'vegan answers')

console.log(`food-check: ${ids.length} foods and ${N.MEAL_IDEAS.length} meals classified; ${suggestions.toLocaleString()} suggestions for ${people} diets contain nothing avoided`)
