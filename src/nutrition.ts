import {
  FOOD_BY_ID, FOOD_LIBRARY, MEAL_IDEAS, MEAL_PARTS, suggestedMealSlot, type FoodItem, type MealIdea,
} from './foods'
import { isLifting, EXERCISES } from './data'
import type { Avoid, Diet, FoodEntry, MealSlot, Plan, PlanDay, Profile } from './lib'
import { proteinWeight, restingEnergy, type SourceId } from './science'

/* Food advice from fixed rules, so it works offline and every claim can be
   traced. It describes foods by what they offer and never by guilt. */

export const DIETS: { id: Diet; label: string }[] = [
  { id: 'any', label: 'I eat everything' }, { id: 'pescatarian', label: 'Fish, no meat' },
  { id: 'vegetarian', label: 'Vegetarian' }, { id: 'vegan', label: 'Vegan' },
]
export const AVOIDS: { id: Avoid; label: string }[] = [
  { id: 'gluten', label: 'Gluten' }, { id: 'dairy', label: 'Dairy' }, { id: 'egg', label: 'Egg' },
  { id: 'nuts', label: 'Nuts and peanuts' }, { id: 'fish', label: 'Fish' }, { id: 'shellfish', label: 'Shellfish' },
  { id: 'soy', label: 'Soya' }, { id: 'sesame', label: 'Sesame' }, { id: 'pork', label: 'Pork' },
]

/* ---------------------------------------------------------- what is in food */

/** m meat, r red meat, x processed meat, p pork, f fish, s shellfish, d dairy,
 *  e egg, g gluten, n nuts or peanuts, y soya, t sesame, h honey, a alcohol. */
type Code = 'm' | 'r' | 'x' | 'p' | 'f' | 's' | 'd' | 'e' | 'g' | 'n' | 'y' | 't' | 'h' | 'a'

/** What each food contains, or commonly contains when shop-bought. Every
 *  library food must be listed: the checks fail if one is missing. */
export const CONTAINS: Record<string, string> = {
  'chicken-breast': 'm', 'chicken-thigh': 'm', 'turkey-breast': 'm', 'lean-beef': 'mr', 'ground-beef': 'mr',
  'pork-tenderloin': 'mrp', salmon: 'f', 'tuna-canned': 'fy', 'tuna-pouch': 'fy', cod: 'f', shrimp: 's',
  sardines: 'f', mackerel: 'f', egg: 'e', 'egg-white': 'e', 'greek-yogurt-0': 'd', 'greek-yogurt-2': 'd',
  'cottage-cheese': 'd', skyr: 'd', cheddar: 'd', mozzarella: 'd', feta: 'd', halloumi: 'd', ricotta: 'd',
  'milk-2': 'd', 'milk-skim': 'd', 'soy-milk': 'y', whey: 'dy', casein: 'dy', 'pea-protein': '',
  'protein-bar': 'dyegn', 'protein-shake': 'dy', 'turkey-slices': 'mxg', 'lean-ham': 'mrxpg', 'beef-jerky': 'mrxgy',
  'tofu-firm': 'y', tempeh: 'yg', edamame: 'y', seitan: 'gy', lentils: '', chickpeas: '', 'black-beans': '', 'kidney-beans': '',
  'white-rice': '', 'brown-rice': '', quinoa: '', oats: 'g', oatmeal: 'g', 'whole-wheat-bread': 'gy', 'white-bread': 'gy',
  sourdough: 'g', bagel: 'gyt', 'tortilla-wheat': 'g', 'tortilla-corn': '', pasta: 'g', 'pasta-whole': 'g', couscous: 'g',
  potato: '', 'sweet-potato': '', mash: 'd', 'rice-cakes': '', 'cream-of-rice': '', buckwheat: '', barley: 'g',
  'high-protein-cereal': 'gyd', granola: 'gnh',
  banana: '', apple: '', orange: '', strawberries: '', blueberries: '', raspberries: '', grapes: '', mango: '',
  pineapple: '', kiwi: '', 'mixed-berries': '', avocado: '', broccoli: '', spinach: '', kale: '', 'bell-pepper': '',
  carrot: '', tomato: '', cucumber: '', 'green-beans': '', asparagus: '', zucchini: '', 'salad-greens': '',
  mushrooms: '', onion: '', 'cauliflower-rice': '', 'roast-veg': '',
  'olive-oil': '', 'avocado-oil': '', butter: 'd', 'peanut-butter': 'n', 'almond-butter': 'n', almonds: 'n', walnuts: 'n',
  cashews: 'n', 'mixed-nuts': 'n', chia: '', flax: '', 'pumpkin-seeds': '', hummus: 't', guacamole: '', mayo: 'e',
  ranch: 'dey', tahini: 't', 'coconut-milk': '', honey: 'h', jam: '', 'soy-sauce': 'yg', marinara: '', salsa: '',
  coffee: '', latte: 'd', 'orange-juice': '', cola: '', 'diet-soda': '', beer: 'ga', wine: 'a', electrolyte: '',
  'dark-chocolate': 'yd', 'milk-chocolate': 'ydn', popcorn: '', pretzels: 'g', 'potato-chips': '', 'ice-cream': 'de',
  'protein-cookie': 'gdeyn', 'rice-pudding': 'd', 'fruit-nuts': 'n',
}

/** Meals written by hand rather than built from the library. */
export const MEAL_CONTAINS: Record<string, string> = {
  'protein-oats': 'dyg', 'yogurt-bowl': 'dgnh', 'egg-toast': 'egy', 'chicken-rice-bowl': 'myg', 'salmon-potato': 'f',
  'tofu-stirfry': 'ygt', 'beef-burrito-bowl': 'mr', 'cottage-cheese-plate': 'dn', 'protein-shake-meal': 'dy',
  'chickpea-curry': '', 'turkey-wrap': 'mdg', 'lentil-bolognese': 'gd',
}

const DIET_BLOCKS: Record<Diet, string> = { any: '', pescatarian: 'mrxp', vegetarian: 'mrxpfs', vegan: 'mrxpfsdeh' }
const AVOID_CODE: Record<Avoid, Code> = {
  gluten: 'g', dairy: 'd', egg: 'e', nuts: 'n', fish: 'f', shellfish: 's', soy: 'y', sesame: 't', pork: 'p',
}
type Eater = Pick<Profile, 'diet' | 'avoid'>

function blocked(p: Eater): string {
  return DIET_BLOCKS[p.diet ?? 'any'] + (p.avoid ?? []).map((a) => AVOID_CODE[a]).join('')
}
/** Unknown foods are treated as unsafe to suggest. */
const clear = (codes: string | undefined, p: Eater) => codes != null && ![...codes].some((c) => blocked(p).includes(c))

export const has = (id: string | undefined, code: Code) => !!id && !!CONTAINS[id]?.includes(code)
export const canEat = (p: Eater, foodId: string) => clear(CONTAINS[foodId], p)
export function mealCodes(id: string): string | undefined {
  const parts = MEAL_PARTS.get(id)
  if (!parts) return MEAL_CONTAINS[id]
  return parts.every(([food]) => CONTAINS[food] != null) ? parts.map(([food]) => CONTAINS[food]).join('') : undefined
}
export const canEatMeal = (p: Eater, id: string) => clear(mealCodes(id), p)

/* ------------------------------------------------------------- food choices */

const pick = (p: Eater, ids: string[], n: number) =>
  ids.filter((id) => canEat(p, id)).slice(0, n).map((id) => FOOD_BY_ID.get(id)!)

const PROTEIN_PICKS = ['chicken-breast', 'greek-yogurt-0', 'tuna-canned', 'egg', 'cottage-cheese', 'tofu-firm', 'cod', 'lentils', 'pea-protein', 'turkey-breast', 'edamame', 'seitan', 'black-beans', 'chickpeas']
const FIBRE_PICKS = ['black-beans', 'lentils', 'raspberries', 'oats', 'chia', 'apple', 'pasta-whole', 'broccoli', 'kidney-beans', 'avocado']
const VEG_PICKS = ['broccoli', 'carrot', 'bell-pepper', 'spinach', 'green-beans', 'apple', 'orange', 'banana', 'mixed-berries', 'tomato']

/** Varied protein foods this person eats. Whole foods come before powders. */
export const proteinFoods = (p: Eater, n = 4) => pick(p, PROTEIN_PICKS, n)
export const fibreFoods = (p: Eater, n = 4) => pick(p, FIBRE_PICKS, n)

export interface FoodGroup { id: string; title: string; text: string; source?: SourceId; foods: FoodItem[] }

/** What to build meals from, filtered to what this person eats. */
export function foodGroups(p: Profile, plan: Plan): FoodGroup[] {
  const perMeal = Math.round(plan.protein / 4 / 5) * 5
  const groups: FoodGroup[] = [
    { id: 'protein', title: 'Protein with every meal', source: 'protein',
      text: `About ${perMeal} g at each of 3 meals and a snack reaches your ${plan.protein} g. Mix your sources through the week.`,
      foods: proteinFoods(p, 6) },
    { id: 'veg', title: 'Vegetables and fruit', source: 'healthyDiet',
      text: 'At least 400 g a day, which is about five portions. Potatoes don’t count towards it. Frozen and tinned both do.',
      foods: pick(p, VEG_PICKS, 6) },
    { id: 'grains', title: 'Whole grains and other starches', source: 'fibre',
      text: 'These carbs power your training. Choose whole grains often: people who eat more fibre and whole grains have lower rates of heart disease and type 2 diabetes.',
      foods: pick(p, ['oats', 'brown-rice', 'whole-wheat-bread', 'pasta-whole', 'quinoa', 'potato', 'buckwheat', 'sweet-potato'], 6) },
    { id: 'beans', title: 'Beans and lentils', source: 'healthyDiet',
      text: 'Cheap, filling, and high in both protein and fibre. Tinned is fine: rinse them to lower the salt.',
      foods: pick(p, ['lentils', 'chickpeas', 'black-beans', 'kidney-beans', 'edamame'], 5) },
    { id: 'fats', title: 'Unsaturated fats', source: 'healthyDiet',
      text: 'Use these more often than butter, cream or coconut oil. They are high in energy, so a small amount goes a long way.',
      foods: pick(p, ['olive-oil', 'avocado', 'almonds', 'walnuts', 'pumpkin-seeds', 'chia', 'peanut-butter', 'flax'], 6) },
  ]
  const fish = pick(p, ['salmon', 'sardines', 'mackerel', 'cod', 'shrimp', 'tuna-canned'], 5)
  if (fish.some((f) => f.tags?.includes('omega-3'))) {
    groups.push({ id: 'fish', title: 'Fish twice a week', source: 'fish',
      text: 'Aim for two portions of about 140 g, one of them oily such as salmon, sardines or mackerel. Limits are lower for children, and for anyone who is or may become pregnant.',
      foods: fish })
  } else {
    groups.push({ id: 'omega', title: 'Omega-3 without fish', source: 'vegan',
      text: 'Eat a source every day, such as walnuts, chia or ground flaxseed.',
      foods: pick(p, ['walnuts', 'chia', 'flax'], 3) })
  }
  return groups.filter((g) => g.foods.length)
}

const OFTEN = new Set(['lentils', 'chickpeas', 'black-beans', 'kidney-beans', 'edamame', 'tofu-firm', 'tempeh', 'oats', 'oatmeal', 'brown-rice', 'quinoa', 'whole-wheat-bread', 'pasta-whole', 'barley', 'buckwheat', 'chia', 'flax'])
const SUGARY = new Set(['cola', 'orange-juice', 'honey', 'jam', 'milk-chocolate', 'ice-cream', 'rice-pudding', 'granola', 'protein-cookie'])

/** One plain sentence about a food, for the moment someone picks it. */
export function foodNote(f: FoodItem, plan: Pick<Plan, 'calories'>): { text: string; source?: SourceId } {
  if (has(f.id, 'a')) return { text: 'Less alcohol is better for health and sleep. The calories still count towards your day.' }
  if (has(f.id, 'x')) return { text: 'Processed meat. The advice is to eat very little of it, so keep it occasional.', source: 'meat' }
  if (has(f.id, 'r')) return { text: 'Rich in protein, iron and B12. The advice is up to about 500 g of cooked red meat a week.', source: 'meat' }
  if (f.tags?.includes('omega-3')) return { text: 'Oily fish, high in omega-3. One portion a week is the usual advice.', source: 'fish' }
  if (SUGARY.has(f.id)) return { text: `Contains free sugars. The advice is to stay under ${Math.round((plan.calories * 0.1) / 4 / 5) * 5} g of those a day at your calories.`, source: 'healthyDiet' }
  if (f.category === 'Fruit & veg') return { text: `Counts towards your 400 g of fruit and vegetables${f.fiber >= 3 ? `, with ${f.fiber} g of fibre` : ''}.`, source: 'healthyDiet' }
  if (OFTEN.has(f.id)) return { text: `A good everyday choice, with ${f.fiber} g of fibre a serving.`, source: 'fibre' }
  if (f.kcal > 0 && (f.protein * 4) / f.kcal >= 0.4) return { text: `Mostly protein: ${f.protein} g for ${f.kcal} kcal.` }
  if (f.id === 'butter' || f.id === 'coconut-milk') return { text: 'High in saturated fat. Olive or rapeseed oil is the better everyday choice.', source: 'healthyDiet' }
  if (f.category === 'Fats' && f.fat * 9 > f.kcal * 0.6) return { text: 'High in energy for its size, so measure it if you are tracking closely.' }
  if (f.category === 'Snacks & treats') return { text: 'Fine to include. Meals with protein and fibre keep you full for longer.' }
  return { text: '' }
}

/* ---------------------------------------------------------------- meal ideas */

/** Meals this person can eat, closest to the time of day and to what is left. */
export function mealIdeasFor(p: Profile, left: { kcal: number; protein: number }, slot: MealSlot = suggestedMealSlot(), n = 3): MealIdea[] {
  const fits = MEAL_IDEAS.filter((m) => canEatMeal(p, m.id) && m.kcal <= Math.max(0, left.kcal))
  const score = (m: MealIdea) => (m.slot === slot ? 0 : 100) - Math.min(m.protein, Math.max(0, left.protein))
  return fits.sort((a, b) => score(a) - score(b)).slice(0, n)
}

/* --------------------------------------------------------------- your tips */

export interface FoodTip {
  id: string
  tone: 'gap' | 'good' | 'care'
  title: string
  text: string
  source?: SourceId
  foods?: FoodItem[]
}

/** Fruit and veg portions of 80 g in one serving. */
export function portions(f: FoodItem): number {
  if (f.category !== 'Fruit & veg') return 0
  const g = /^(\d+) g/.exec(f.serving)
  return g ? Number(g[1]) / 80 : 1
}

export interface FoodWeek {
  days: number
  kcal: number
  protein: number
  /** Null when too much of the log has no fibre value. */
  fiber: number | null
  /** Null when too little of the log comes from the food library. */
  veg: number | null
  redMeatG: number
  processed: number
  fish: number
  sugaryDrinks: number
  /** Share of calories we can identify by food. */
  known: number
}

const dayBefore = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10)

/** The last 7 finished days. Today is still being eaten, and days far below
 *  resting needs are almost always half-logged, so neither is judged. */
export function foodWeek(p: Profile, foods: FoodEntry[], today: string): FoodWeek {
  const byDay = new Map<string, FoodEntry[]>()
  for (const f of foods) if (f.date < today && f.date >= dayBefore(today, 7)) byDay.set(f.date, [...(byDay.get(f.date) ?? []), f])
  const min = restingEnergy(p) * 0.6
  const days = [...byDay.values()].filter((d) => d.reduce((n, f) => n + f.kcal, 0) >= min)
  const all = days.flat()
  const total = (get: (f: FoodEntry) => number) => all.reduce((n, f) => n + get(f), 0)
  const kcal = total((f) => f.kcal)
  const item = (f: FoodEntry) => (f.source === 'library' && f.externalId ? FOOD_BY_ID.get(f.externalId) : undefined)
  const share = (get: (f: FoodEntry) => boolean) => (kcal ? total((f) => (get(f) ? f.kcal : 0)) / kcal : 0)
  const known = share((f) => !!item(f))
  const n = Math.max(1, days.length)
  return {
    days: days.length, known,
    kcal: Math.round(kcal / n),
    protein: Math.round(total((f) => f.protein) / n),
    fiber: share((f) => f.fiber != null) >= 0.8 ? Math.round(total((f) => f.fiber ?? 0) / n) : null,
    veg: known >= 0.8 ? total((f) => (item(f) ? portions(item(f)!) * (f.qty ?? 1) : 0)) / n : null,
    redMeatG: total((f) => (has(item(f)?.id, 'r') && !has(item(f)?.id, 'x') ? 100 * (f.qty ?? 1) : 0)),
    processed: all.filter((f) => has(item(f)?.id, 'x')).length,
    fish: all.filter((f) => has(item(f)?.id, 'f')).length,
    sugaryDrinks: total((f) => (item(f)?.id === 'cola' ? f.qty ?? 1 : 0)),
  }
}

export const TIP_DAYS = 3

/** The most useful changes first, from what this person actually logs. */
export function foodTips(p: Profile, plan: Plan, foods: FoodEntry[], today: string, max = 4): FoodTip[] {
  const w = foodWeek(p, foods, today)
  const tips: FoodTip[] = []
  const enough = w.days >= TIP_DAYS

  if (enough && w.kcal < plan.calories * 0.8) {
    tips.push({ id: 'low', tone: 'care', title: 'You may be eating too little',
      text: `Your logged days average ${w.kcal.toLocaleString()} kcal, well under your ${plan.calories.toLocaleString()} target. If that is everything you ate, eat more: too little makes training and recovery harder. If food is becoming a worry, talk to a doctor or dietitian.` })
  }
  if (enough && w.protein < plan.protein * 0.85) {
    tips.push({ id: 'protein', tone: 'gap', title: `Add about ${Math.round((plan.protein - w.protein) / 5) * 5} g of protein a day`,
      text: `You average ${w.protein} g against a ${plan.protein} g target. One of these at a meal that has little protein now would help.`,
      source: 'protein', foods: proteinFoods(p, 3) })
  }
  if (enough && w.fiber != null && w.fiber < plan.fiber * 0.75) {
    tips.push({ id: 'fibre', tone: 'gap', title: 'Get more fibre',
      text: `You average ${w.fiber} g a day and your target is ${plan.fiber} g. Build up over a couple of weeks and drink enough water, so your stomach can adjust.`,
      source: 'fibre', foods: fibreFoods(p, 3) })
  }
  if (enough && w.veg != null && w.veg < 4) {
    tips.push({ id: 'veg', tone: 'gap', title: 'Eat more vegetables and fruit',
      text: `We counted ${w.veg < 1 ? 'less than 1 portion' : `about ${Math.round(w.veg)} ${Math.round(w.veg) === 1 ? 'portion' : 'portions'}`} a day in your log. The aim is five, or 400 g.`,
      source: 'healthyDiet', foods: pick(p, VEG_PICKS, 3) })
  }
  if (w.processed >= 3) {
    tips.push({ id: 'processed', tone: 'gap', title: 'Cut down on processed meat',
      text: `You logged it ${w.processed} times in the last week. The advice is to eat very little. These are good sources of protein instead.`,
      source: 'meat', foods: pick(p, ['chicken-breast', 'turkey-breast', 'egg', 'tuna-canned', 'tofu-firm'], 3) })
  }
  if (w.redMeatG > 500) {
    tips.push({ id: 'red', tone: 'gap', title: 'Swap some of the red meat',
      text: `You logged about ${Math.round(w.redMeatG / 50) * 50} g in the last week. The advice is no more than 350 to 500 g cooked.`,
      source: 'meat', foods: pick(p, ['chicken-breast', 'salmon', 'cod', 'black-beans', 'tofu-firm'], 3) })
  }
  if (w.sugaryDrinks >= 3) {
    tips.push({ id: 'sugar', tone: 'gap', title: 'Swap the sugary drinks',
      text: `You logged about ${Math.round(w.sugaryDrinks)} in the last week. Water, coffee, tea or a sugar-free drink is the easiest way to cut free sugars.`, source: 'healthyDiet' })
  }
  // Only claim fish is missing when nearly everything is identified.
  if (w.days >= 5 && w.known >= 0.8 && w.fish === 0 && canEat(p, 'salmon')) {
    tips.push({ id: 'fish', tone: 'gap', title: 'Try fish this week',
      text: 'There is none in your last week of logs. Two portions a week is the advice, one of them oily.', source: 'fish', foods: pick(p, ['salmon', 'sardines', 'cod'], 3) })
  }
  if (p.diet === 'vegan') {
    tips.push({ id: 'b12', tone: 'care', title: 'Plan your vitamin B12',
      text: 'Plants don’t reliably provide it, so use fortified foods or a supplement. Check your iodine, vitamin D, selenium, calcium and iron too.', source: 'vegan' })
  }
  if (enough && !tips.some((t) => t.tone === 'gap' || t.id === 'low')) {
    tips.unshift({ id: 'good', tone: 'good', title: 'Your food is on track',
      text: `You average ${w.protein} g of protein${w.fiber != null ? ` and ${w.fiber} g of fibre` : ''} a day. Keep doing what you are doing.` })
  }
  return tips.slice(0, max)
}

/* ------------------------------------------------------------------- swaps */

const SWAPS: [from: string, to: string, why: string][] = [
  ['white-rice', 'brown-rice', 'A whole grain'], ['white-bread', 'whole-wheat-bread', 'A whole grain'],
  ['pasta', 'pasta-whole', 'A whole grain'], ['cola', 'diet-soda', 'No sugar'],
  ['orange-juice', 'orange', 'Whole fruit instead of free sugars'], ['potato-chips', 'popcorn', 'A whole grain with less fat'],
  ['butter', 'olive-oil', 'Unsaturated fat instead of saturated'], ['ground-beef', 'black-beans', 'Good in chilli, even half and half'],
  ['turkey-slices', 'chicken-breast', 'Not a processed meat'], ['lean-ham', 'chicken-breast', 'Not a processed meat'],
  ['lean-ham', 'egg', 'Not a processed meat'], ['mash', 'sweet-potato', 'Less fat when baked whole'],
  ['milk-chocolate', 'dark-chocolate', 'More cocoa, less sugar'],
]
export interface Swap { from: FoodItem; to: FoodItem; why: string; logged: boolean }

/** Swaps for foods in the recent log first, then common ones. */
export function foodSwaps(p: Profile, foods: FoodEntry[], today: string, n = 4): Swap[] {
  const recent = new Set(foods.filter((f) => f.source === 'library' && f.date >= dayBefore(today, 14)).map((f) => f.externalId))
  const used = new Set<string>()
  return SWAPS.filter(([from, to]) => canEat(p, from) && canEat(p, to))
    .map(([from, to, why]) => {
      const a = FOOD_BY_ID.get(from)!, b = FOOD_BY_ID.get(to)!
      const more = b.fiber - a.fiber
      return { from: a, to: b, why: more >= 1 ? `${why}, with ${more.toFixed(1).replace('.0', '')} g more fibre` : why, logged: recent.has(from) }
    })
    .sort((a, b) => Number(b.logged) - Number(a.logged))
    .filter((s) => !used.has(s.from.id) && used.add(s.from.id))
    .slice(0, n)
}

/* --------------------------------------------------------- around workouts */

export interface WorkoutFuel { before: string; during: string; after: string; beforeFoods: FoodItem[]; afterFoods: FoodItem[]; source: SourceId }

/** What to eat around one planned workout. */
export function workoutFuel(day: PlanDay, minutes: number, p: Profile): WorkoutFuel {
  const lifting = isLifting(day.type)
  const hard = day.exercises.some((e) => EXERCISES.find((x) => x.id === e.exerciseId)?.vigorous)
  const gentle = day.type === 'yoga' || day.type === 'stretch'
  const long = minutes > 75
  const grams = Math.min(40, Math.max(20, Math.round((proteinWeight(p) * 0.3) / 5) * 5))
  return {
    source: long ? 'timing' : 'fuelling',
    before: gentle
      ? 'Nothing special needed. Most people feel better if they haven’t just eaten a big meal.'
      : lifting || hard || long
        ? 'Eat a normal meal with carbs and some protein 1 to 4 hours before. Short on time? Have a small carb snack.'
        : 'Your usual meals are enough. Have a small carb snack if you are hungry.',
    during: long
      ? 'Drink to thirst. If you are working hard for more than about 70 minutes, 30 to 60 g of carbs an hour helps.'
      : 'Water is all you need.',
    after: gentle
      ? 'Carry on with your normal meals.'
      : `Have about ${grams} g of protein at your next meal, within a couple of hours, along with carbs. There is no need to rush.`,
    beforeFoods: gentle ? [] : pick(p, ['banana', 'oats', 'rice-cakes', 'whole-wheat-bread', 'apple'], 3),
    afterFoods: gentle ? [] : proteinFoods(p, 3),
  }
}

/** Library foods whose name appears in a question, longest match first. */
export function findFood(question: string): FoodItem | undefined {
  const q = ` ${question.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ')} `
  let best: { item: FoodItem; length: number } | undefined
  for (const item of FOOD_LIBRARY) {
    const name = item.name.toLowerCase().split(',')[0].replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()
    const words = [name, item.id.replace(/-/g, ' ').replace(/ \d+$/, '')]
    for (const w of words) for (const form of [w, `${w}s`, w.replace(/s$/, '')]) {
      if (form.length > 2 && q.includes(` ${form} `) && form.length > (best?.length ?? 0)) best = { item, length: form.length }
    }
  }
  return best?.item
}
