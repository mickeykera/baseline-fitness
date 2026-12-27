import {
  EXERCISES, HOLD_RANGE, SPLITS, STRETCH_RANGE, isActivity, isLifting, pickExercise, slotsFor, weekSpec,
  type DayType, type Exercise, type Pattern, type WeekDay,
} from './data'
import { ENGINE_VERSION, energyFor, type NoticeId } from './science'

/* ------------------------------------------------------------------ types */

export type Sex = 'male' | 'female'
export type Goal = 'fat' | 'muscle' | 'recomp' | 'strength'
export type Experience = 'beginner' | 'intermediate' | 'advanced'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'high'
export type Equipment = 'gym' | 'home' | 'bodyweight'
export type Units = 'metric' | 'imperial'
export type Provider = 'baseline' | 'offline' | 'gemini' | 'groq' | 'openrouter' | 'ollama'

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
  /** Maintenance measured from this person's own logs, once they accept it. */
  measuredTdee?: number
  /** The workouts this person chose. Missing means the goal decides. */
  week?: WeekDay[]
  diet?: Diet
  /** Foods to leave out of every suggestion. */
  avoid?: Avoid[]
}

export type Diet = 'any' | 'pescatarian' | 'vegetarian' | 'vegan'
export type Avoid = 'gluten' | 'dairy' | 'egg' | 'nuts' | 'fish' | 'shellfish' | 'soy' | 'sesame' | 'pork'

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
  /** Missing on plans saved before the maths was versioned. */
  engine?: number
  notices?: NoticeId[]
  /** Set when someone keeps their numbers, so we stop asking for a while. */
  keptOn?: string
  /** Set once someone changes exercises by hand, so we never replace them silently. */
  edited?: boolean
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
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export interface FoodEntry {
  id: string
  date: string
  name: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
  meal?: MealSlot
  serving?: string
  qty?: number
  source?: 'manual' | 'preset' | 'library' | 'custom' | 'meal' | 'barcode' | 'health'
  externalId?: string
}
export interface WaterEntry { id: string; date: string; ml: number }
export interface CustomFood {
  id: string
  name: string
  brand?: string
  serving: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  favorite?: boolean
  createdAt: string
}
export interface MealTemplateItem {
  meal?: MealSlot
  name: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
}
export interface MealTemplate {
  id: string
  name: string
  meal?: MealSlot
  items: MealTemplateItem[]
  createdAt: string
}
export interface HealthDay {
  date: string
  steps?: number
  activeKcal?: number
  sleepMin?: number
  restingHr?: number
  workoutMin?: number
  source?: string
}
export interface HealthSettings {
  provider: '' | 'health-connect' | 'healthkit' | 'file' | 'sample'
  lastSyncAt: string | null
  lastSource: string
  importNutrition: boolean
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
  water: WaterEntry[]
  customFoods: CustomFood[]
  foodFavorites: string[]
  mealTemplates: MealTemplate[]
  healthDays: HealthDay[]
  health: HealthSettings
  ai: AISettings
  subscription: Subscription
  aiUsage: AIUsage
  createdAt: string
}

export interface AIUsage {
  /** Local calendar day the counter belongs to, YYYY-MM-DD. */
  date: string
  /** Hosted coach requests used today. */
  hosted: number
}

export interface Account {
  id: string
  name: string
  email: string
  passwordSalt: string
  passwordHash: string
  createdAt: string
}

export type SubscriptionTier = 'free' | 'pro'
export type SubscriptionStatus = 'inactive' | 'active' | 'offline' | 'expired'

export interface Subscription {
  tier: SubscriptionTier
  licenseKey: string
  status: SubscriptionStatus
  variant: string
  customerEmail: string
  activatedAt: string | null
  expiresAt: string | null
  lastCheckedAt: string | null
}

/* ------------------------------------------------------------------ state */

export const DEFAULT_AI: AISettings = { provider: 'baseline', apiKey: '', model: '' }

export const DEFAULT_SUBSCRIPTION: Subscription = {
  tier: 'free',
  licenseKey: '',
  status: 'inactive',
  variant: '',
  customerEmail: '',
  activatedAt: null,
  expiresAt: null,
  lastCheckedAt: null,
}

export const DEFAULT_AI_USAGE: AIUsage = { date: '', hosted: 0 }

export const DEFAULT_HEALTH_SETTINGS: HealthSettings = {
  provider: '',
  lastSyncAt: null,
  lastSource: '',
  importNutrition: true,
}

export const DEFAULT_STATE: AppState = {
  version: 1,
  onboarded: false,
  profile: null,
  plan: null,
  sessions: [],
  weights: [],
  foods: [],
  water: [],
  customFoods: [],
  foodFavorites: [],
  mealTemplates: [],
  healthDays: [],
  health: DEFAULT_HEALTH_SETTINGS,
  ai: DEFAULT_AI,
  subscription: DEFAULT_SUBSCRIPTION,
  aiUsage: DEFAULT_AI_USAGE,
  createdAt: new Date().toISOString(),
}

const ENV = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env) ?? {}

/** Public monetization config. Checkout URLs and the AI proxy are injected at
 *  build time; everything else works with the defaults. */
export const PRO_CONFIG = {
  monthlyCheckout: ENV.VITE_LEMON_CHECKOUT_MONTHLY || '',
  annualCheckout: ENV.VITE_LEMON_CHECKOUT_ANNUAL || '',
  licenseApi: (ENV.VITE_LICENSE_API || 'https://api.lemonsqueezy.com/v1/licenses').replace(/\/$/, ''),
  aiProxy: (ENV.VITE_AI_PROXY_URL || '').replace(/\/$/, ''),
  freeProfiles: 1,
  freeDailyMessages: 15,
  proDailyMessages: 300,
  monthlyPrice: '$6.99',
  annualPrice: '$49',
  annualMonthly: '$4.08',
} as const

export const hostedAiReady = () => PRO_CONFIG.aiProxy.length > 0
export const checkoutReady = () => PRO_CONFIG.monthlyCheckout.length > 0 || PRO_CONFIG.annualCheckout.length > 0

export function checkoutUrl(plan: 'monthly' | 'annual'): string {
  return plan === 'annual' ? PRO_CONFIG.annualCheckout : PRO_CONFIG.monthlyCheckout
}

/** Stable per-install id used only for anonymous rate limiting at the AI
 *  proxy. It is random, never derived from the profile, and can be cleared. */
export function deviceId(): string {
  const key = 'baseline.device.v1'
  try {
    const existing = localStorage.getItem(key)
    if (existing && existing.length >= 16) return existing
    const id = randomId().replace(/-/g, '') + randomId().replace(/-/g, '').slice(0, 8)
    localStorage.setItem(key, id)
    return id
  } catch {
    return 'anonymous-device'
  }
}

/** Hosted coach allowance for today, accounting for the local day rollover. */
export function aiQuota(state: AppState, isPro: boolean): { used: number; limit: number; left: number } {
  const used = state.aiUsage.date === todayISO() ? state.aiUsage.hosted : 0
  const limit = isPro ? PRO_CONFIG.proDailyMessages : PRO_CONFIG.freeDailyMessages
  return { used, limit, left: Math.max(0, limit - used) }
}

export function subscriptionIsPro(s: Subscription | null | undefined): boolean {
  if (!s || s.tier !== 'pro' || !s.licenseKey) return false
  if (s.status !== 'active' && s.status !== 'offline') return false
  if (s.status === 'offline') {
    const last = s.lastCheckedAt ? new Date(s.lastCheckedAt).getTime() : 0
    if (Date.now() - last > 14 * 86_400_000) return false
  }
  if (s.expiresAt && new Date(s.expiresAt).getTime() < Date.now()) return false
  return true
}

export interface LicenseResult {
  valid: boolean
  status: string
  variant: string
  customerEmail: string
  expiresAt: string | null
  error?: string
}

/** Lemon Squeezy's public license endpoint. No secret key is involved, so the
 *  check can run from the web, Capacitor or Tauri shell. */
export async function validateLicenseKey(raw: string): Promise<LicenseResult> {
  const key = raw.trim()
  const empty: LicenseResult = {
    valid: false, status: 'inactive', variant: '', customerEmail: '', expiresAt: null,
    error: 'Paste the license key from your purchase email.',
  }
  if (!key) return empty

  const res = await fetch(
    PRO_CONFIG.aiProxy ? `${PRO_CONFIG.aiProxy}/license` : `${PRO_CONFIG.licenseApi}/validate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ license_key: key }),
    },
  )

  let data: {
    valid?: boolean
    error?: string | null
    license_key?: { status?: string; variant_name?: string; expires_at?: string | null }
    meta?: { customer_email?: string; variant_name?: string }
  } | null = null
  try { data = await res.json() } catch { /* handled below */ }

  if (!res.ok) {
    if (res.status >= 500) throw new Error('The license server is unavailable. Try again in a minute.')
    return { ...empty, error: data?.error || `License check failed (${res.status}).` }
  }

  const license = data?.license_key ?? {}
  const status = license.status ?? (data?.valid ? 'active' : 'inactive')
  const expiresAt = license.expires_at ?? null
  const expired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false
  const valid = !!data?.valid && status === 'active' && !expired

  return {
    valid,
    status: expired ? 'expired' : status,
    variant: license.variant_name ?? data?.meta?.variant_name ?? '',
    customerEmail: data?.meta?.customer_email ?? '',
    expiresAt,
    error: valid
      ? undefined
      : expired
        ? 'That license has expired. Renew it from your Lemon Squeezy receipt.'
        : data?.error || 'That license is not active. Check the key or your billing portal.',
  }
}
const KEY = 'baseline.state.v1'
const ACCOUNTS_KEY = 'baseline.accounts.v1'
const ACTIVE_ACCOUNT_KEY = 'baseline.active-account.v1'
const DEVICE_SUB_KEY = 'baseline.subscription.v1'

export function loadDeviceSubscription(): Subscription | null {
  try {
    const raw = localStorage.getItem(DEVICE_SUB_KEY)
    if (!raw) return null
    return { ...DEFAULT_SUBSCRIPTION, ...(JSON.parse(raw) as Partial<Subscription>) }
  } catch {
    return null
  }
}

export function saveDeviceSubscription(sub: Subscription) {
  try { localStorage.setItem(DEVICE_SUB_KEY, JSON.stringify(sub)) } catch { /* ignore */ }
}

export function withDeviceSubscription(state: AppState): AppState {
  const device = loadDeviceSubscription()
  if (!device) return state
  return { ...state, subscription: device }
}

function hydrate(parsed: Partial<AppState> | null | undefined): AppState {
  const foods = Array.isArray(parsed?.foods)
    ? parsed.foods.map((f) => (f.meal ? f : { ...f, meal: 'lunch' as MealSlot }))
    : []
  const healthDays = Array.isArray(parsed?.healthDays)
    ? parsed.healthDays.filter((d) => d && typeof d.date === 'string')
    : []
  return {
    ...structuredClone(DEFAULT_STATE),
    ...(parsed || {}),
    foods,
    water: Array.isArray(parsed?.water) ? parsed.water : [],
    customFoods: Array.isArray(parsed?.customFoods) ? parsed.customFoods : [],
    foodFavorites: Array.isArray(parsed?.foodFavorites) ? parsed.foodFavorites : [],
    mealTemplates: Array.isArray(parsed?.mealTemplates) ? parsed.mealTemplates : [],
    healthDays,
    health: { ...DEFAULT_HEALTH_SETTINGS, ...(parsed?.health || {}) },
    ai: { ...DEFAULT_AI, ...(parsed?.ai || {}), model: currentModel(parsed?.ai?.model ?? '') },
    subscription: { ...DEFAULT_SUBSCRIPTION, ...(parsed?.subscription || {}) },
    aiUsage: { ...DEFAULT_AI_USAGE, ...(parsed?.aiUsage || {}) },
  }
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

/** Returns a copy of the account with a fresh salt and hash. */
export async function resetAccountPassword(account: Account, password: string): Promise<Account> {
  const salt = randomId()
  return { ...account, passwordSalt: salt, passwordHash: await derivePassword(password, salt) }
}

export function waterForDay(water: WaterEntry[], date: string): number {
  return water.reduce((total, w) => (w.date === date ? total + w.ml : total), 0)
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

const GOAL_META: Record<Goal, { label: string; blurb: string }> = {
  fat: { label: 'Fat loss', blurb: 'Keep muscle, lose fat at a sustainable pace' },
  muscle: { label: 'Build muscle', blurb: 'Lean surplus, progressive overload, enough protein' },
  recomp: { label: 'Recomposition', blurb: 'Train hard at maintenance and let body composition shift' },
  strength: { label: 'Get stronger', blurb: 'Heavy compounds, low reps, long rests' },
}

export const GOAL_LABEL = (g: Goal) => GOAL_META[g].label
export const GOAL_BLURB = (g: Goal) => GOAL_META[g].blurb

/** Sets and range for one exercise, whether planned, swapped in or added. */
export function planEntry(ex: Exercise, p: Pick<Profile, 'goal' | 'experience'>, type: DayType = 'full'): PlanExercise {
  const level = p.experience === 'beginner' ? 0 : p.experience === 'intermediate' ? 1 : 2
  const base = { exerciseId: ex.id, pattern: ex.pattern }
  const entry = (sets: number, [repMin, repMax]: [number, number]): PlanExercise => ({ ...base, sets, repMin, repMax })

  switch (ex.pattern) {
    case 'cardio': return entry(1, ([[20, 30], [30, 40], [40, 60]] as [number, number][])[level])
    case 'yoga': return entry(1, ([[20, 30], [30, 45], [45, 60]] as [number, number][])[level])
    case 'sport': return entry(1, ([[30, 45], [45, 60], [60, 90]] as [number, number][])[level])
    case 'warmup': return entry(1, [8, 10])
    case 'cooldown': return entry(1, [5, 5])
    // Short efforts first. Four times four minutes is the protocol in Helgerud 2007.
    case 'intervals': return level === 2 ? entry(4, [4, 4]) : entry(level === 0 ? 6 : 8, [1, 1])
    case 'stretch': return entry(2, STRETCH_RANGE)
  }

  const compound = !!ex.compound
  const beginner = level === 0
  const compoundSets = beginner ? 3 : p.goal === 'strength' || p.goal === 'muscle' ? 4 : 3
  const isoSets = beginner ? 2 : p.goal === 'muscle' ? 3 : 2
  if (ex.hold) return entry(isoSets, HOLD_RANGE)
  if (type === 'circuit') return entry(3, [12, 15])

  const small = !compound || ['core', 'shoulder', 'arms', 'calf'].includes(ex.pattern)
  const reps: [number, number] =
    p.goal === 'strength' && compound ? (beginner ? [5, 8] : [4, 6])
      : p.goal === 'strength' ? [8, 10]
        : p.goal === 'muscle' && compound ? [6, 10]
          : p.goal === 'recomp' && compound ? [8, 12]
            : [10, 15]
  const extra = p.goal === 'fat'
  return entry(compound ? compoundSets : isoSets, small
    ? [Math.max(8, reps[0] + (extra ? 2 : 0)), Math.max(12, reps[1] + (extra ? 3 : 2))]
    : reps)
}

export function generatePlan(p: Profile): Plan {
  const e = energyFor(p)

  const daysWanted = Math.max(1, Math.min(6, p.days))
  const chosenWeek = p.week?.length === daysWanted ? p.week : undefined
  const spec = chosenWeek ? weekSpec(chosenWeek) : SPLITS[daysWanted]
  const seenTypes: Record<string, number> = {}

  const days: PlanDay[] = spec.map((d, dayIndex) => {
    const variant = seenTypes[d.type] ?? 0
    seenTypes[d.type] = variant + 1
    const activity = chosenWeek?.[dayIndex].activity
    const chosen: string[] = []
    const exercises: PlanExercise[] = []
    let armSlot = 0
    const add = (pattern: Pattern) => {
      const picked = isActivity(pattern) && activity && EXERCISES.find((x) => x.id === activity && x.pattern === pattern)
      // Push days train triceps, pull days biceps, and arm days alternate.
      const muscle = pattern !== 'arms' ? undefined
        : d.type === 'push' ? 'Triceps' : d.type === 'pull' ? 'Biceps'
          : d.type === 'arms' ? (armSlot++ % 2 ? 'Triceps' : 'Biceps') : undefined
      const ex = picked || pickExercise(pattern, p.equipment, variant, chosen, d.type === 'circuit' ? 'fat' : p.goal, muscle)
      // Nothing left that this person has the equipment for.
      if (!ex) return
      chosen.push(ex.id)
      exercises.push(planEntry(ex, p, d.type))
    }
    slotsFor(d.type, p.goal).forEach(add)
    while (isLifting(d.type) && exercises.length < 4) {
      const before = exercises.length
      add('core')
      if (exercises.length === before) break
    }
    return { name: d.name, type: d.type, focus: d.focus, exercises }
  })

  const kg = Math.abs(e.kgPerWeek)
  const pace = e.change < 0
    ? `about ${kg.toFixed(2)} kg a week to start`
    : e.change > 0 ? `up to ${kg.toFixed(2)} kg a week gained` : 'weight held steady'

  return {
    engine: ENGINE_VERSION,
    createdAt: new Date().toISOString(),
    bmr: e.bmr, tdee: e.tdee, calories: e.calories,
    protein: e.protein, carbs: e.carbs, fat: e.fat, fiber: e.fiber, waterMl: e.waterMl,
    notices: e.notices,
    days,
    summary: `${GOAL_META[p.goal].label} · ${e.calories.toLocaleString()} kcal · ${daysWanted} training ${daysWanted === 1 ? 'day' : 'days'} · ${pace}`,
  }
}

/** How a set is counted: true for a timed hold. */
export type LogKind = boolean | 'min' | 'stretch'
export function logKind(ex: Pick<Exercise, 'hold' | 'minutes' | 'stretch'> | undefined): LogKind {
  return ex?.minutes ? 'min' : ex?.stretch ? 'stretch' : !!ex?.hold
}
/** What one set is measured in. */
export function repUnit(ex: Pick<Exercise, 'hold' | 'minutes' | 'stretch'> | undefined): 'reps' | 'seconds' | 'min' {
  return ex?.minutes ? 'min' : ex?.hold || ex?.stretch ? 'seconds' : 'reps'
}

/** Rep, second or minute range for whatever exercise ends up in a slot. */
export function repRange(ex: Pick<Exercise, 'hold'> | undefined, pe: { repMin: number; repMax: number }): [number, number] {
  if (ex?.hold) return HOLD_RANGE
  // The slot was planned for a timed hold but now has a counted exercise.
  if (pe.repMin === HOLD_RANGE[0] && pe.repMax === HOLD_RANGE[1]) return [10, 15]
  return [pe.repMin, pe.repMax]
}

/** "3 × 8–12", "2 × 20–30 seconds" or "30–40 min". */
export function setsLabel(ex: Exercise | undefined, pe: Pick<PlanExercise, 'sets' | 'repMin' | 'repMax'>): string {
  const [a, b] = repRange(ex, pe)
  const unit = repUnit(ex)
  const range = a === b ? `${a}` : `${a}–${b}`
  return `${unit === 'min' && pe.sets === 1 ? '' : `${pe.sets} × `}${range}${unit === 'reps' ? '' : ` ${unit}`}`
}

/** The planned entry behind a logged exercise, after swaps, edits or additions. */
export function entryFor(day: PlanDay, log: Pick<ExerciseLog, 'exerciseId'>, index: number, p: Profile): PlanExercise {
  const exact = day.exercises.find((e) => e.exerciseId === log.exerciseId)
  if (exact) return exact
  const ex = EXERCISES.find((x) => x.id === log.exerciseId)
  const slot = day.exercises[index]
  if (ex && slot?.pattern === ex.pattern) return slot
  return ex ? planEntry(ex, p, day.type) : slot ?? day.exercises[0]
}

/** Seconds of rest: long enough to keep the next set strong. Zero means no timer. */
export function restSeconds(
  ex: Pick<Exercise, 'compound' | 'pattern'> | undefined, goal: Goal, type?: DayType, minutes = 1,
): number {
  if (ex && isActivity(ex.pattern)) return ex.pattern === 'intervals' ? (minutes >= 4 ? 180 : 90) : 0
  if (type === 'circuit') return 30
  return ex?.compound ? (goal === 'strength' ? 180 : 120) : 75
}

export function sessionMinutes(day: PlanDay, goal: Goal): number {
  const seconds = day.exercises.reduce((n, pe) => {
    const ex = EXERCISES.find((x) => x.id === pe.exerciseId)
    const work = ex?.minutes ? ((pe.repMin + pe.repMax) / 2) * 60 : 45
    // Stretches are held on both sides.
    return n + pe.sets * ((ex?.stretch ? 60 : work) + restSeconds(ex, goal, day.type, pe.repMax))
  }, 0)
  return Math.max(5, Math.round(((isLifting(day.type) ? 5 : 0) + seconds / 60) / 5) * 5)
}

const MUSCLE_OF: Partial<Record<Pattern, string>> = {
  pushH: 'Chest', pullH: 'Back', pullV: 'Back', pushV: 'Shoulders', shoulder: 'Shoulders',
  squat: 'Quads', lunge: 'Quads', hinge: 'Glutes and hamstrings', arms: 'Arms', core: 'Core', calf: 'Calves',
}

/** Direct weekly sets per muscle. Indirect work is not counted. */
export function weeklySets(plan: Pick<Plan, 'days'>): { muscle: string; sets: number }[] {
  const out = new Map<string, number>()
  for (const d of plan.days) for (const e of d.exercises) {
    const muscle = MUSCLE_OF[e.pattern]
    if (muscle) out.set(muscle, (out.get(muscle) ?? 0) + e.sets)
  }
  return [...out].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets)
}

/* --------------------------------------------------------------- nutrition */

export function todayISO(): string {
  const d = new Date()
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

export function isoAddDays(iso: string, days: number): string {
  // Calendar arithmetic in UTC, so the result never depends on the device time zone.
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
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
      fiber: a.fiber + (f.fiber ?? 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  )
}

export function healthForDay(days: HealthDay[], date: string): HealthDay | null {
  return days.find((d) => d.date === date) ?? null
}

export interface HealthSummary {
  days: number
  avgSteps: number | null
  avgSleepMin: number | null
  avgRestingHr: number | null
  avgActiveKcal: number | null
  avgWorkoutMin: number | null
  totalSteps: number
}

/** Averages over the trailing window ending today (or the latest data date). */
export function healthSummary(days: HealthDay[], window = 7, endDate = todayISO()): HealthSummary {
  const start = isoAddDays(endDate, -(window - 1))
  const rows = days.filter((d) => d.date >= start && d.date <= endDate)
  const avg = (pick: (d: HealthDay) => number | undefined): number | null => {
    const vals = rows.map(pick).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
  }
  return {
    days: rows.length,
    avgSteps: avg((d) => d.steps),
    avgSleepMin: avg((d) => d.sleepMin),
    avgRestingHr: avg((d) => d.restingHr),
    avgActiveKcal: avg((d) => d.activeKcal),
    avgWorkoutMin: avg((d) => d.workoutMin),
    totalSteps: rows.reduce((n, d) => n + (d.steps ?? 0), 0),
  }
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
  hold: LogKind = false,
): { weight: number | null; reps: number; note: string } {
  let done: SetLog[] = []
  for (let i = sessions.length - 1; i >= 0 && !done.length; i--) {
    done = sessions[i].exercises.find((e) => e.exerciseId === exerciseId)?.sets.filter((s) => s.done) ?? []
  }
  if (hold === 'stretch') return { weight: null, reps: repMax, note: 'Ease into a gentle pull and breathe. It should never hurt.' }
  if (hold === 'min') {
    if (repMin === repMax) return { weight: null, reps: repMin, note: done.length ? 'If the last effort matched the first, add one more.' : 'Finish feeling you could have done one more.' }
    if (!done.length) return { weight: null, reps: repMin, note: 'Start with the shorter time. Easy is the right effort.' }
    const last = Math.min(...done.map((s) => s.reps))
    return last >= repMax
      ? { weight: null, reps: last, note: 'You reached the full time. Stay here, or pick up the pace a little.' }
      : { weight: null, reps: Math.min(repMax, Math.max(repMin, last + 2)), note: 'Add a minute or two when it feels comfortable.' }
  }
  if (!done.length) {
    return hold
      ? { weight: null, reps: repMin, note: 'First time. Hold until your form starts to slip.' }
      : { weight: null, reps: repMin, note: 'First time. Pick a load you could lift for 2 more reps than the target.' }
  }
  // Judge the heaviest load used, and the weakest set done with it.
  const weight = Math.max(...done.map((s) => s.weight))
  const reps = Math.min(...done.filter((s) => s.weight === weight).map((s) => s.reps))
  const topped = reps >= repMax

  if (hold) {
    return topped
      ? { weight, reps: repMax, note: 'You reached the top time. Try a harder variation or add load.' }
      : { weight, reps: Math.min(repMax, reps + 5), note: 'Add 5 seconds to every set.' }
  }
  if (weight <= 0) {
    return topped
      ? { weight: 0, reps: reps + 1, note: 'Add a rep, lower more slowly, or swap to a harder variation.' }
      : { weight: 0, reps: reps + 1, note: 'Body weight. Add one rep to every set.' }
  }
  if (topped) {
    // Always move up at least one 2.5 kg step: 2.5% of a light load rounds back to the same weight.
    const next = Math.max(Math.round((weight * 1.025) / 2.5) * 2.5, weight + 2.5)
    return { weight: next, reps: repMin, note: `Every set reached ${repMax}. Add load and restart at ${repMin}.` }
  }
  return { weight, reps: Math.max(repMin, reps + 1), note: `Same load. Add load once every set reaches ${repMax}.` }
}

/* ------------------------------------------------------------------- coach */

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export function exerciseName(id: string): string {
  return EXERCISES.find((e) => e.id === id)?.name ?? id
}

export const PROVIDER_META: Record<Provider, { name: string; cost: string; note: string; models: string[] }> = {
  baseline: {
    name: 'Baseline AI',
    cost: 'Included — free daily allowance',
    note: 'Hosted coaching model with your full context. Pro unlocks the stronger model and a much higher limit.',
    models: ['baseline-pro', 'baseline-standard'],
  },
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
    models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
  },
  groq: {
    name: 'Groq',
    cost: 'Free tier — no card',
    note: 'Very fast open models. Free rate limits reset daily.',
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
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

/** Models their providers have switched off, mapped to the current equivalent. */
const RETIRED_MODELS: Record<string, string> = {
  'gemini-2.5-flash': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.8-flash',
  'llama-3.3-70b-versatile': 'openai/gpt-oss-120b',
  'llama-3.1-8b-instant': 'openai/gpt-oss-20b',
}

export function currentModel(model: string): string {
  return RETIRED_MODELS[model] ?? model
}

export function defaultModel(p: Provider): string {
  return PROVIDER_META[p].models[0] ?? ''
}

export function buildSystemPrompt(
  profile: Profile,
  plan: Plan,
  sessions: Session[],
  foods: FoodEntry[],
  healthDays: HealthDay[] = [],
): string {
  const recent = sessions.slice(-5).map((s) => {
    const sets = s.exercises.map((e) => {
      const done = e.sets.filter((x) => x.done)
      if (!done.length) return null
      const unit = repUnit(EXERCISES.find((x) => x.id === e.exerciseId))
      return `${exerciseName(e.exerciseId)}: ${done.map((x) => `${x.weight > 0 ? `${x.weight}kg×` : ''}${x.reps}`).join(', ')}${unit === 'reps' ? '' : ` ${unit}`}`
    }).filter(Boolean).join('; ')
    return `${s.date} ${s.dayName} — ${sets || 'no completed sets'} (${Math.round(s.durationSec / 60)} min)`
  }).join('\n') || 'No sessions logged yet.'
  const today = nutritionForDay(foods, todayISO())
  const dates = [...new Set(sessions.map((s) => s.date))]
  const week = dates.filter((d) => d >= weekStart(todayISO())).length
  const health = healthSummary(healthDays, 7)
  const healthLine = health.days
    ? `\nHEALTH DATA (last 7 days from phone health apps)
${health.avgSteps != null ? `Average steps: ${Math.round(health.avgSteps)}/day. ` : ''}${health.avgSleepMin != null ? `Average sleep: ${(health.avgSleepMin / 60).toFixed(1)} h/night. ` : ''}${health.avgRestingHr != null ? `Resting HR: ${Math.round(health.avgRestingHr)} bpm. ` : ''}${health.avgActiveKcal != null ? `Active energy: ${Math.round(health.avgActiveKcal)} kcal/day. ` : ''}${health.avgWorkoutMin != null ? `Workout minutes: ${Math.round(health.avgWorkoutMin)}/day.` : ''}`
    : ''

  return `You are Baseline Coach, an evidence-based strength, physique and nutrition coach.
You are direct, specific and practical. You are not a doctor or dietitian; flag pain, injury, pregnancy, eating disorders or medical conditions and tell the person to see a qualified professional.
Answer the actual question first, then explain the why. Default to 3–6 short sentences or a short list. Use the user's own numbers below; never invent data. If a number is missing, say so and give the rule of thumb.
When programming, stay inside their equipment, weekly days and goal. Prefer compound movements, double progression (add reps, then load), 0–3 reps in reserve, at least 10 weekly sets per muscle for growth, and heavy loads (80% of 1RM or more) for 2–3 sets when the goal is strength. Do not program around pain you cannot assess.
Accuracy rules: use the targets below exactly and do not recalculate them. Never state a study, statistic or citation unless it appears in this prompt. Say when evidence is weak or when you are giving a rule of thumb. Never recommend a deficit to anyone under 18, pregnant, breastfeeding, underweight or describing disordered eating. Never recommend eating below 1,200 kcal (women) or 1,500 kcal (men), or any prescription or banned drug.
If the question is vague, make one reasonable assumption, state it, and give a concrete next step. Do not pad answers with warnings or repeat the question.

USER PROFILE
Name: ${profile.name || 'Athlete'}; sex ${profile.sex}; age ${profile.age}; ${profile.heightCm} cm; ${profile.weightKg} kg; goal ${GOAL_META[profile.goal].label}; experience ${profile.experience}; ${profile.days} days/week; equipment ${profile.equipment}; daily activity ${profile.activity}; units ${profile.units}.
Diet: ${profile.diet && profile.diet !== 'any' ? profile.diet : 'no restriction given'}${profile.avoid?.length ? `; avoids ${profile.avoid.join(', ')} (treat as an allergy and never suggest foods containing these)` : ''}. Workout types: ${plan.days.map((d) => d.name).join(', ')}.

CURRENT TARGETS
${plan.calories} kcal, ${plan.protein} g protein, ${plan.carbs} g carbs, ${plan.fat} g fat, ${plan.fiber} g fibre, ${plan.waterMl} ml water. Estimated resting energy ${plan.bmr} kcal, maintenance ${plan.tdee} kcal${profile.measuredTdee ? ' (measured from their logs)' : ' (equation estimate, often 10% off or more)'}.
Today so far: ${today.kcal} kcal, ${today.protein} g protein, ${today.carbs} g carbs, ${today.fat} g fat, ${today.fiber.toFixed(0)} g fibre. Remaining: ${Math.max(0, plan.calories - today.kcal)} kcal, ${Math.max(0, plan.protein - today.protein)} g protein.${healthLine}

TRAINING PLAN (${plan.days.length} days)
${plan.days.map((d) => `${d.name} — ${d.exercises.map((e) => `${exerciseName(e.exerciseId)} ${setsLabel(EXERCISES.find((x) => x.id === e.exerciseId), e)}`).join('; ')}`).join('\n')}

ADHERENCE
${week} sessions logged this week, ${sessions.length} in total. Streak: ${streakOf(sessions)} days.

RECENT LOGS
${recent}`
}

function offlineAnswer(
  qRaw: string,
  profile: Profile,
  plan: Plan,
  sessions: Session[],
  foods: FoodEntry[],
  healthDays: HealthDay[] = [],
  foodReply: string | null = null,
): string {
  const lifts = plan.days.filter((d) => isLifting(d.type)).length
  const q = qRaw.toLowerCase()
  const today = nutritionForDay(foods, todayISO())
  const remainingProtein = Math.max(0, Math.round(plan.protein - today.protein))
  const remainingKcal = Math.max(0, Math.round(plan.calories - today.kcal))
  const health = healthSummary(healthDays, 7)
  const healthLine = health.avgSteps != null
    ? ` Your health sync shows an average of ${Math.round(health.avgSteps).toLocaleString()} steps/day over the last 7 days.`
    : health.avgSleepMin != null
      ? ` Your health sync shows an average of ${(health.avgSleepMin / 60).toFixed(1)} hours of sleep.`
      : ''
  const ws = weekStart(todayISO())
  const thisWeek = sessions.filter((s) => s.date >= ws)
  const last = sessions[sessions.length - 1]
  const name = profile.name ? `, ${profile.name}` : ''

  // Match from the start of a word, so "ill" never fires on "will" or "still".
  const has = (...words: string[]) => words.some((w) =>
    new RegExp(`(^|[^a-z])${w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${w.endsWith(' ') ? '([^a-z]|$)' : ''}`).test(q))

  // Safety questions come before everything else, whatever other words they contain.
  if (has('chest pain', 'chest tight', 'faint', 'passed out', 'blacked out', 'can\'t breathe', 'cannot breathe', 'heart attack', 'palpitation')) {
    return `Stop training now. Chest pain, fainting or trouble breathing can be an emergency, so call your local emergency number or get to urgent care. Don't train again until a doctor has cleared you.`
  }
  if (has('anorexi', 'bulimi', 'purg', 'binge', 'eating disorder', 'throw up', 'starve', 'starving myself', 'laxative')) {
    return `I'm glad you brought this up. It isn't something a calorie target can help with, and tracking can make it harder. Please put the numbers aside for now and talk to a doctor, a dietitian or someone you trust. If you feel unsafe, contact your local emergency number or a crisis line today.`
  }
  if (has('pregnan', 'postpartum', 'breastfeed', 'breast feed', 'miscarr')) {
    return `Please don't use this app's calorie targets while you are pregnant or breastfeeding. They were not designed for it, and a deficit is not appropriate without medical advice.\n\nMany people keep training through pregnancy, but clear your plan with your doctor or midwife first. Avoid maximal lifts and holding your breath, and stop and get help for bleeding, dizziness, chest pain, fluid loss or reduced movement from your baby.`
  }
  if (has('pain', 'hurt', 'injur', 'numb', 'swollen', 'sprain', 'tore ', 'torn')) {
    return `I can't diagnose pain${name}. If it is sharp, swollen, numb, getting worse or changes how you move, stop that exercise and see a doctor or physio.\n\nIf it is mild and familiar, use a lighter load and only the range that stays comfortable, or swap to another exercise with the same movement in Train. Keep training the areas that feel fine.`
  }
  if (profile.age < 18 && has('lose', 'cut', 'deficit', 'diet', 'fast', 'calorie', 'lean', 'shred', 'supplement', 'creatine')) {
    return `Because you are under 18, I won't suggest a calorie deficit or supplements. Your body still needs energy to grow. Train with good technique, eat regular meals and sleep well. If your weight worries you, talk to a parent and a doctor or dietitian.`
  }

  if (foodReply) return foodReply

  if (has('type of workout', 'types of workout', 'change my workout', 'change workout', 'different workout', 'other workout', 'yoga', 'pilates', 'tai chi', 'hiit', 'interval training', 'swim', 'cycling', 'bored', 'boring')) {
    return `You can choose what you do each day${name}. Open Train and tap Change my week. Pick from lifting, circuits, easy cardio, intervals, yoga or Pilates, stretching, and sport or classes.\n\nYour week is now: ${plan.days.map((d) => d.name).join(', ')}. Keep at least two lifting days if you want to build or keep muscle. You can also change the exercises inside any workout with Edit workout.`
  }
  if (has('plateau', 'stuck', 'not losing', 'no progress', 'stopped losing', 'not seeing')) {
    return `Plateaus are usually a measurement problem before they are a physiology problem${name}.\n\n1. Check the trend, not one weigh-in: compare this week's average to the average 2–3 weeks ago.\n2. If the weight hasn't moved in 3 weeks and you're logging food honestly, drop ~150 kcal from carbs or add 1,500–2,000 steps a day.\n3. If lifts are also flat, you may be under-recovering — sleep and protein first (target ${plan.protein} g/day), then add a deload week.\n\nYour current target is ${plan.calories} kcal. Don't cut harder than ~20% below TDEE (${plan.tdee} kcal); that's where muscle loss and adherence both get worse.`
  }
  if (has('sore', 'doms', 'soreness', 'ache')) {
    return `Soreness is not a scorecard${name}. If it's mild and symmetrical, train — a warm-up usually reduces it. If it's sharp, one-sided, or changes your movement, back off and get it looked at.\n\nFor the next session: keep the same load, reduce sets by ~30%, and prioritise sleep and ${plan.protein} g protein/day. Persistent soreness despite easy weeks can mean your weekly volume jumped too fast — aim for roughly 10–20 hard sets per muscle per week.`
  }
  if (has('cardio', 'steps', 'walk', 'running', 'run ')) {
    return `For ${GOAL_META[profile.goal].label.toLowerCase()}, cardio is a tool — not the whole plan.${healthLine}\n\nStart with 7,000–9,000 steps/day. Keep 2–3 easy Zone 2 sessions of 25–40 minutes, and put hard intervals on non-leg days or after lifting. Walking is the most fatigue-efficient option because it barely touches recovery. Your plan has ${lifts} lifting ${lifts === 1 ? 'day' : 'days'} and ${plan.days.length - lifts} other. You can swap a day for cardio in Train, under Change my week.`
  }
  if (has('protein', 'how much protein')) {
    return `You're targeting ${plan.protein} g of protein per day (about ${(plan.protein / profile.weightKg).toFixed(1)} g/kg). In 49 trials, muscle gain levelled off at about 1.6 g/kg a day, so more than your target is optional.\n\nSpread it over 3–4 meals of ~${Math.round(plan.protein / 4)} g. ${profile.diet && profile.diet !== 'any' || profile.avoid?.length ? 'For sources that fit how you eat, open Food and tap Advice.' : 'Easy anchors: Greek yogurt (~10 g/100 g), cooked chicken breast (~31 g/100 g), eggs (~6 g each), firm tofu (~17 g/100 g), whey (~24 g/scoop).'} You have ${remainingProtein} g left today.`
  }
  if (has('lose fat', 'lose weight', 'fat loss', 'cutting', 'get lean', 'drop fat', 'body fat', 'shred')) {
    return `For fat loss, protect muscle while the scale trends down${name}. Keep protein at ${plan.protein} g and a moderate deficit around ${plan.calories} kcal — roughly ${Math.max(0, plan.tdee - plan.calories)} kcal below your estimated maintenance.\n\n${lifts ? `Lift ${lifts}×/week with the same effort` : 'Add two lifting days a week'}, walk 7,000–10,000 steps a day, and judge progress on the 7-day average over 3 weeks. Around 0.5–1% of bodyweight per week is the usual upper range for keeping muscle, and slower is fine; faster usually costs muscle, training quality or adherence.`
  }
  if (has('gain weight', 'bulk', 'surplus', 'build muscle', 'put on muscle', 'size')) {
    return `To build muscle, keep the surplus small${name}. Your target is ${plan.calories} kcal with ${plan.protein} g protein — roughly ${Math.max(0, plan.calories - plan.tdee)} kcal above maintenance.\n\nA gain of 0.1–0.25% of bodyweight per week is enough for most lifters. Progress load or reps on the main lifts, sleep 7–9 hours, and review the weekly average. If the scale climbs faster than that for 3 weeks, trim ~150 kcal from carbs or fat.`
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
  if (has('technique', 'form check', 'hurt', 'pain', 'injur', 'sharp')) {
    return `If this is sharp pain, numbness, or a joint that feels unstable, stop and see a physio — I can't diagnose that${name}.\n\nFor ordinary technique questions: reduce the load until you can own the full range, film one set from the side, and use the exercise notes in Train. Add load only when every rep looks the same. A physio or coach seeing you move is worth more than any generic cue.`
  }
  if (has('short workout', 'short session', '30 min', '25 min', 'quick workout', 'no time', 'busy', 'minutes')) {
    return `Short sessions work if you keep the big movements. Do 2 compounds (3 sets each) + 1 accessory (2 sets), resting 90–120 seconds, and stop there — 25 minutes is enough.\n\nWith your ${plan.days.length}-day split, don't add extra days; just make each one count. A 20-minute session logged beats a perfect session planned.`
  }
  if (has('weight', 'scale', 'weigh', 'water weight')) {
    return `Daily weight is mostly noise. Weigh most mornings after the bathroom, before food, and judge only the 7-day average. Normal swings: 1–2 kg from sodium, carbs and stress.\n\nFor ${GOAL_META[profile.goal].label.toLowerCase()}, expect roughly ${profile.goal === 'fat' ? 'up to 0.5–1% of bodyweight per week' : profile.goal === 'muscle' ? '0.1–0.25% per week' : 'a slow recomp over 8–12 weeks'}. If the 3-week trend is flat, adjust food or steps — not the plan every week.`
  }
  if (has('shoulder', 'delt', 'overhead')) {
    return `Add shoulder volume after the big presses${name}, not before them. Two sets of lateral raises 2–3×/week is a good start — lead with the elbows, stop at shoulder height, and keep the load light enough that the last rep looks like the first.\n\nIf a press hurts overhead, switch to a neutral-grip dumbbell press or a landmine press at a 45° angle. Sharp pain is a stop sign, not a cue.`
  }
  if (has(' arm', 'arms', 'bicep', 'tricep', 'curl')) {
    return `Arms grow from tension and progression, not from endless pump sets. Pick one curl and one triceps movement, keep them in the 10–15 rep range, and add a set or a little load when you hit the top.\n\nOn your split you already get plenty of indirect arm work from rows, presses and pull-ups. 4–8 direct sets per week is enough for most people; more is not automatically better.`
  }
  if (has('warm', 'stretch', 'mobility')) {
    return `Warm-up: 5 minutes of easy movement, then 2–3 progressively heavier sets of the first exercise. Save long static stretching for after training or separate sessions.\n\nFor your ${plan.days[0]?.name ?? 'first'} day, start with the first compound: empty bar or light dumbbells × 10, then ~50%, ~75%, then your working weight. That's it.`
  }
  if (has('split', 'program', 'routine', 'days', 'plan')) {
    return `You're on a ${plan.days.length}-day plan: ${plan.days.map((d) => d.name).join(', ')}. ${lifts} of those ${lifts === 1 ? 'is a lifting day' : 'are lifting days'}. To change the mix, open Train and tap Change my week.\n\nRun it for at least 8 weeks before changing the structure. Progress load or reps first, then add a set, then consider a different split. The best split is the one you can repeat.`
  }
  if (has('bench', 'bench press')) {
    return `Bench progress is usually a technique and frequency problem before it is a programme problem${name}.\n\nBench 2–3×/week: one heavier day in the 4–6 rep range, one moderate day at 6–10, and keep 1–2 reps in reserve. Pull your shoulder blades back and down, keep your forearms vertical under the bar, and touch the same spot on your chest every rep. Add 1–2.5 kg only when all sets hit the top of the range with clean form.\n\nIf the bar stalls halfway, add a close-grip or pin press for 2–3 sets of 6–8. If it stalls off the chest, add a paused bench for 3 sets of 3–5.`
  }
  if (has('squat', 'deadlift', 'hinge')) {
    return `For squats and deadlifts, the fastest fix is usually a smaller range you can own${name}. Reduce the load by 10–20%, film one set from the side, and stop the set when your back position changes.\n\nSquat: brace before you descend, knees track over the toes, and drive the floor away. Deadlift: bar over mid-foot, pull the slack out, then push the floor down. Add load weekly only while every rep looks the same. Sharp back or knee pain is a stop sign — get it assessed.`
  }
  if (has('pull-up', 'pullup', 'chin-up', 'chinup')) {
    return `Pull-ups respond to frequency and quality, not one heroic set${name}. Do 3–4 sets of 3–6 reps, 2–3×/week, and stop each set 1 rep before failure.\n\nIf you can't do one: 3 sets of 20–30 second negatives, or band-assisted reps, then build to 5 clean reps. If you can do 8+, add load rather than more reps. Keep the ribs down and lead with the chest, not the chin.`
  }
  if (has('abs', 'core', 'six pack')) {
    return `Visible abs are mostly a body-fat outcome; a strong trunk is a training outcome${name}. Train both.\n\n2–3×/week: one anti-extension drill (dead bug or plank, 3×20–40 s), one anti-rotation drill (Pallof press, 3×10/side), and one flexion drill (cable or machine crunch, 3×10–15). Add load or reps over time. You can't out-crunch ${plan.calories} kcal — the deficit does the revealing.`
  }
  if (has('glute', 'hip thrust')) {
    return `Glutes grow from loaded hip extension and a stable pelvis${name}. Use hip thrusts or glute bridges 2×/week for 3 sets of 8–12, plus a split squat or RDL for 3 sets of 8–10.\n\nAt the top of a hip thrust, tuck the ribs and squeeze for a full second — don't hyperextend the lower back. Add load when 12 clean reps feel easy. Direct glute work is worth 6–10 sets/week on top of squats and deadlifts.`
  }
  if (has('chest', 'pec')) {
    return `For chest growth, cover a press and a fly${name}: one horizontal press (bench or dumbbell press) for 3–4 sets of 6–10, and one fly or cable crossover for 2–3 sets of 10–15, 2×/week.\n\nUse a full range with control; don't bounce. If your shoulders complain, use a neutral grip or a slight decline. Ten to twenty hard sets per week is the productive range — more is not better if recovery drops.`
  }
  if (has('how many sets', 'volume', 'sets per', 'too many sets')) {
    return `For muscle growth, aim for at least 10 hard sets per muscle a week${name}, spread over 2 sessions. For strength, 2–3 heavy sets per lift, twice a week, is enough (ACSM 2026). Start at the low end if you're newer or sleep is short.\n\nCount only sets taken within ~3 reps of failure. If performance is still climbing week to week, the volume is working. If joints ache, sleep drops and loads stall for 2 weeks, cut sets by 30–40% for a week before adding anything.`
  }
  if (has('rpe', 'rir', 'failure', 'how many reps', 'rep range')) {
    return `Use reps in reserve (RIR) instead of chasing failure${name}. Most working sets should end with 1–3 reps left; save 0–1 RIR for the last set of isolation work.\n\nCompound lifts: 4–8 reps for strength, 6–12 for muscle. Isolation: 10–20. If you can't describe how many reps you had left, the set was probably too easy or too sloppy. Log the load and reps and beat them next time.`
  }
  if (has('rest between', 'how long rest', 'rest time', 'rest period')) {
    return `Rest long enough to keep the next set quality high${name}. Compounds: 2–3 minutes. Isolation: 60–90 seconds. If you're gasping or the reps drop by more than ~20%, rest longer.\n\nShort rests feel productive but often just reduce volume load. A session timer is fine; ego-resting 45 seconds on squats is not.`
  }
  if (has('progress', 'overload', 'add weight', 'increase weight')) {
    return `Progressive overload is a rule, not a feeling${name}. Use double progression: stay at the same load until you hit the top of the rep range on every set, then add the smallest jump available (usually 1–2.5 kg) and restart at the bottom.\n\nIf load can't increase, add a rep, a set, or a slower lowering phase — one variable at a time. Your log is the source of truth; if the numbers aren't moving over 3–4 weeks, change one input, not the whole plan.`
  }
  if (has('knee', 'lower back', 'back pain', 'shoulder pain', 'joint')) {
    return `I can't diagnose joint pain${name}. If it's sharp, swollen, numb, or getting worse, stop and see a physio or doctor.\n\nFor mild, familiar irritation: reduce load and range to what stays pain-free, swap to a machine or neutral grip, and keep training the rest of the body. Do not push through a joint that changes your movement. A clinician who can see you move is worth more than any generic cue.`
  }
  if (has('sick', 'ill', 'cold', 'flu', 'fever')) {
    return `Use the neck rule${name}: symptoms above the neck (mild cold, congestion) — easy training is usually fine. Fever, chest symptoms, body aches or exhaustion — rest and hydrate.\n\nWhen you return, start at ~60–70% of your usual load and volume for one session. Don't try to "make up" the missed week; just resume the plan. Protein and fluids matter more than training on those days.`
  }
  if (has('alcohol', 'drinking', 'beer', 'wine')) {
    return `Alcohol is calories first and recovery second${name}. It adds 7 kcal/g, blunts sleep quality, and can reduce training performance the next day.\n\nYou don't need perfect abstinence to make progress. Keep it occasional, count the drinks in your log, and avoid heavy sessions the morning after. If fat loss stalls, look at liquid calories before cutting food.`
  }
  if (has('fasting', 'intermittent', 'omad', 'skip breakfast', 'fasted', 'fast ')) {
    return `Intermittent fasting is an adherence tool, not a metabolic advantage${name}. If a shorter eating window helps you hit ${plan.calories} kcal and ${plan.protein} g protein, use it.\n\nThe risk is under-eating protein and over-eating late. Aim for 2–3 protein anchors inside the window, and keep training quality high. Total calories and protein still decide the result.`
  }
  if (has('vegan', 'vegetarian', 'plant-based', 'plant based')) {
    return `Plant-based works fine if protein and micronutrients are planned${name}. Target ${plan.protein} g/day from tofu, tempeh, seitan, lentils, beans, edamame, soy milk and a pea/rice blend.\n\nUse fortified B12, and watch iron, zinc, iodine and omega-3 (algae oil). Combine legumes with grains across the day. Creatine 3–5 g/day is especially useful if you eat no animal products.`
  }
  if (has('eat out', 'restaurant', 'takeaway', 'takeout', 'travel', 'hotel', 'holiday', 'vacation', 'trip')) {
    return `Restaurant and travel days are about damage control, not perfection${name}. Pick a protein anchor first (grilled chicken, fish, steak, tofu), add vegetables, and choose one starch. Sauces and drinks are where the hidden calories live.\n\nAt a hotel gym: goblet squats, push-ups, split squats, rows with a dumbbell, and a plank. Two rounds of 10–12 reps is a real session. Keep walking; steps are the most portable tool you have.`
  }
  if (has('sugar', 'junk', 'craving', 'snack', 'sweets')) {
    return `Cravings usually mean the day is too restrictive or protein is too low${name}. Get ${plan.protein} g protein and 25–35 g fibre in before you decide about treats.\n\nThen plan the treat instead of banning it: one serving, after a meal, logged. A 150–200 kcal snack fits most targets. If you're hungry every night, your deficit may be too aggressive — check the weekly trend before cutting more.`
  }
  if (has('hydration', 'dehydrat', 'how much water', 'drink water', 'water intake')) {
    return `Aim for roughly ${(plan.waterMl / 1000).toFixed(1)} litres of drinks a day${name}, plus the water in food, and more in heat or on long training days. Urine should be pale straw, not clear or dark.\n\nSweat losses of 1–2% bodyweight already reduce performance. Add a pinch of salt and a carb source for sessions over 60–75 minutes; plain water is fine for shorter ones. Coffee and tea count toward fluids.`
  }
  if (has('fibre', 'fiber', 'constipat', 'digest')) {
    return `Your fibre target is about ${plan.fiber} g/day${name}. Build it from whole foods: beans, lentils, oats, berries, vegetables, chia and whole grains.\n\nIncrease gradually and drink enough water, or you'll feel bloated. If digestion is poor, spread fibre across meals and test one source at a time. A fibre supplement is fine, but food gives you more nutrients for the same calories.`
  }
  if (has('caffeine', 'coffee', 'pre-workout', 'pre workout')) {
    return `Caffeine is the most reliable legal performance aid${name}. 3–6 mg/kg (roughly 200–400 mg for most people) 45–60 minutes before training works for many.\n\nAvoid it within 8–10 hours of bed if sleep is fragile. Pre-workout powders are mostly caffeine plus filler — coffee is cheaper and easier to dose. If you have heart conditions, anxiety or are pregnant, ask a clinician first.`
  }
  if (has('stress', 'anxiety', 'overwhelmed', 'busy life')) {
    return `When stress is high, shrink the plan instead of abandoning it${name}. Keep the two biggest sessions and replace the rest with a 20-minute walk or a short full-body session.\n\nSleep and food consistency do more for recovery than an extra set. Aim for ${plan.protein} g protein and a repeatable calorie target, and treat training as stress relief rather than another performance review.`
  }
  if (has('gym anxiety', 'embarrass', 'self-conscious', 'judged')) {
    return `Most people in a gym are thinking about their own set${name}. Start in a quieter corner, use machines or dumbbells, and bring a written plan so you always know the next move.\n\nHeadphones, a cap and a first exercise you're confident with reduce the spotlight feeling. You belong there at any level. Consistency will do more for your confidence than waiting until you feel ready.`
  }
  if (has('pregnan', 'postpartum', 'period', 'menstrual', 'cycle')) {
    return `Training can continue through pregnancy and menstruation, but the plan should be individual${name}. Clear any new programme with your obstetrician or a clinician who knows your history.\n\nGeneral guardrails: avoid maximal lifting and breath-holding, keep effort moderate, and stop for pain, bleeding, dizziness or reduced fetal movement. Around your period, performance may dip — keep the same plan but autoregulate load. This is not medical advice.`
  }
  if (has('too late', 'older', 'over 40', 'over 50', 'in my 40s', 'in my 50s', 'in my 60s', 'age ')) {
    return `It is not too late${name}. Adults in their 50s, 60s and beyond gain strength and muscle with the same principles — the recovery margin is just smaller.\n\nStart with 2–3 full-body sessions, 8–12 reps, 2–3 reps in reserve, and progress slowly. Keep protein at ${plan.protein} g, add walking, and prioritise sleep and joint-friendly variations. If you have cardiovascular disease, uncontrolled blood pressure or recent surgery, clear the plan with your doctor first.`
  }
  if (has('beginner', 'new to', 'start lifting', 'never trained')) {
    return `Start with 2–3 full-body sessions a week${name}. One squat pattern, one hinge, one push, one pull, one carry or core — 2–3 sets of 8–12, leaving 2–3 reps in reserve.\n\nYour first month is about technique and consistency, not soreness. Add a little load when all sets hit 12 clean reps. Your current plan already fits that structure; run it for 8 weeks before changing anything.`
  }
  if (has('home', 'dumbbell', 'bands', 'no gym', 'bodyweight')) {
    return `You can build real muscle with the kit you have${name}. Use tempo and unilateral work to make light loads harder: 3-second lowers, paused reps, split squats, single-arm rows, push-up variations and band pull-aparts.\n\nAim for 10–20 hard sets per muscle, even if that means more reps per set. Progress by adding reps, then a slower tempo, then a harder variation. Your plan already filters exercises to your ${profile.equipment} setup.`
  }
  if (has('swap', 'replace', 'alternative', 'substitute')) {
    return `Swap by movement pattern, not by exercise name${name}. Keep the same pattern and challenge: horizontal push → push-up or dumbbell press; horizontal pull → row; squat → split squat or leg press; hinge → RDL or hip thrust.\n\nPick the swap that feels stable and lets you progress load or reps. Change one exercise at a time and give it 3–4 weeks before judging it.`
  }
  if (has('hello', 'hi ', 'hey', 'who are you', 'what can you do')) {
    return `I'm your Baseline coach${name}. I can use your actual numbers — ${plan.calories} kcal, ${plan.protein} g protein, ${plan.days.length} training days — and help with plateaus, exercise swaps, meals, recovery, injuries and adherence.\n\nAsk a specific question and I'll give a specific answer. Pro adds the hosted Baseline AI for longer, more open-ended coaching; the built-in coach always works offline.`
  }

  const fallback = `I can answer that best with one more detail${name}. Are you asking about training, food, recovery or adherence?\n\nIn the meantime, the highest-leverage next step from your data: hit ${plan.protein} g protein and ${plan.calories} kcal today, complete the next ${plan.days[0]?.name ?? 'session'}, and add a rep or a small load when you reach the top of the range.\n\nYou can also ask me about plateaus, soreness, cardio, meals, sleep, deloads, a specific lift or your split — I'll use your logged numbers.`
  return fallback
}

/** Online AI providers require adults, and Google bars its API from apps used
 *  by under-18s. Younger people always get the built-in coach. */
export function onlineAiAllowed(profile: Profile, provider: Provider): boolean {
  return profile.age >= 18 || provider === 'ollama' || provider === 'offline'
}

export async function askCoach(
  history: ChatMessage[],
  profile: Profile,
  plan: Plan,
  sessions: Session[],
  foods: FoodEntry[],
  ai: AISettings,
  subscription?: Subscription,
  healthDays: HealthDay[] = [],
): Promise<string> {
  const question = history[history.length - 1]?.content ?? ''
  const builtIn = async () => {
    const [{ foodAnswer }] = await Promise.all([import('./coachFood'), new Promise((r) => setTimeout(r, 350))])
    return offlineAnswer(question, profile, plan, sessions, foods, healthDays, foodAnswer(question, profile, plan, foods, sessions))
  }
  if (ai.provider === 'offline' || !onlineAiAllowed(profile, ai.provider)) {
    return builtIn()
  }

  if (ai.provider === 'baseline') {
    // A build without a deployed proxy still works: fall back to the local
    // engine rather than failing the first conversation.
    if (!hostedAiReady()) {
      return builtIn()
    }
    const pro = subscriptionIsPro(subscription)
    const system = buildSystemPrompt(profile, plan, sessions, foods, healthDays)
    const msgs = history.slice(-12).map((m) => ({ role: m.role, content: m.content }))
    const res = await fetch(`${PRO_CONFIG.aiProxy}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(pro && subscription?.licenseKey ? { Authorization: `Bearer ${subscription.licenseKey}` } : {}),
      },
      body: JSON.stringify({
        messages: msgs,
        system,
        deviceId: deviceId(),
        tier: pro ? 'pro' : 'free',
      }),
    })
    if (!res.ok) {
      if (res.status === 402 || res.status === 403) {
        throw new Error('Your free hosted messages are used up for today. Upgrade to Pro for a much higher limit, or switch to the built-in coach in Settings.')
      }
      if (res.status === 429) {
        throw new Error('The hosted coach is busy or you have hit today’s limit. Try again shortly, or switch to the built-in coach in Settings.')
      }
      throw new Error(await apiError(res))
    }
    const data = await res.json() as { text?: string; model?: string }
    const text = data?.text?.trim() ?? ''
    if (!text) throw new Error('The hosted coach returned an empty reply. Try again.')
    return text
  }

  const system = buildSystemPrompt(profile, plan, sessions, foods, healthDays)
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
            generationConfig: { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: 'low' } },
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
        temperature: 0.3,
        max_tokens: 2048,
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
  if (ai.provider === 'baseline') {
    if (!hostedAiReady()) throw new Error('Baseline AI is not connected in this build. Use the built-in coach or add your own provider key.')
    const res = await fetch(`${PRO_CONFIG.aiProxy}/health`, { headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`Baseline AI is unreachable (${res.status}). Try again shortly.`)
    return 'Baseline AI is online.'
  }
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
          ? { contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: connected' }] }], generationConfig: { maxOutputTokens: 256 } }
          : {
            model: ai.model || defaultModel(ai.provider),
            messages: [{ role: 'user', content: 'Reply with exactly: connected' }],
            max_tokens: 256,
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
