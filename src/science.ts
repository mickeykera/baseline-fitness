import type { Activity, FoodEntry, Profile, WeightEntry } from './lib'

/* Every target in the app is calculated here, and every rule names its source.
   Change a number only together with its source. */

/** Bump when the maths changes, so saved plans can offer an update. */
export const ENGINE_VERSION = 2

export const SOURCES = {
  mifflin: {
    label: 'Frankenfield 2005, systematic review of resting-energy equations',
    url: 'https://pubmed.ncbi.nlm.nih.gov/15883556/',
  },
  mifflinAccuracy: {
    label: 'Frankenfield 2013, accuracy in 337 measured adults',
    url: 'https://pubmed.ncbi.nlm.nih.gov/23631843/',
  },
  deficit: {
    label: 'Murphy & Koehler 2022, energy deficit and lean mass',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34623696/',
  },
  lossRate: {
    label: 'Helms 2014, rate of weight loss and muscle retention',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24864135/',
  },
  floor: {
    label: 'AHA/ACC/TOS 2013 guideline for managing weight in adults',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24222017/',
  },
  protein: {
    label: 'Morton 2018, meta-analysis of 49 trials',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28698222/',
  },
  proteinStand: {
    label: 'ISSN 2017 position stand on protein and exercise',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/',
  },
  training: {
    label: 'ACSM 2026 position stand, 137 systematic reviews',
    url: 'https://pubmed.ncbi.nlm.nih.gov/41843416/',
  },
  activity: {
    label: 'WHO 2020 guidelines on physical activity',
    url: 'https://pubmed.ncbi.nlm.nih.gov/33239350/',
  },
  fitness: {
    label: 'ACSM 2011 position stand on exercise for healthy adults',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21694556/',
  },
  older: {
    label: 'NHS activity guidelines for people 65 and over',
    url: 'https://www.nhs.uk/live-well/exercise/physical-activity-guidelines-older-adults/',
  },
  concurrent: {
    label: 'Schumann 2022, cardio and lifting together',
    url: 'https://pubmed.ncbi.nlm.nih.gov/34757594/',
  },
  healthyDiet: {
    label: 'WHO healthy diet fact sheet',
    url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet',
  },
  fibre: {
    label: 'Reynolds 2019, fibre, whole grains and health',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30638909/',
  },
  meat: {
    label: 'World Cancer Research Fund on red and processed meat',
    url: 'https://www.wcrf.org/research-policy/evidence-for-our-recommendations/limit-red-processed-meat/',
  },
  fish: {
    label: 'NHS advice on fish and shellfish',
    url: 'https://www.nhs.uk/live-well/eat-well/food-types/fish-and-shellfish-nutrition/',
  },
  vegan: {
    label: 'NHS advice on vegan diets',
    url: 'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegan-diet/',
  },
  fuelling: {
    label: 'ACSM 2016 joint statement on nutrition and performance',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26891166/',
  },
  timing: {
    label: 'ISSN 2017 position stand on nutrient timing',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28919842/',
  },
  creatine: {
    label: 'ISSN 2017 position stand on creatine',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28615996/',
  },
  caffeine: {
    label: 'ISSN 2021 position stand on caffeine',
    url: 'https://pubmed.ncbi.nlm.nih.gov/33388079/',
  },
} as const
export type SourceId = keyof typeof SOURCES

export const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725,
}

/** Energy in a kilogram of body-weight change. An approximation that
 *  overstates loss over long periods, so it is only used for short windows. */
export const KCAL_PER_KG = 7700

const FLOOR_KCAL = { female: 1200, male: 1500 } as const

export type NoticeId = 'minor' | 'underweight' | 'lean' | 'older' | 'floor' | 'larger'
export const NOTICES: Record<NoticeId, string> = {
  minor: 'You are under 18, so we set maintenance calories and never a deficit. These equations were built on adults. Check your plan with a parent and a doctor or dietitian.',
  underweight: 'Your weight is already below the healthy range for your height, so we have not set a deficit. Please talk to a doctor or dietitian before trying to lose weight.',
  lean: 'You are already at the lower end of the healthy range for your height. Building muscle at maintenance may suit you better than losing weight.',
  older: 'Older adults were under-represented in the studies behind these equations. Let your weekly weight trend decide.',
  floor: 'We stopped at the lowest daily intake usually prescribed without medical supervision, so your expected loss is slower.',
  larger: 'Protein is based on an adjusted body weight, because very high targets add cost without a proven benefit.',
}

export interface Energy {
  bmr: number
  tdee: number
  calories: number
  /** kcal a day against maintenance: negative is a deficit. */
  change: number
  /** Expected kg a week over the first weeks. */
  kgPerWeek: number
  protein: number
  proteinPerKg: number
  proteinWeightKg: number
  carbs: number
  fat: number
  fiber: number
  waterMl: number
  measured: boolean
  notices: NoticeId[]
}

const to = (step: number, v: number) => Math.round(v / step) * step

export function bmiOf(p: Pick<Profile, 'weightKg' | 'heightCm'>): number {
  return p.weightKg / (p.heightCm / 100) ** 2
}

export function restingEnergy(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  return Math.round(10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161))
}

/** Above BMI 30 only a quarter of the extra weight counts towards protein. */
export function proteinWeight(p: Pick<Profile, 'weightKg' | 'heightCm'>): number {
  const at30 = 30 * (p.heightCm / 100) ** 2
  return p.weightKg <= at30 ? p.weightKg : at30 + (p.weightKg - at30) * 0.25
}

export function energyFor(p: Profile): Energy {
  const notices: NoticeId[] = []
  const bmi = bmiOf(p)
  const minor = p.age < 18
  const bmr = restingEnergy(p)
  const tdee = to(10, p.measuredTdee ?? bmr * ACTIVITY_FACTOR[p.activity])

  let calories = tdee
  if (p.goal === 'fat' && !minor && bmi >= 18.5) {
    // The gentlest of: 20% of maintenance, 500 kcal, 0.75% of body weight a week.
    const deficit = Math.min(tdee * 0.2, 500, (p.weightKg * 0.0075 * KCAL_PER_KG) / 7)
    const floor = Math.min(tdee, FLOOR_KCAL[p.sex])
    calories = Math.max(tdee - deficit, floor)
    if (tdee - deficit < floor) notices.push('floor')
    if (bmi < 20) notices.push('lean')
  }
  if (p.goal === 'muscle') calories = tdee + Math.min(tdee * 0.1, 300)
  if (p.goal === 'strength') calories = tdee + Math.min(tdee * 0.05, 150)
  calories = to(10, calories)

  if (minor) notices.push('minor')
  else if (bmi < 18.5 && p.goal === 'fat') notices.push('underweight')
  if (p.age >= 65) notices.push('older')
  if (bmi > 30) notices.push('larger')

  const proteinPerKg = minor ? 1.6 : p.goal === 'fat' || p.goal === 'recomp' ? 2 : 1.8
  const proteinWeightKg = proteinWeight(p)
  // 35% of calories is the top of the accepted range for protein.
  const protein = to(5, Math.min(proteinWeightKg * proteinPerKg, (calories * 0.35) / 4))
  const fat = to(5, (calories * 0.28) / 9)
  // Carbs take what is left, so the three always add up to the calorie target.
  const carbs = to(5, (calories - protein * 4 - fat * 9) / 4)

  return {
    bmr, tdee, calories,
    change: calories - tdee,
    kgPerWeek: ((calories - tdee) * 7) / KCAL_PER_KG,
    protein, proteinPerKg, proteinWeightKg,
    carbs, fat,
    fiber: Math.round((calories / 1000) * 14),
    // EFSA adequate intake from drinks: 80% of 2.5 L for men, 2.0 L for women.
    waterMl: p.sex === 'male' ? 2000 : 1600,
    measured: p.measuredTdee != null,
    notices,
  }
}

/* ----------------------------------------------- maintenance from your logs */

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000)

export interface Measured {
  status: 'ready' | 'collecting' | 'inconsistent'
  tdee: number | null
  weighIns: number
  foodDays: number
  spanDays: number
}

export const MEASURE_NEEDS = { weighIns: 6, foodDays: 14, spanDays: 14 }

/** Real maintenance from intake and the slope of the weight trend. Anything
 *  someone under-records cancels out, because the result is used as a target
 *  against the same logging habits. */
export function measureMaintenance(
  p: Profile, weights: WeightEntry[], foods: FoodEntry[], today: string,
): Measured {
  const end = dayNumber(today)
  const recent = weights
    .map((w) => ({ x: dayNumber(w.date), y: w.kg }))
    .filter((w) => w.x > end - 28 && w.x <= end)
    .sort((a, b) => a.x - b.x)
  const spanDays = recent.length ? recent[recent.length - 1].x - recent[0].x : 0

  const byDay = new Map<number, number>()
  for (const f of foods) {
    const x = dayNumber(f.date)
    // Today is still being eaten, so it never counts.
    if (recent.length && x >= recent[0].x && x < end) byDay.set(x, (byDay.get(x) ?? 0) + f.kcal)
  }
  const bmr = restingEnergy(p)
  // Days far below resting needs are almost always half-logged.
  const full = [...byDay.values()].filter((kcal) => kcal >= bmr * 0.6)
  const base = { weighIns: recent.length, foodDays: full.length, spanDays }

  const enough = recent.length >= MEASURE_NEEDS.weighIns && spanDays >= MEASURE_NEEDS.spanDays
    && full.length >= MEASURE_NEEDS.foodDays && full.length >= spanDays * 0.7
  if (!enough) return { ...base, status: 'collecting', tdee: null }

  const mx = recent.reduce((n, r) => n + r.x, 0) / recent.length
  const my = recent.reduce((n, r) => n + r.y, 0) / recent.length
  const slope = recent.reduce((n, r) => n + (r.x - mx) * (r.y - my), 0)
    / recent.reduce((n, r) => n + (r.x - mx) ** 2, 0)
  const intake = full.reduce((n, k) => n + k, 0) / full.length
  const tdee = to(10, intake - slope * KCAL_PER_KG)

  // Outside what a body can plausibly burn, the log is wrong and not the person.
  if (tdee < bmr || tdee > bmr * 2.5) return { ...base, status: 'inconsistent', tdee: null }
  return { ...base, status: 'ready', tdee }
}

/* ------------------------------------------------------------------ plates */

export type PlateTone = 'red' | 'blue' | 'yellow' | 'green' | 'white' | 'black'
export interface Plate { size: number; tone: PlateTone }

const KG_PLATES: Plate[] = [
  { size: 25, tone: 'red' }, { size: 20, tone: 'blue' }, { size: 15, tone: 'yellow' },
  { size: 10, tone: 'green' }, { size: 5, tone: 'white' }, { size: 2.5, tone: 'black' }, { size: 1.25, tone: 'black' },
]
const LB_PLATES: Plate[] = [
  { size: 45, tone: 'blue' }, { size: 35, tone: 'yellow' }, { size: 25, tone: 'green' },
  { size: 10, tone: 'white' }, { size: 5, tone: 'black' }, { size: 2.5, tone: 'black' },
]

/** Plates for one side of a standard bar, heaviest first. */
export function platesPerSide(total: number, units: Profile['units']): { bar: number; plates: Plate[]; exact: boolean } {
  const bar = units === 'metric' ? 20 : 45
  let left = (total - bar) / 2
  const plates: Plate[] = []
  for (const p of units === 'metric' ? KG_PLATES : LB_PLATES) {
    while (left >= p.size - 1e-6) { plates.push(p); left -= p.size }
  }
  return { bar, plates, exact: total >= bar && Math.abs(left) < 1e-6 }
}
