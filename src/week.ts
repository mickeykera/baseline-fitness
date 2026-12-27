import { DAY_INFO, EXERCISES, isLifting } from './data'
import type { PlanDay, Profile } from './lib'
import { restSeconds, weeklySets } from './lib'
import type { SourceId } from './science'

export interface WeekNote { tone: 'good' | 'tip' | 'care'; text: string; source?: SourceId }

const byId = new Map(EXERCISES.map((e) => [e.id, e]))

/** Planned activity in moderate minutes. A vigorous minute counts as two. */
export function activeMinutes(days: PlanDay[]): number {
  let total = 0
  for (const d of days) for (const pe of d.exercises) {
    const ex = byId.get(pe.exerciseId)
    if (!ex?.minutes || ex.pattern === 'yoga') continue
    const work = pe.sets * ((pe.repMin + pe.repMax) / 2) * (ex.vigorous ? 2 : 1)
    // Easy movement between hard efforts still counts, at the normal rate.
    const between = ex.pattern === 'intervals' ? (pe.sets * restSeconds(ex, 'recomp', d.type, pe.repMax)) / 60 : 0
    total += work + between
  }
  return Math.round(total / 5) * 5
}

const BIG = ['Chest', 'Back', 'Shoulders', 'Quads', 'Glutes and hamstrings']
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** How a chosen week compares with published guidance. Advice only: any week can be saved. */
export function weekCheck(days: PlanDay[], p: Pick<Profile, 'age' | 'goal' | 'experience'>): WeekNote[] {
  const notes: WeekNote[] = []
  const lifting = days.filter((d) => isLifting(d.type))
  const minutes = activeMinutes(days)
  const intervals = days.filter((d) => d.type === 'intervals').length

  if (intervals) {
    notes.push({
      tone: 'care',
      text: 'Intervals are hard work. Check with a doctor first if you have a heart condition, high blood pressure, or get chest pain or dizziness when you exercise.',
    })
    if (intervals > 2) notes.push({ tone: 'tip', text: 'Two interval days a week is plenty for most people. Making one of them easy cardio leaves more energy for the rest. This is our judgement, not a published limit.' })
  }

  if (lifting.length < 2) {
    notes.push({
      tone: 'tip',
      text: p.goal === 'fat'
        ? 'Two lifting days a week would help you keep muscle while you lose fat.'
        : p.goal === 'recomp' || p.goal === 'muscle' || p.goal === 'strength'
          ? 'Your goal needs lifting. Aim for at least two lifting days a week.'
          : '',
      source: 'training',
    })
  } else {
    const hits = new Map<string, number>()
    for (const d of lifting) for (const m of weeklySets({ days: [d] })) hits.set(m.muscle, (hits.get(m.muscle) ?? 0) + 1)
    const once = BIG.filter((m) => (hits.get(m) ?? 0) < 2).map((m) => m.toLowerCase())
    notes.push(once.length
      ? { tone: 'tip', text: `${list(once).replace(/^./, (c) => c.toUpperCase())} ${once.length > 1 ? 'get' : once[0].endsWith('s') ? 'get' : 'gets'} fewer than two lifting days a week. Training each muscle twice works better for strength.`, source: 'training' }
      : { tone: 'good', text: 'Every major muscle is trained at least twice a week.', source: 'training' })
  }

  if (p.age < 18) {
    notes.push({ tone: 'tip', text: `At your age the aim is about 60 active minutes a day on average. PE, sport, cycling and walking all count, on top of this plan.`, source: 'activity' })
  } else if (minutes >= 150) {
    notes.push({ tone: 'good', text: `Your cardio adds up to about ${minutes} minutes of moderate activity, which meets the 150 minutes recommended for adults.`, source: 'activity' })
  } else {
    notes.push({
      tone: 'tip',
      text: minutes
        ? `Your cardio adds up to about ${minutes} of the 150 minutes of moderate activity recommended each week. Brisk walks on other days close the gap.`
        : 'This week has no cardio. Adults are advised to get 150 minutes of moderate activity a week, and brisk walking on any day counts.',
      source: 'activity',
    })
  }

  if (p.age >= 65 && days.filter((d) => d.type === 'yoga').length < 2) {
    notes.push({ tone: 'tip', text: 'From 65, balance work on at least two days a week is recommended. Yoga or tai chi both count.', source: 'older' })
  }
  if (lifting.length && days.some((d) => DAY_INFO[d.type].group === 'Cardio')) {
    notes.push({ tone: 'good', text: 'Cardio and lifting work well together. In trials, adding cardio did not reduce gains in muscle or maximum strength.', source: 'concurrent' })
  }
  return notes.filter((n) => n.text)
}
