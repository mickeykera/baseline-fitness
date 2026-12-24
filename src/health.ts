import { isoAddDays, todayISO, type FoodEntry, type HealthDay, type MealSlot, type WeightEntry } from './lib'

export interface HealthImportResult {
  days: HealthDay[]
  weights: WeightEntry[]
  foods: FoodEntry[]
  source: string
  summary: string
}

export type HealthPlatform = 'android' | 'ios' | null

const MS_DAY = 86_400_000

/* ------------------------------------------------------------------ dates */

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function dateKeyFromRaw(raw: unknown): string | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null
  const str = String(raw).trim()
  if (!str) return null
  // Dates with no timezone component: keep the calendar day as written so a
  // midnight UTC timestamp doesn't drift to the previous day in the Americas.
  const plain = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/)
  if (plain) return `${plain[1]}-${pad(Number(plain[2]))}-${pad(Number(plain[3]))}`
  // Apple Health export format: "2026-01-01 08:00:00 +0000"
  const apple = str.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2})$/)
  if (apple) {
    const iso = `${apple[1]}-${apple[2]}-${apple[3]}T${apple[4]}:${apple[5]}:${apple[6]}${apple[7]}${apple[8]}:${apple[9]}`
    const dt = new Date(iso)
    if (!Number.isNaN(dt.getTime())) return localDateKey(dt)
    return apple[1] + '-' + apple[2] + '-' + apple[3]
  }
  // Numeric / slash dates (Fitbit, Samsung, Garmin exports).
  const slash = str.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/)
  if (slash) {
    let a = Number(slash[1])
    let b = Number(slash[2])
    let y = Number(slash[3])
    if (y < 100) y += y >= 70 ? 1900 : 2000
    // Assume US month/day/year unless the first number can't be a month.
    const month = a > 12 ? b : a
    const day = a > 12 ? a : b
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return `${y}-${pad(month)}-${pad(day)}`
  }
  const dt = new Date(str)
  if (!Number.isNaN(dt.getTime())) return localDateKey(dt)
  const leading = str.match(/^(\d{4}-\d{2}-\d{2})/)
  return leading ? leading[1] : null
}

function parseDateRaw(raw: string): Date | null {
  const key = dateKeyFromRaw(raw)
  if (!key) return null
  const d = new Date(key + 'T12:00:00')
  return Number.isNaN(d.getTime()) ? null : d
}

/* ------------------------------------------------------------------ numbers */

function parseNum(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (typeof raw !== 'string') return null
  const cleaned = raw.replace(/,/g, '').replace(/[^0-9.+-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.') return null
  const n = Number.parseFloat(cleaned)
  return Number.isFinite(n) ? n : null
}

function parseSleepMinutes(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (typeof raw !== 'string') return null
  const s = raw.trim().toLowerCase()
  // "7h 30m", "7h", "7.5 h"
  const hm = s.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+(?:\.\d+)?)\s*m)?/)
  if (hm) return Number(hm[1]) * 60 + (hm[2] ? Number(hm[2]) : 0)
  // "7:30" (hours:minutes)
  const colon = s.match(/^(\d{1,2}):(\d{2})$/)
  if (colon) return Number(colon[1]) * 60 + Number(colon[2])
  return parseNum(s)
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function round0(n: number): number {
  return Math.round(n)
}

/* ------------------------------------------------------------------ merge */

interface MutableDay {
  date: string
  steps?: number
  activeKcal?: number
  sleepMin?: number
  restingHr?: number
  restingHrSum?: number
  restingHrCount?: number
  workoutMin?: number
  source?: string
}

function emptyDay(date: string, source: string): MutableDay {
  return { date, source }
}

function addSteps(map: Map<string, MutableDay>, date: string, v: number, source: string) {
  if (!Number.isFinite(v) || v <= 0) return
  const d = map.get(date) ?? emptyDay(date, source)
  d.steps = (d.steps ?? 0) + v
  d.source = d.source || source
  map.set(date, d)
}

function addActiveKcal(map: Map<string, MutableDay>, date: string, v: number, source: string) {
  if (!Number.isFinite(v) || v <= 0) return
  const d = map.get(date) ?? emptyDay(date, source)
  d.activeKcal = (d.activeKcal ?? 0) + v
  d.source = d.source || source
  map.set(date, d)
}

function addSleep(map: Map<string, MutableDay>, date: string, v: number, source: string) {
  if (!Number.isFinite(v) || v <= 0) return
  const d = map.get(date) ?? emptyDay(date, source)
  d.sleepMin = Math.min(960, (d.sleepMin ?? 0) + v)
  d.source = d.source || source
  map.set(date, d)
}

function addWorkout(map: Map<string, MutableDay>, date: string, v: number, source: string) {
  if (!Number.isFinite(v) || v <= 0) return
  const d = map.get(date) ?? emptyDay(date, source)
  d.workoutMin = (d.workoutMin ?? 0) + v
  d.source = d.source || source
  map.set(date, d)
}

function setRestingHr(map: Map<string, MutableDay>, date: string, v: number, source: string) {
  if (!Number.isFinite(v) || v < 25 || v > 220) return
  const d = map.get(date) ?? emptyDay(date, source)
  d.restingHrSum = (d.restingHrSum ?? 0) + v
  d.restingHrCount = (d.restingHrCount ?? 0) + 1
  d.source = d.source || source
  map.set(date, d)
}

function setSleepMax(map: Map<string, MutableDay>, date: string, v: number, source: string) {
  if (!Number.isFinite(v) || v <= 0) return
  const d = map.get(date) ?? emptyDay(date, source)
  d.sleepMin = Math.max(d.sleepMin ?? 0, Math.min(960, v))
  d.source = d.source || source
  map.set(date, d)
}

function finalizeDays(map: Map<string, MutableDay>, source: string): HealthDay[] {
  return [...map.values()]
    .map((d) => {
      const out: HealthDay = { date: d.date, source: d.source || source }
      if (d.steps != null) out.steps = Math.round(d.steps)
      if (d.activeKcal != null) out.activeKcal = Math.round(d.activeKcal)
      if (d.sleepMin != null) out.sleepMin = Math.round(d.sleepMin)
      if (d.restingHrCount) out.restingHr = Math.round((d.restingHrSum ?? 0) / d.restingHrCount)
      else if (d.restingHr != null) out.restingHr = Math.round(d.restingHr)
      if (d.workoutMin != null) out.workoutMin = Math.round(d.workoutMin)
      return out
    })
    .filter((d) => d.steps != null || d.activeKcal != null || d.sleepMin != null || d.restingHr != null || d.workoutMin != null)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function mergeHealthDays(existing: HealthDay[], incoming: HealthDay[]): HealthDay[] {
  const map = new Map<string, HealthDay>()
  for (const d of existing) map.set(d.date, { ...d })
  for (const d of incoming) {
    const prev = map.get(d.date)
    map.set(d.date, {
      ...prev,
      ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined && v !== null)),
      date: d.date,
    })
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export function mergeWeights(existing: WeightEntry[], incoming: WeightEntry[]): WeightEntry[] {
  const map = new Map<string, WeightEntry>()
  for (const w of existing) map.set(w.date, w)
  for (const w of incoming) if (Number.isFinite(w.kg) && w.kg > 20) map.set(w.date, w)
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/* ------------------------------------------------------------- Apple Health */

function unescapeXml(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
}

function xmlAttrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {}
  const re = /([\w:-]+)="([^"]*)"/g
  let m: RegExpExecArray | null
  while ((m = re.exec(tag))) out[m[1]] = unescapeXml(m[2])
  return out
}

function parseAppleHealthXml(text: string): HealthImportResult {
  if (!/<HealthData|<Record|<Workout/i.test(text)) {
    throw new Error('That XML file does not look like an Apple Health export. Look for export.xml inside the export archive.')
  }
  const map = new Map<string, MutableDay>()
  const weightMap = new Map<string, number>()
  const source = 'Apple Health'

  // Quantity / category records.
  const recordRe = /<Record\b([^>]*)>/g
  let rec: RegExpExecArray | null
  let records = 0
  while ((rec = recordRe.exec(text))) {
    const a = xmlAttrs(rec[1])
    const type = a.type || ''
    if (!type) continue
    const startKey = dateKeyFromRaw(a.startDate)
    const endKey = dateKeyFromRaw(a.endDate)
    if (!startKey && !endKey) continue
    const key = endKey || startKey!
    const value = parseNum(a.value)

    if (type.endsWith('StepCount')) {
      if (value != null) addSteps(map, startKey || key, value, source)
      records++
    } else if (type.endsWith('ActiveEnergyBurned')) {
      if (value != null) {
        const unit = (a.unit || 'kcal').toLowerCase()
        const kcal = unit === 'kj' ? value / 4.184 : unit === 'cal' ? value / 1000 : value
        addActiveKcal(map, startKey || key, kcal, source)
      }
      records++
    } else if (type.endsWith('RestingHeartRate')) {
      if (value != null) setRestingHr(map, startKey || key, value, source)
      records++
    } else if (type.endsWith('BodyMass') || type.endsWith('Weight')) {
      if (value != null) {
        const unit = (a.unit || 'kg').toLowerCase()
        const kg = unit === 'lb' || unit === 'lbs' ? value * 0.45359237 : unit === 'g' ? value / 1000 : value
        if (kg > 25 && kg < 400) weightMap.set(startKey || key, round1(kg))
      }
      records++
    } else if (type.endsWith('SleepAnalysis')) {
      const v = (a.value || '').toLowerCase()
      const asleep = v.includes('asleep') || v === '1' || v === 'asleep'
      if (asleep && a.startDate && a.endDate) {
        const s = parseDateRaw(a.startDate)
        const e = parseDateRaw(a.endDate)
        if (s && e && e > s) {
          const mins = Math.min(960, (e.getTime() - s.getTime()) / 60000)
          addSleep(map, localDateKey(e), mins, source)
          records++
        }
      }
    }
  }

  // Workout elements.
  const workoutRe = /<Workout\b([^>]*)>/g
  let w: RegExpExecArray | null
  while ((w = workoutRe.exec(text))) {
    const a = xmlAttrs(w[1])
    if (!a.startDate || !a.endDate) continue
    const s = parseDateRaw(a.startDate)
    const e = parseDateRaw(a.endDate)
    if (!s || !e || e <= s) continue
    addWorkout(map, localDateKey(s), (e.getTime() - s.getTime()) / 60000, source)
    records++
  }

  if (records === 0) {
    throw new Error('No steps, sleep, workouts, heart rate, weight or active energy records were found in that Apple Health export.')
  }
  const days = finalizeDays(map, source)
  const weights: WeightEntry[] = [...weightMap.entries()].map(([date, kg]) => ({ date, kg }))
  return {
    days,
    weights,
    foods: [],
    source,
    summary: `Imported ${days.length} day${days.length === 1 ? '' : 's'} and ${weights.length} weigh-in${weights.length === 1 ? '' : 's'} from Apple Health.`,
  }
}

/* ------------------------------------------------------------------ CSV */

function splitCsvLine(line: string, delim: string): string[] {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++ } else quoted = false
      } else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === delim) { out.push(cur); cur = '' }
    else cur += ch
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

function normHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '')
}

const DATE_KEYS = new Set([
  'date', 'day', 'starttime', 'startdate', 'timestamp', 'time', 'datetime', 'recordedat', 'dateutc', 'activitydate', 'sleepdate',
])
const STEPS_KEYS = new Set(['steps', 'stepcount', 'totalsteps', 'steptotal'])
const KCAL_KEYS = new Set([
  'activecalories', 'activecaloriesburned', 'activeenergyburned', 'activekcal', 'activeenergy',
  'caloriesburned', 'calories', 'caloriesout', 'totalcaloriesburned', 'caloriesactive',
])
const SLEEP_KEYS = new Set([
  'sleepminutes', 'minutesasleep', 'totalminutesasleep', 'sleepduration', 'totalsleep', 'sleeptime',
  'sleep', 'asleep', 'sleephours', 'hoursasleep', 'totalsleepminutes',
])
const HR_KEYS = new Set(['restingheartrate', 'restinghr', 'restingpulse', 'rhr', 'restingheartratebpm'])
const HR_FALLBACK = new Set(['heartrate', 'averagerestingheartrate', 'heartrateaverage'])
const WORKOUT_KEYS = new Set([
  'workoutminutes', 'exerciseminutes', 'activeminutes', 'activityminutes', 'minutesactive',
  'exercise', 'workout', 'workoutduration', 'activezone minutes', 'activezoneminutes',
])
const WEIGHT_KEYS = new Set(['weight', 'weightkg', 'bodymass', 'bodymasskg', 'weightlbs', 'weightpounds', 'mass'])

function pickKey(headers: string[], keys: Set<string>): number {
  for (let i = 0; i < headers.length; i++) if (keys.has(headers[i])) return i
  for (let i = 0; i < headers.length; i++) {
    for (const k of keys) if (headers[i].includes(k)) return i
  }
  return -1
}

function parseCsvDuration(row: string[], headers: string[], idx: number): number | null {
  const header = headers[idx] || ''
  const raw = row[idx]
  if (!raw) return null
  const direct = parseSleepMinutes(raw)
  if (direct == null) return null
  if (header.includes('hour')) return direct * 60
  if (header.includes('second')) return direct / 60
  if (header.includes('min')) return direct
  // Bare "sleep" / "sleepduration" columns are usually minutes, but values
  // under 16 are almost certainly hours (e.g. "7.5").
  if (direct <= 16) return direct * 60
  return direct
}

function parseCsvHealth(text: string, source: string): HealthImportResult {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) throw new Error('That file does not contain a header row and any data rows.')
  const delim = lines[0].includes('\t') ? '\t' : (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ','
  const headers = splitCsvLine(lines[0], delim).map(normHeader)
  const dateIdx = pickKey(headers, DATE_KEYS)
  if (dateIdx < 0) {
    throw new Error('Could not find a date column. Export a CSV with a Date/Day/Start Time column from Samsung Health, Fitbit, Garmin or Health Connect.')
  }
  const stepsIdx = pickKey(headers, STEPS_KEYS)
  const kcalIdx = pickKey(headers, KCAL_KEYS)
  const sleepIdx = pickKey(headers, SLEEP_KEYS)
  const hrIdx = pickKey(headers, HR_KEYS)
  const hrFallbackIdx = pickKey(headers, HR_FALLBACK)
  const workoutIdx = pickKey(headers, WORKOUT_KEYS)
  const weightIdx = pickKey(headers, WEIGHT_KEYS)
  const veryActiveIdx = headers.findIndex((h) => h.includes('veryactive') && h.includes('minute'))
  const fairlyActiveIdx = headers.findIndex((h) => h.includes('fairlyactive') && h.includes('minute'))
  const startIdx = headers.findIndex((h) => h === 'starttime' || h === 'startdate' || h === 'sleepstart')
  const endIdx = headers.findIndex((h) => h === 'endtime' || h === 'enddate' || h === 'sleepend')
  if (stepsIdx < 0 && kcalIdx < 0 && sleepIdx < 0 && hrIdx < 0 && hrFallbackIdx < 0 && workoutIdx < 0 && weightIdx < 0 && veryActiveIdx < 0) {
    throw new Error('No recognised health columns were found. Supported columns include steps, calories/active calories, sleep minutes, resting heart rate, workout/active minutes and weight.')
  }

  const map = new Map<string, MutableDay>()
  const weightMap = new Map<string, number>()
  let rows = 0

  for (let li = 1; li < lines.length; li++) {
    const row = splitCsvLine(lines[li], delim)
    if (row.length < 2) continue
    let date = dateKeyFromRaw(row[dateIdx])
    if (!date && startIdx >= 0 && endIdx >= 0) date = dateKeyFromRaw(row[startIdx])
    if (!date) continue
    rows++

    if (stepsIdx >= 0) {
      const v = parseNum(row[stepsIdx])
      if (v != null) addSteps(map, date, v, source)
    }
    if (kcalIdx >= 0) {
      const v = parseNum(row[kcalIdx])
      if (v != null) addActiveKcal(map, date, v, source)
    }
    if (sleepIdx >= 0) {
      const v = parseCsvDuration(row, headers, sleepIdx)
      if (v != null) setSleepMax(map, date, v, source)
    } else if (startIdx >= 0 && endIdx >= 0) {
      const s = parseDateRaw(row[startIdx] || '')
      const e = parseDateRaw(row[endIdx] || '')
      if (s && e && e > s) setSleepMax(map, dateKeyFromRaw(row[endIdx]) || date, (e.getTime() - s.getTime()) / 60000, source)
    }
    if (hrIdx >= 0) {
      const v = parseNum(row[hrIdx])
      if (v != null) setRestingHr(map, date, v, source)
    } else if (hrFallbackIdx >= 0) {
      const v = parseNum(row[hrFallbackIdx])
      if (v != null) setRestingHr(map, date, v, source)
    }
    if (workoutIdx >= 0) {
      const v = parseNum(row[workoutIdx])
      if (v != null) addWorkout(map, date, v, source)
    }
    if (veryActiveIdx >= 0) {
      const v = parseNum(row[veryActiveIdx])
      if (v != null) addWorkout(map, date, v, source)
    }
    if (fairlyActiveIdx >= 0) {
      const v = parseNum(row[fairlyActiveIdx])
      if (v != null) addWorkout(map, date, v, source)
    }
    if (weightIdx >= 0) {
      const v = parseNum(row[weightIdx])
      if (v != null) {
        const h = headers[weightIdx]
        const kg = h.includes('lb') || h.includes('pound') ? v * 0.45359237 : v > 400 ? v * 0.45359237 : v
        if (kg > 25 && kg < 400) weightMap.set(date, round1(kg))
      }
    }
  }

  if (rows === 0) throw new Error('No rows with readable dates were found in that CSV file.')
  const days = finalizeDays(map, source)
  if (!days.length && !weightMap.size) throw new Error('Those rows did not contain any usable health values.')
  const weights: WeightEntry[] = [...weightMap.entries()].map(([date, kg]) => ({ date, kg }))
  return {
    days,
    weights,
    foods: [],
    source,
    summary: `Imported ${days.length} day${days.length === 1 ? '' : 's'} from ${source}.`,
  }
}

/* ------------------------------------------------------------------ JSON */

function pick(obj: Record<string, unknown>, keys: string[]): unknown {
  const entries = Object.entries(obj).map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]/g, ''), v] as const)
  for (const key of keys) {
    const found = entries.find(([k]) => k === key)
    if (found) return found[1]
  }
  for (const key of keys) {
    const found = entries.find(([k]) => k.includes(key))
    if (found) return found[1]
  }
  return undefined
}

function parseJsonHealth(text: string, source: string): HealthImportResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  const map = new Map<string, MutableDay>()
  const weightMap = new Map<string, number>()

  function walk(node: unknown, hintDate?: string, depth = 0) {
    if (!node || depth > 6) return
    if (Array.isArray(node)) {
      for (const item of node) walk(item, hintDate, depth + 1)
      return
    }
    if (typeof node !== 'object') return
    const obj = node as Record<string, unknown>

    // A map keyed by date: { "2026-01-01": { steps: 8000 } }
    const dateKeys = Object.keys(obj).filter((k) => /^\d{4}-\d{2}-\d{2}/.test(k))
    if (dateKeys.length > 0 && !dateKeyFromRaw(pick(obj, ['date', 'starttime', 'startdate', 'day', 'timestamp']))) {
      for (const k of dateKeys) {
        const v = obj[k]
        if (v && typeof v === 'object') walk(v, k.slice(0, 10), depth + 1)
      }
      if (dateKeys.length === Object.keys(obj).length) return
    }

    // Arrays nested in wrapper objects (days, data, records, items, metrics).
    for (const key of ['days', 'data', 'records', 'items', 'metrics', 'entries', 'result', 'results']) {
      const v = obj[key]
      if (Array.isArray(v) || (v && typeof v === 'object' && key === 'data')) walk(v, hintDate, depth + 1)
    }

    const dateRaw = pick(obj, ['date', 'day', 'starttime', 'startdate', 'timestamp', 'datetime', 'time', 'endtime', 'enddate'])
    const date = dateKeyFromRaw(dateRaw) || hintDate || null
    if (!date) return
    const lowerKeys = Object.keys(obj).map((k) => k.toLowerCase())
    const has = (s: string) => lowerKeys.some((k) => k.includes(s))

    // Steps: explicit step fields, or generic count for step-like records.
    const stepRaw = pick(obj, ['steps', 'stepcount', 'totalsteps', 'count'])
    if (stepRaw != null && (has('step') || has('count'))) {
      const v = parseNum(stepRaw)
      if (v != null) addSteps(map, date, v, source)
    }

    const kcalRaw = pick(obj, ['activekcal', 'activecalories', 'activecaloriesburned', 'activeenergyburned', 'caloriesburned', 'calories', 'activeenergy'])
    if (kcalRaw != null) {
      const v = parseNum(kcalRaw)
      if (v != null) addActiveKcal(map, date, v, source)
    } else {
      const nested = obj.energy ?? obj.calories
      if (nested && typeof nested === 'object') {
        const n = nested as Record<string, unknown>
        const v = parseNum(n.inKilocalories ?? n.kilocalories ?? n.kcal ?? n.value)
        if (v != null) addActiveKcal(map, date, v, source)
      }
    }

    const sleepRaw = pick(obj, ['sleepmin', 'sleepminutes', 'minutesasleep', 'totalminutesasleep', 'sleepduration', 'totalsleep', 'sleeptime', 'sleep', 'asleep', 'sleephours', 'hoursasleep'])
    if (sleepRaw != null) {
      const v = parseSleepMinutes(sleepRaw)
      if (v != null) {
        const key = lowerKeys.find((k) => k.includes('sleep') || k.includes('asleep')) ?? ''
        const mins = key.includes('hour') || (v <= 16 && !key.includes('min')) ? v * 60 : v
        setSleepMax(map, date, mins, source)
      }
    }

    const hrRaw = pick(obj, ['restinghr', 'restingheartrate', 'restingpulse', 'rhr'])
    if (hrRaw != null) {
      const v = parseNum(hrRaw)
      if (v != null) setRestingHr(map, date, v, source)
    }

    const workoutRaw = pick(obj, ['workoutmin', 'workoutminutes', 'exerciseminutes', 'activeminutes', 'durationminutes'])
    const startRaw = pick(obj, ['starttime', 'startdate'])
    const endRaw = pick(obj, ['endtime', 'enddate'])
    if (workoutRaw != null) {
      const v = parseNum(workoutRaw)
      if (v != null) addWorkout(map, date, v, source)
    } else if (startRaw && endRaw) {
      const s = parseDateRaw(String(startRaw))
      const e = parseDateRaw(String(endRaw))
      if (s && e && e > s) {
        const mins = (e.getTime() - s.getTime()) / 60000
        if (has('workout') || has('exercise') || has('activity') || has('session')) addWorkout(map, date, mins, source)
        else if (has('sleep')) setSleepMax(map, date, mins, source)
      }
    } else if (pick(obj, ['duration', 'durationmin']) != null && (has('workout') || has('exercise') || has('activity'))) {
      const v = parseNum(pick(obj, ['duration', 'durationmin']))
      // Health Connect durations are usually seconds; explicit durationMin is minutes.
      if (v != null) addWorkout(map, date, pick(obj, ['durationmin']) != null ? v : v / 60, source)
    }

    const weightRaw = pick(obj, ['weightkg', 'weight', 'bodymass', 'mass'])
    if (weightRaw != null && (has('weight') || has('mass'))) {
      let v = parseNum(weightRaw)
      if (v != null) {
        if (has('lb') || has('pound')) v *= 0.45359237
        let kg: number | null = v > 400 ? v * 0.45359237 : v
        const nestedMass = weightRaw && typeof weightRaw === 'object' ? weightRaw as Record<string, unknown> : null
        if (nestedMass) {
          const n = parseNum(nestedMass.inKilograms ?? nestedMass.kilograms ?? nestedMass.value)
          kg = n
        }
        if (kg != null && kg > 25 && kg < 400) weightMap.set(date, round1(kg))
      }
    }
  }

  walk(data)
  const days = finalizeDays(map, source)
  const weights: WeightEntry[] = [...weightMap.entries()].map(([date, kg]) => ({ date, kg }))
  if (!days.length && !weights.length) {
    throw new Error('No health values were found in that JSON. Supported files include Samsung Health, Fitbit, Garmin or Health Connect JSON/CSV exports.')
  }
  return {
    days,
    weights,
    foods: [],
    source,
    summary: `Imported ${days.length} day${days.length === 1 ? '' : 's'}${weights.length ? ` and ${weights.length} weigh-in${weights.length === 1 ? '' : 's'}` : ''} from ${source}.`,
  }
}

/* --------------------------------------------------------------- dispatch */

export function parseHealthExport(filename: string, text: string): HealthImportResult {
  const name = filename.toLowerCase()
  const trimmed = text.trimStart()
  const looksXml = trimmed.startsWith('<') && (/<HealthData|<Record|<Workout/i.test(trimmed) || name.endsWith('.xml'))
  const source = name.includes('samsung') ? 'Samsung Health'
    : name.includes('fitbit') ? 'Fitbit'
      : name.includes('garmin') ? 'Garmin'
        : name.includes('healthconnect') || name.includes('health-connect') || name.includes('takeout') ? 'Health Connect'
          : name.includes('apple') ? 'Apple Health'
            : 'Health file'
  if (looksXml) return parseAppleHealthXml(text)
  if (trimmed.startsWith('{') || trimmed.startsWith('[') || name.endsWith('.json')) return parseJsonHealth(text, source)
  return parseCsvHealth(text, source)
}

export function readHealthFile(file: File): Promise<HealthImportResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read that file.'))
    reader.onload = () => {
      try {
        resolve(parseHealthExport(file.name, String(reader.result ?? '')))
      } catch (e) {
        reject(e instanceof Error ? e : new Error('Import failed.'))
      }
    }
    reader.readAsText(file)
  })
}

/* ---------------------------------------------------------------- native */

export async function detectHealthPlatform(): Promise<HealthPlatform> {
  try {
    const { Capacitor } = await import('@capacitor/core')
    if (!Capacitor.isNativePlatform()) return null
    const p = Capacitor.getPlatform()
    return p === 'android' ? 'android' : p === 'ios' ? 'ios' : null
  } catch {
    return null
  }
}

interface RawNutritionEntry {
  id?: string
  startDate?: string
  name?: string
  mealType?: string
  energyKcal?: number
  macros?: { proteinG?: number; carbohydratesG?: number; fatG?: number; fiberG?: number }
}

function mealSlotFrom(value: string | undefined, date: string): MealSlot {
  const v = (value || '').toLowerCase()
  if (v === 'breakfast' || v === 'lunch' || v === 'dinner' || v === 'snack' || v === 'snacks') {
    return v === 'snacks' ? 'snack' : v as MealSlot
  }
  const h = new Date(`${date}T12:00:00`).getHours()
  if (h < 10) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 21) return 'dinner'
  return 'snack'
}

/**
 * Pull the last `days` of health data from Apple Health (iOS) or Health
 * Connect (Android) through capacitor-health. Only metrics the plugin exposes
 * cross-platform are requested: steps, active energy, workouts, weight and
 * (optionally) nutrition. Sleep and resting HR come from file imports, or can
 * be logged manually.
 */
export async function syncNativeHealth(opts: { importNutrition: boolean; days?: number }): Promise<HealthImportResult> {
  const platform = await detectHealthPlatform()
  if (!platform) {
    throw new Error('Native health sync runs inside the Baseline Android or iOS app. On the web or desktop, import an export file instead.')
  }
  const { Health } = await import('capacitor-health')
  const avail = await Health.isHealthAvailable()
  if (!avail.available) {
    throw new Error(platform === 'android'
      ? 'Health Connect is not available on this device. Install or update Health Connect from the Play Store, or import an export file.'
      : 'Apple Health is not available on this device. You can still import an export file.')
  }

  const permissions: Parameters<typeof Health.requestHealthPermissions>[0]['permissions'] = [
    'READ_STEPS', 'READ_ACTIVE_CALORIES', 'READ_WORKOUTS', 'READ_WEIGHT',
  ]
  if (opts.importNutrition) permissions.push('READ_NUTRITION')
  await Health.requestHealthPermissions({ permissions })

  const windowDays = Math.min(90, Math.max(7, opts.days ?? 30))
  const startDate = new Date(`${isoAddDays(todayISO(), -(windowDays - 1))}T00:00:00`)
  const endDate = new Date()
  endDate.setDate(endDate.getDate() + 1)
  endDate.setHours(0, 0, 0, 0)
  const startISO = startDate.toISOString()
  const endISO = endDate.toISOString()
  const map = new Map<string, MutableDay>()
  const source = platform === 'ios' ? 'Apple Health' : 'Health Connect'

  const safe = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    try { return await fn() } catch { return null }
  }

  const steps = await safe(() => Health.queryAggregated({ startDate: startISO, endDate: endISO, dataType: 'steps', bucket: 'day' }))
  for (const s of steps?.aggregatedData ?? []) {
    const key = dateKeyFromRaw(s.startDate)
    if (key) addSteps(map, key, s.value, source)
  }

  const cals = await safe(() => Health.queryAggregated({ startDate: startISO, endDate: endISO, dataType: 'active-calories', bucket: 'day' }))
  for (const s of cals?.aggregatedData ?? []) {
    const key = dateKeyFromRaw(s.startDate)
    if (key) addActiveKcal(map, key, s.value, source)
  }

  const workouts = await safe(() => Health.queryWorkouts({ startDate: startISO, endDate: endISO, includeHeartRate: false, includeRoute: false, includeSteps: false }))
  for (const w of workouts?.workouts ?? []) {
    const key = dateKeyFromRaw(w.startDate)
    if (!key) continue
    const mins = typeof w.duration === 'number' && w.duration > 0
      ? w.duration / 60
      : Math.max(0, (new Date(w.endDate).getTime() - new Date(w.startDate).getTime()) / 60000)
    addWorkout(map, key, mins, source)
  }

  const weightMap = new Map<string, number>()
  const weightsRes = await safe(() => Health.queryRecords({ startDate: startISO, endDate: endISO, dataType: 'weight' }))
  for (const rec of weightsRes?.records ?? []) {
    const key = dateKeyFromRaw(rec.startDate)
    if (key && Number.isFinite(rec.value) && rec.value > 25 && rec.value < 400) {
      weightMap.set(key, round1(rec.value))
    }
  }

  const foods: FoodEntry[] = []
  if (opts.importNutrition) {
    const nutrition = await safe(() => Health.queryNutrition({ startDate: startISO, endDate: endISO, limit: 500, includeUngroupedSamples: false }))
    for (const e of (nutrition?.entries ?? []) as RawNutritionEntry[]) {
      const date = dateKeyFromRaw(e.startDate)
      if (!date) continue
      const kcal = typeof e.energyKcal === 'number' ? e.energyKcal : 0
      const protein = e.macros?.proteinG ?? 0
      const carbs = e.macros?.carbohydratesG ?? 0
      const fat = e.macros?.fatG ?? 0
      const fiber = e.macros?.fiberG
      if (!e.name || (kcal <= 0 && protein <= 0 && carbs <= 0 && fat <= 0)) continue
      foods.push({
        id: `hc-${e.id ?? `${date}-${foods.length}`}`,
        externalId: `hc-${e.id ?? `${date}-${foods.length}`}`,
        date,
        name: e.name,
        kcal: Math.round(kcal),
        protein: round1(protein),
        carbs: round1(carbs),
        fat: round1(fat),
        fiber: fiber != null ? round1(fiber) : undefined,
        meal: mealSlotFrom(e.mealType, date),
        source: 'health',
      })
    }
  }

  const days = finalizeDays(map, source)
  const weights: WeightEntry[] = [...weightMap.entries()].map(([date, kg]) => ({ date, kg }))
  return {
    days,
    weights,
    foods,
    source,
    summary: `Synced ${days.length} day${days.length === 1 ? '' : 's'} from ${platform === 'ios' ? 'Apple Health' : 'Health Connect'}${foods.length ? ` and ${foods.length} food entr${foods.length === 1 ? 'y' : 'ies'}` : ''}.`,
  }
}

export async function openNativeHealthSettings(): Promise<void> {
  const platform = await detectHealthPlatform()
  if (!platform) return
  const { Health } = await import('capacitor-health')
  if (platform === 'ios') await Health.openAppleHealthSettings()
  else await Health.openHealthConnectSettings()
}

/* ---------------------------------------------------------------- sample */

/** Deterministic demo data so the Health screen and charts can be tested on
 *  web, desktop and simulators without a device. */
export function generateSampleHealthData(days = 28): HealthDay[] {
  const out: HealthDay[] = []
  const today = todayISO()
  for (let i = days - 1; i >= 0; i--) {
    const date = isoAddDays(today, -i)
    const d = new Date(date + 'T12:00:00')
    const dow = d.getDay()
    const wave = Math.sin(i * 0.7) * 900
    const weekend = dow === 0 || dow === 6 ? 1400 : 0
    const baseSteps = 7900 + wave + weekend + ((i * 7919) % 1300) - 650
    const isLiftingDay = dow === 1 || dow === 3 || dow === 5
    const isLongWalk = dow === 6
    const steps = i === 0 ? Math.round(baseSteps * 0.72) : Math.max(2400, Math.round(baseSteps))
    const sleepMin = Math.round(432 + Math.sin(i * 0.55 + 1) * 26 + ((dow === 6 || dow === 0) ? 32 : 0))
    const restingHr = Math.round(59 - i * 0.04 + Math.sin(i * 0.4) * 2.4)
    const activeKcal = Math.round(420 + (dow === 6 ? 210 : 0) + Math.sin(i * 0.7) * 55 + (isLiftingDay ? 80 : 0))
    const workoutMin = isLiftingDay ? 52 : isLongWalk ? 58 : dow === 2 ? 24 : dow === 4 ? 18 : 0
    out.push({ date, steps, activeKcal, sleepMin, restingHr, workoutMin, source: 'sample' })
  }
  return out
}

export function healthExportFilename(): string {
  return `baseline-health-${todayISO()}.json`
}

export function _msDay(): number {
  return MS_DAY
}
