import {
  SPLITS, pickExercise, slotsFor, type DayType, type Pattern,
} from './data'

/* ------------------------------------------------------------------ types */

export type Sex = 'male' | 'female'
export type Goal = 'fat' | 'muscle' | 'recomp' | 'strength'
export type Experience = 'beginner' | 'intermediate' | 'advanced'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'high'
export type Equipment = 'gym' | 'home' | 'bodyweight'
export type Units = 'metric' | 'imperial'
export type Provider = 'offline' | 'gemini' | 'groq' | 'openrouter' | 'ollama'

export interface Profile {
  name: string
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  goal: Goal
  experience: Experience
  days: number
  equipment: Equipment
  activity: Activity
  units: Units
}

export interface PlanExercise {
  exerciseId: string
  pattern: Pattern
  sets: number
  repMin: number
  repMax: number
}

export interface PlanDay {
  name: string
  type: DayType
  focus: string
  exercises: PlanExercise[]
}

export interface Plan {
  createdAt: string
  bmr: number
  tdee: number
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  waterMl: number
  days: PlanDay[]
  summary: string
}

export interface SetLog { weight: number; reps: number; done: boolean }
export interface ExerciseLog { exerciseId: string; name: string; sets: SetLog[] }
export interface Session {
  id: string
  date: string
  dayName: string
  durationSec: number
  exercises: ExerciseLog[]
  notes?: string
}
export interface WeightEntry { date: string; kg: number }
export interface FoodEntry {
  id: string
  date: string
  name: string
  kcal: number
  protein: number
  carbs: number
  fat: number
}
export interface AISettings {
  provider: Provider
  apiKey: string
  model: string
}
export interface AppState {
  version: 1
  onboarded: boolean
  profile: Profile | null
  plan: Plan | null
  sessions: Session[]
  weights: WeightEntry[]
  foods: FoodEntry[]
  ai: AISettings
  createdAt: string
}

export interface Account {
  id: string
  name: string
  email: string
  passwordSalt: string
  passwordHash: string
  createdAt: string
}

/* ------------------------------------------------------------------ state */

export const DEFAULT_AI: AISettings = { provider: 'offline', apiKey: '', model: '' }

export const DEFAULT_STATE: AppState = {
  version: 1,
  onboarded: false,
  profile: null,
  plan: null,
  sessions: [],
  weights: [],
  foods: [],
  ai: DEFAULT_AI,
  createdAt: new Date().toISOString(),
}

const KEY = 'baseline.state.v1'
const ACCOUNTS_KEY = 'baseline.accounts.v1'
const ACTIVE_ACCOUNT_KEY = 'baseline.active-account.v1'

function hydrate(parsed: Partial<AppState> | null | undefined): AppState {
  return { ...structuredClone(DEFAULT_STATE), ...(parsed || {}), ai: { ...DEFAULT_AI, ...(parsed?.ai || {}) } }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return structuredClone(DEFAULT_STATE)
    return hydrate(JSON.parse(raw) as Partial<AppState>)
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Could not persist state', e)
  }
}

/* --------------------------------------------------------------- accounts */

export function randomId(): string {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return crypto.randomUUID()
  } catch { /* fall through */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

async function derivePassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder()
  try {
    if (globalThis.crypto?.subtle) {
      const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
      const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: enc.encode(salt), iterations: 120_000, hash: 'SHA-256' },
        key,
        256,
      )
      return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('')
    }
  } catch { /* fall back below */ }
  let h = 2166136261
  const input = `${salt}:${password}`
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619)
  return (h >>> 0).toString(16).padStart(8, '0')
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function makeAccount(name: string, email: string, password: string): Promise<Account> {
  const salt = randomId()
  return {
    id: randomId(),
    name: name.trim(),
    email: normalizeEmail(email),
    passwordSalt: salt,
    passwordHash: await derivePassword(password, salt),
    createdAt: new Date().toISOString(),
  }
}

export async function checkPassword(account: Account, password: string): Promise<boolean> {
  return (await derivePassword(password, account.passwordSalt)) === account.passwordHash
}

export function loadAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Account[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((a) => a && a.id && a.email && a.passwordHash)
  } catch {
    return []
  }
}

export function saveAccounts(accounts: Account[]) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  } catch (e) {
    console.warn('Could not persist accounts', e)
  }
}

export function loadActiveAccountId(): string | null {
  try { return localStorage.getItem(ACTIVE_ACCOUNT_KEY) } catch { return null }
}

export function saveActiveAccountId(id: string | null) {
  try {
    if (id) localStorage.setItem(ACTIVE_ACCOUNT_KEY, id)
    else localStorage.removeItem(ACTIVE_ACCOUNT_KEY)
  } catch { /* ignore */ }
}

function accountStateKey(id: string): string {
  return `${KEY}.${id}`
}

export function loadAccountState(id: string): AppState {
  try {
    const raw = localStorage.getItem(accountStateKey(id))
    if (!raw) return structuredClone(DEFAULT_STATE)
    return hydrate(JSON.parse(raw) as Partial<AppState>)
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

export function saveAccountState(id: string, state: AppState) {
  try {
    localStorage.setItem(accountStateKey(id), JSON.stringify(state))
  } catch (e) {
    console.warn('Could not persist account state', e)
  }
}

export function removeAccountState(id: string) {
  try { localStorage.removeItem(accountStateKey(id)) } catch { /* ignore */ }
}

export function exportState(state: AppState): string {
  return JSON.stringify(state, null, 2)
}

export function importState(raw: string): AppState {
  const parsed = JSON.parse(raw) as AppState
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.sessions)) {
    throw new Error('That file is not a Baseline backup.')
  }
  return hydrate(parsed)
}

/* ---------------------------------------------------------------- planner */

const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725,
}

const GOAL_META: Record<Goal, { label: string; blurb: string }> = {
  fat: { label: 'Fat loss', blurb: 'Keep muscle, lose fat at a sustainable pace' },
  muscle: { label: 'Build muscle', blurb: 'Lean surplus, progressive overload, enough protein' },
  recomp: { label: 'Recomposition', blurb: 'Train hard at maintenance and let body composition shift' },
  strength: { label: 'Get stronger', blurb: 'Heavy compounds, low reps, long rests' },
}

export const GOAL_LABEL = (g: Goal) => GOAL_META[g].label
export const GOAL_BLURB = (g: Goal) => GOAL_META[g].blurb

export function bmrOf(p: Profile): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age
  return Math.round(base + (p.sex === 'male' ? 5 : -161))
}

export function generatePlan(p: Profile): Plan {
  const bmr = bmrOf(p)
  const tdee = Math.round(bmr * ACTIVITY_FACTOR[p.activity])

  let calories = tdee
  if (p.goal === 'fat') calories = Math.round(Math.max(tdee * 0.8, bmr * 1.15))
  if (p.goal === 'muscle') calories = Math.round(tdee * 1.1)
  if (p.goal === 'strength') calories = Math.round(tdee * 1.05)

  const proteinPerKg = p.goal === 'fat' ? 2.2 : p.goal === 'muscle' ? 1.8 : 2.0
  const protein = Math.round(p.weightKg * proteinPerKg)
  const fatPct = p.goal === 'fat' ? 0.28 : 0.25
  const fat = Math.round((calories * fatPct) / 9)
  const carbs = Math.max(60, Math.round((calories - protein * 4 - fat * 9) / 4))
  const fiber = Math.round((calories / 1000) * 14)
  const waterMl = Math.round(p.weightKg * 35)

  const daysWanted = Math.max(1, Math.min(6, p.days))
  const spec = SPLITS[daysWanted]
  const seenTypes: Record<string, number> = {}
  const compoundSets = p.experience === 'beginner' ? 3 : p.goal === 'strength' || p.goal === 'muscle' ? 4 : 3
  const isoSets = p.experience === 'beginner' ? 2 : p.goal === 'muscle' ? 3 : p.goal === 'strength' ? 2 : 2

  const days: PlanDay[] = spec.map((d) => {
    const variant = seenTypes[d.type] ?? 0
    seenTypes[d.type] = variant + 1
    const chosen: string[] = []
    const slots = slotsFor(d.type, p.goal)
    const exercises: PlanExercise[] = slots.map((pattern) => {
      const ex = pickExercise(pattern, p.equipment, variant, chosen, p.goal)
      chosen.push(ex.id)
      const compound = !!ex.compound
      const isIso = !compound || pattern === 'core' || pattern === 'shoulder' || pattern === 'arms' || pattern === 'calf'
      const reps: [number, number] =
        p.goal === 'strength' && compound ? [4, 6]
          : p.goal === 'strength' ? [8, 10]
            : p.goal === 'muscle' && compound ? [6, 10]
              : p.goal === 'muscle' ? [10, 15]
                : p.goal === 'fat' ? [10, 15]
                  : p.goal === 'recomp' && compound ? [8, 12]
                    : [10, 15]
      return {
        exerciseId: ex.id,
        pattern,
        sets: compound ? compoundSets : isoSets,
        repMin: isIso ? Math.max(8, reps[0] + (p.goal === 'fat' ? 2 : 0)) : reps[0],
        repMax: isIso ? Math.max(12, reps[1] + (p.goal === 'fat' ? 3 : 2)) : reps[1],
      }
    })
    return { name: d.name, type: d.type, focus: d.focus, exercises }
  })

  const pace = p.goal === 'fat'
    ? `about ${Math.max(0.25, Math.min(0.75, (tdee - calories) / 7700 * 7)).toFixed(2)} kg/week`
    : p.goal === 'muscle' ? '0.1–0.25% of bodyweight per week'
      : 'a slow, measurable trend over 8–12 weeks'

  return {
    createdAt: new Date().toISOString(),
    bmr, tdee, calories, protein, carbs, fat, fiber, waterMl,
    days,
    summary: `${GOAL_META[p.goal].label} · ${calories.toLocaleString()} kcal · ${daysWanted} training days · ${pace}`,
  }
}

/* --------------------------------------------------------------- nutrition */

export function todayISO(): string {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

export function isoAddDays(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function daysAgoISO(n: number): string {
  return isoAddDays(todayISO(), -n)
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, opts)
}

export function weekdayShort(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })
}

/** Monday-based start of the week containing iso. */
export function weekStart(iso: string): string {
  const d = new Date(iso + 'T12:00:00')
  const day = (d.getDay() + 6) % 7
  return isoAddDays(iso, -day)
}

export function nutritionForDay(foods: FoodEntry[], date: string) {
  return foods.filter((f) => f.date === date).reduce(
    (a, f) => ({
      kcal: a.kcal + f.kcal,
      protein: a.protein + f.protein,
      carbs: a.carbs + f.carbs,
      fat: a.fat + f.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )
}

/* ----------------------------------------------------------------- helpers */

export function kgToDisplay(kg: number, units: Units): number {
  return units === 'metric' ? kg : kg * 2.2046226218
}

export function displayToKg(v: number, units: Units): number {
  return units === 'metric' ? v : v / 2.2046226218
}

export function weightUnit(units: Units): string {
  return units === 'metric' ? 'kg' : 'lb'
}

export function cmToDisplay(cm: number, units: Units): number {
  return units === 'metric' ? cm : Math.round(cm / 2.54)
}

export function displayToCm(v: number, units: Units): number {
  return units === 'metric' ? v : v * 2.54
}

export function heightUnit(units: Units): string {
  return units === 'metric' ? 'cm' : 'in'
}

export function round(v: number, step = 1): number {
  return Math.round(v / step) * step
}

export function fmt(n: number, digits = 0): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: 0 })
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

export function streakOf(sessions: Session[]): number {
  const dates = new Set(sessions.map((s) => s.date))
  let streak = 0
  let misses = 0
  let cursor = todayISO()
  for (let i = 0; i < 120; i++) {
    if (dates.has(cursor)) {
      streak++
      misses = 0
    } else {
      misses++
      if (misses >= 3 || (streak === 0 && i >= 3)) break
    }
    cursor = isoAddDays(cursor, -1)
  }
  return streak
}

export function weeklySessionCount(sessions: Session[]): number {
  const ws = weekStart(todayISO())
  return sessions.filter((s) => s.date >= ws).length
}

export function sessionVolume(s: Session): number {
  return s.exercises.reduce(
    (total, e) => total + e.sets.filter((x) => x.done).reduce((t, x) => t + x.weight * x.reps, 0),
    0,
  )
}

export function suggestionFor(
  exerciseId: string,
  sessions: Session[],
  repMin: number,
  repMax: number,
): { weight: number | null; reps: number; note: string } {
  let last: { weight: number; reps: number } | null = null
  for (let i = sessions.length - 1; i >= 0; i--) {
    const ex = sessions[i].exercises.find((e) => e.exerciseId === exerciseId)
    if (ex) {
      const done = ex.sets.filter((s) => s.done)
      if (done.length) {
        last = done[done.length - 1]
        break
      }
    }
  }
  if (!last) return { weight: null, reps: repMin, note: 'First time — pick a load you could do 2 reps past the target.' }
  if (last.weight <= 0) {
    return { weight: 0, reps: last.reps + 1, note: 'Bodyweight — add a rep, then slow the lowering phase.' }
  }
  if (last.reps >= repMax) {
    return { weight: Math.round((last.weight * 1.025) / 2.5) * 2.5, reps: repMin, note: `All reps hit the top of the range — add load, restart at ${repMin}.` }
  }
  return { weight: last.weight, reps: last.reps + 1, note: 'Same load, one more rep than last time. Double progression.' }
}

/* ------------------------------------------------------------------- coach */

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export const PROVIDER_META: Record<Provider, { name: string; cost: string; note: string; models: string[] }> = {
  offline: {
    name: 'Built-in coach',
    cost: 'Free, offline, no account',
    note: 'Rules + your own numbers. Instant, private, works on a plane.',
    models: [],
  },
  gemini: {
    name: 'Google Gemini',
    cost: 'Free tier — no card',
    note: 'AI Studio key. Flash models have a generous daily free allowance.',
    models: ['gemini-2.5-flash', 'gemini-2.0-flash'],
  },
  groq: {
    name: 'Groq',
    cost: 'Free tier — no card',
    note: 'Very fast Llama models. Free rate limits reset daily.',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  },
  openrouter: {
    name: 'OpenRouter',
    cost: 'Free models',
    note: 'One key, many models. Pick a model whose id ends in “:free”.',
    models: ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-lightning:free', 'liquid/lfm-3-1.7b:free'],
  },
  ollama: {
    name: 'Ollama (local)',
    cost: 'Free, runs on your computer',
    note: 'No key and no cloud. Needs Ollama running with OLLAMA_ORIGINS set.',
    models: ['llama3.2', 'qwen2.5:7b', 'mistral'],
  },
}

export function defaultModel(p: Provider): string {
  return PROVIDER_META[p].models[0] ?? ''
}

export function buildSystemPrompt(profile: Profile, plan: Plan, sessions: Session[], foods: FoodEntry[]): string {
  const recent = sessions.slice(-4).map((s) => {
    const sets = s.exercises.map((e) => `${e.name}: ${e.sets.filter((x) => x.done).map((x) => `${x.weight}kg×${x.reps}`).join(', ')}`).join('; ')
    return `${s.date} ${s.dayName} — ${sets}`
  }).join('\n') || 'No sessions logged yet.'
  const today = nutritionForDay(foods, todayISO())
  return `You are Baseline Coach, an evidence-based strength and nutrition coach.
You give practical, specific answers grounded in exercise science. You are not a doctor; flag pain, injuries, pregnancy, eating disorders or medical conditions and advise seeing a professional.
Be concise: 3–6 short sentences or a short list. Never invent the user's data — use the numbers below. If asked for a plan, work within their equipment, days and goal.

USER PROFILE
Name: ${profile.name || 'Athlete'}; ${profile.sex}; age ${profile.age}; ${profile.heightCm} cm; ${profile.weightKg} kg; goal ${GOAL_META[profile.goal].label}; experience ${profile.experience}; ${profile.days} days/week; equipment ${profile.equipment}; activity ${profile.activity}.

CURRENT TARGETS
${plan.calories} kcal, ${plan.protein} g protein, ${plan.carbs} g carbs, ${plan.fat} g fat, ${plan.fiber} g fibre, ${plan.waterMl} ml water. Estimated TDEE ${plan.tdee} kcal.
Today so far: ${today.kcal} kcal, ${today.protein} g protein, ${today.carbs} g carbs, ${today.fat} g fat.

TRAINING SPLIT
${plan.days.map((d) => `${d.name}: ${d.exercises.map((e) => e.exerciseId).join(', ')}`).join('\n')}

RECENT LOGS
${recent}`
}

function offlineAnswer(qRaw: string, profile: Profile, plan: Plan, sessions: Session[], foods: FoodEntry[]): string {
  const q = qRaw.toLowerCase()
  const today = nutritionForDay(foods, todayISO())
  const remainingProtein = Math.max(0, Math.round(plan.protein - today.protein))
  const remainingKcal = Math.max(0, Math.round(plan.calories - today.kcal))
  const ws = weekStart(todayISO())
  const thisWeek = sessions.filter((s) => s.date >= ws)
  const last = sessions[sessions.length - 1]
  const name = profile.name ? `, ${profile.name}` : ''

  const has = (...words: string[]) => words.some((w) => q.includes(w))

  if (has('plateau', 'stuck', 'not losing', 'no progress', 'stopped losing', 'not seeing')) {
    return `Plateaus are usually a measurement problem before they are a physiology problem${name}.\n\n1. Check the trend, not one weigh-in: compare this week's average to the average 2–3 weeks ago.\n2. If the weight hasn't moved in 3 weeks and you're logging food honestly, drop ~150 kcal from carbs or add 1,500–2,000 steps a day.\n3. If lifts are also flat, you may be under-recovering — sleep and protein first (target ${plan.protein} g/day), then add a deload week.\n\nYour current target is ${plan.calories} kcal. Don't cut harder than ~20% below TDEE (${plan.tdee} kcal); that's where muscle loss and adherence both get worse.`
  }
  if (has('sore', 'doms', 'soreness', 'ache')) {
    return `Soreness is not a scorecard${name}. If it's mild and symmetrical, train — a warm-up usually reduces it. If it's sharp, one-sided, or changes your movement, back off and get it looked at.\n\nFor the next session: keep the same load, reduce sets by ~30%, and prioritise sleep and ${plan.protein} g protein/day. Persistent soreness despite easy weeks can mean your weekly volume jumped too fast — aim for roughly 10–20 hard sets per muscle per week.`
  }
  if (has('cardio', 'steps', 'walk', 'running', 'run ')) {
    return `For ${GOAL_META[profile.goal].label.toLowerCase()}, cardio is a tool — not the whole plan.\n\nStart with 7,000–9,000 steps/day. Keep 2–3 easy Zone 2 sessions of 25–40 minutes, and put hard intervals on non-leg days or after lifting. Walking is the most fatigue-efficient option because it barely touches recovery. Your strength plan has ${plan.days.length} lifting days; don't add so much cardio that your lifts stall.`
  }
  if (has('protein', 'how much protein')) {
    return `You're targeting ${plan.protein} g of protein per day (about ${(plan.protein / profile.weightKg).toFixed(1)} g/kg). That's solidly in the evidence-supported range for ${GOAL_META[profile.goal].label.toLowerCase()}.\n\nSpread it over 3–4 meals of ~${Math.round(plan.protein / 4)} g. Easy anchors: Greek yogurt (~10 g/100 g), chicken (~25 g/100 g), eggs (~6 g each), tofu (~12 g/100 g), whey (~24 g/scoop). You have ${remainingProtein} g left today.`
  }
  if (has('calorie', 'kcal', 'how much should i eat', 'diet', 'deficit', 'surplus')) {
    return `Your maintenance estimate is ${plan.tdee} kcal and your daily target is ${plan.calories} kcal — ${plan.calories < plan.tdee ? `a ${plan.tdee - plan.calories} kcal deficit` : plan.calories > plan.tdee ? `a ${plan.calories - plan.tdee} kcal surplus` : 'maintenance'}.\n\nPrioritise ${plan.protein} g protein, ${plan.fiber} g fibre, and keep the rest flexible. You've logged ${today.kcal} kcal today, so ${remainingKcal} kcal remain. Weigh yourself 3–5 mornings a week and judge the plan on the weekly average.`
  }
  if (has('sleep', 'tired', 'fatigue', 'recovery', 'rest day')) {
    return `Recovery is where the adaptation happens${name}. Aim for 7–9 hours in bed, a consistent wake time, and 10–20 minutes of daylight early in the day.\n\nIn the gym, don't chase soreness: ${plan.days.length} well-executed days beats 6 sloppy ones. If sleep is short, drop the last set of your isolation work before you drop the compound lifts. Rest days are part of the plan — walking and easy mobility are fine.`
  }
  if (has('deload', 'overtraining', 'burned out', 'burnt out')) {
    return `A deload is cheap insurance. Take one when two or more markers drop for a week: bar speed, motivation, sleep, joint aches, or gym performance.\n\nSimple version: keep the same exercises, cut sets by ~40%, and leave 3–4 reps in reserve. Keep eating at ${plan.calories} kcal and keep walking. One easy week usually buys 4–6 productive ones.`
  }
  if (has('motivat', 'discipline', 'consistent', 'habit', 'give up')) {
    return `Motivation follows evidence, not the other way around${name}. Pick the smallest version of the habit you'd still respect: one lift, 20 minutes, or hitting protein.\n\nTrack sessions here — your streak is proof. You've trained ${thisWeek.length} time${thisWeek.length === 1 ? '' : 's'} this week and ${sessions.length} in total. Aim for ${plan.days.length}/week and let a missed day be a day, not a decision.`
  }
  if (has('supplement', 'creatine', 'whey', 'protein powder', 'vitamin')) {
    return `The short, evidence-backed list: creatine monohydrate 3–5 g/day (any time), whey or another protein powder if you struggle to hit ${plan.protein} g, vitamin D if you're deficient or rarely outdoors, and caffeine before training if you tolerate it.\n\nEverything else is optional. Supplements are the 5%, not the plan — training, calories and sleep come first.`
  }
  if (has('meal', 'what should i eat', 'food', 'recipe', 'eat today')) {
    return `With ${remainingProtein} g protein and ${remainingKcal} kcal left today, build one meal around a protein anchor plus a fist of vegetables and a carb you enjoy.\n\nExample: 200 g chicken or tofu, a large bowl of greens, 150–200 g cooked rice or potatoes, olive oil or avocado for fats. Or Greek yogurt, berries, oats and a scoop of whey. Keep it boring enough to repeat and tasty enough to keep doing.`
  }
  if (has('form', 'technique', 'how do i', 'hurt', 'pain', 'injur')) {
    return `If this is sharp pain, numbness, or a joint that feels unstable, stop and see a physio — I can't diagnose that${name}.\n\nFor ordinary technique questions: reduce the load until you can own the full range, film one set from the side, and use the exercise notes in Train. Add load only when every rep looks the same. A physio or coach seeing you move is worth more than any generic cue.`
  }
  if (has('time', 'minute', 'busy', 'short workout', 'short session', '30 min', 'quick')) {
    return `Short sessions work if you keep the big movements. Do 2 compounds (3 sets each) + 1 accessory (2 sets), resting 90–120 seconds, and stop there — 25 minutes is enough.\n\nWith your ${plan.days.length}-day split, don't add extra days; just make each one count. A 20-minute session logged beats a perfect session planned.`
  }
  if (has('weight', 'scale', 'weigh', 'water weight')) {
    return `Daily weight is 60% noise. Weigh most mornings after the bathroom, before food, and judge only the 7-day average. Normal swings: 1–2 kg from sodium, carbs and stress.\n\nFor ${GOAL_META[profile.goal].label.toLowerCase()}, expect roughly ${profile.goal === 'fat' ? '0.4–0.8% of bodyweight per week' : profile.goal === 'muscle' ? '0.1–0.25% per week' : 'a slow recomp over 8–12 weeks'}. If the 3-week trend is flat, adjust food or steps — not the plan every week.`
  }
  if (has('shoulder', 'delt', 'overhead')) {
    return `Add shoulder volume after the big presses${name}, not before them. Two sets of lateral raises 2–3×/week is a good start — lead with the elbows, stop at shoulder height, and keep the load light enough that the last rep looks like the first.\n\nIf a press hurts overhead, switch to a neutral-grip dumbbell press or a landmine press at a 45° angle. Sharp pain is a stop sign, not a cue.`
  }
  if (has('arm', 'bicep', 'tricep', 'curl')) {
    return `Arms grow from tension and progression, not from endless pump sets. Pick one curl and one triceps movement, keep them in the 10–15 rep range, and add a set or a little load when you hit the top.\n\nOn your split you already get plenty of indirect arm work from rows, presses and pull-ups. 4–8 direct sets per week is enough for most people; more is not automatically better.`
  }
  if (has('warm', 'stretch', 'mobility')) {
    return `Warm-up: 5 minutes of easy movement, then 2–3 progressively heavier sets of the first exercise. Save long static stretching for after training or separate sessions.\n\nFor your ${plan.days[0]?.name ?? 'first'} day, start with the first compound: empty bar or light dumbbells × 10, then ~50%, ~75%, then your working weight. That's it.`
  }
  if (has('split', 'program', 'routine', 'days', 'plan')) {
    return `You're on a ${plan.days.length}-day split: ${plan.days.map((d) => d.name).join(', ')}. It's built around ${plan.days.length <= 3 ? 'full-body frequency' : 'a balanced push/pull/legs structure'} and your ${profile.equipment} setup.\n\nRun it for at least 8 weeks before changing the structure. Progress load or reps first, then add a set, then consider a different split. The best split is the one you can repeat.`
  }
  if (has('hello', 'hi ', 'hey', 'who are you', 'what can you do')) {
    return `I'm your Baseline coach${name}. I can work with your actual numbers — ${plan.calories} kcal, ${plan.protein} g protein, ${plan.days.length} training days — and help with plateaus, exercise swaps, meals, recovery and adherence.\n\nFor a deeper conversational answer on any topic, you can connect a free Gemini, Groq or OpenRouter key in Settings. The built-in coach never leaves your device.`
  }

  const fallback = `Here's what I'd focus on${name}: hit ${plan.protein} g protein and ${plan.calories} kcal, complete ${plan.days.length} sessions this week, and add a little load or a rep when you hit the top of the range.\n\nAsk me about plateaus, soreness, cardio, meals, sleep, deloads or your split and I'll use your logged numbers. For open-ended coaching, connect a free AI key in Settings — it still runs directly from this device.`
  return fallback
}

export async function askCoach(
  history: ChatMessage[],
  profile: Profile,
  plan: Plan,
  sessions: Session[],
  foods: FoodEntry[],
  ai: AISettings,
): Promise<string> {
  const question = history[history.length - 1]?.content ?? ''
  if (ai.provider === 'offline') {
    await new Promise((r) => setTimeout(r, 350))
    return offlineAnswer(question, profile, plan, sessions, foods)
  }

  const system = buildSystemPrompt(profile, plan, sessions, foods)
  const model = ai.model || defaultModel(ai.provider)
  const msgs = history.slice(-10)

  try {
    if (ai.provider === 'gemini') {
      if (!ai.apiKey) throw new Error('Add your Gemini API key in Settings first.')
      // Gemini expects alternating roles; merge consecutive turns defensively.
      const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = []
      for (const m of msgs) {
        const role = m.role === 'assistant' ? 'model' : 'user'
        const lastTurn = contents[contents.length - 1]
        if (lastTurn && lastTurn.role === role) lastTurn.parts[0].text += `\n\n${m.content}`
        else contents.push({ role, parts: [{ text: m.content }] })
      }
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(ai.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: 0.6, maxOutputTokens: 700 },
          }),
        },
      )
      if (!res.ok) throw new Error(await apiError(res))
      const data = await res.json()
      const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? ''
      if (!text) throw new Error('The model returned an empty reply. Try again.')
      return text.trim()
    }

    if (ai.provider === 'ollama') {
      const base = 'http://localhost:11434/v1/chat/completions'
      const res = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: system }, ...msgs],
          temperature: 0.6,
          max_tokens: 700,
          stream: false,
        }),
      })
      if (!res.ok) throw new Error(await apiError(res))
      const data = await res.json()
      const text = data?.choices?.[0]?.message?.content ?? ''
      if (!text) throw new Error('Ollama returned an empty reply. Is the model pulled?')
      return text.trim()
    }

    const url = ai.provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions'
    if (!ai.apiKey) throw new Error(`Add your ${PROVIDER_META[ai.provider].name} API key in Settings first.`)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ai.apiKey}`,
    }
    if (ai.provider === 'openrouter') {
      headers['HTTP-Referer'] = location.origin
      headers['X-Title'] = 'Baseline Fitness'
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: system }, ...msgs],
        temperature: 0.6,
        max_tokens: 700,
      }),
    })
    if (!res.ok) throw new Error(await apiError(res))
    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content ?? ''
    if (!text) throw new Error('The model returned an empty reply. Try again.')
    return text.trim()
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      throw new Error(
        ai.provider === 'ollama'
          ? 'Could not reach Ollama on localhost:11434. Start it, then relaunch with OLLAMA_ORIGINS=* so the app is allowed to connect.'
          : 'Could not reach the provider. Check your internet connection or network/VPN, then try again or switch provider.',
      )
    }
    throw new Error(msg)
  }
}

async function apiError(res: Response): Promise<string> {
  let detail = ''
  try {
    const raw = await res.text()
    try {
      const body = JSON.parse(raw) as { error?: { message?: string } | string; message?: string }
      detail =
        (typeof body.error === 'string' ? body.error : body.error?.message) ||
        body.message ||
        ''
    } catch {
      detail = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    }
    detail = detail.slice(0, 160)
  } catch { /* ignore */ }
  if (res.status === 401 || res.status === 403) {
    return `The API key was rejected (${res.status}). Check it in Settings.${detail ? ` ${detail}` : ''}`
  }
  if (res.status === 429) {
    return `Free-tier limit reached (429). Wait a little or switch provider/model.${detail ? ` ${detail}` : ''}`
  }
  return `Request failed (${res.status}).${detail ? ` ${detail}` : ' Check your connection and model id.'}`
}

export async function testCoach(ai: AISettings): Promise<string> {
  if (ai.provider === 'offline') return 'Built-in coach ready — no network needed.'
  if (ai.provider !== 'ollama' && !ai.apiKey) throw new Error('Paste an API key first, then test the connection.')
  const res = await fetch(
    ai.provider === 'gemini'
      ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ai.model || defaultModel('gemini'))}:generateContent?key=${encodeURIComponent(ai.apiKey)}`
      : ai.provider === 'ollama'
        ? 'http://localhost:11434/v1/chat/completions'
        : ai.provider === 'groq'
          ? 'https://api.groq.com/openai/v1/chat/completions'
          : 'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: ai.provider === 'gemini'
        ? { 'Content-Type': 'application/json' }
        : { 'Content-Type': 'application/json', ...(ai.provider === 'ollama' ? {} : { Authorization: `Bearer ${ai.apiKey}` }) },
      body: JSON.stringify(
        ai.provider === 'gemini'
          ? { contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: connected' }] }], generationConfig: { maxOutputTokens: 20 } }
          : {
            model: ai.model || defaultModel(ai.provider),
            messages: [{ role: 'user', content: 'Reply with exactly: connected' }],
            max_tokens: 20,
          },
      ),
    },
  ).catch(() => {
    throw new Error(
      ai.provider === 'ollama'
        ? 'Could not reach Ollama on localhost:11434. Start it, then relaunch with OLLAMA_ORIGINS=* so the app can connect.'
        : 'Could not reach the provider. Check your internet connection or network/VPN, then try again.',
    )
  })
  if (!res.ok) throw new Error(await apiError(res))
  return 'Connected. Your key works.'
}
