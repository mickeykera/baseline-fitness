import { useEffect, useMemo, useRef, useState } from 'react'
import { EXERCISES, PATTERN_LABEL, canDo, isLifting, type Exercise, type Pattern } from '../data'
import {
  suggestionFor, todayISO, kgToDisplay, displayToKg, weightUnit, round,
  repRange, restSeconds, entryFor, logKind, planEntry, repUnit, setsLabel,
  type ExerciseLog, type PlanDay, type PlanExercise, type Session,
} from '../lib'
import { useApp } from '../store'
import { LoadedBar } from '../evidence'
import { DayEditor, WeekEditor, type WeekChange } from '../PlanEditor'
import { Icon, Modal, Toggle } from '../ui'

interface DayDraft {
  startedAt: number
  logs: ExerciseLog[]
  /** The planned exercises this draft was made from. */
  plan?: string
}

const planKey = (day: PlanDay) => day.exercises.map((e) => `${e.exerciseId}:${e.sets}`).join()
const ticked = (logs: ExerciseLog[] | undefined) => !!logs?.some((l) => l.sets.some((s) => s.done))

/** A draft after its workout changed: new exercises, plus every set already ticked. */
function mergeDraft(draft: DayDraft, day: PlanDay, fresh: ExerciseLog[]): ExerciseLog[] {
  if (draft.plan ? draft.plan === planKey(day) : draft.logs.length === day.exercises.length) return draft.logs
  const kept = draft.logs.filter((l) => l.sets.some((s) => s.done))
  return [
    ...fresh.map((l) => kept.find((k) => k.exerciseId === l.exerciseId) ?? l),
    ...kept.filter((k) => !fresh.some((l) => l.exerciseId === k.exerciseId)),
  ]
}

interface DraftStore {
  date: string
  activeDay: number
  days: Record<string, DayDraft>
}

const DRAFT_KEY = 'baseline.draft.v1'

function readDraftStore(): DraftStore | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const d = JSON.parse(raw) as Partial<DraftStore> & { dayIndex?: number; startedAt?: number; logs?: ExerciseLog[] }
    if (d.date !== todayISO()) return null
    if (d.days && typeof d.activeDay === 'number') {
      return { date: d.date, activeDay: d.activeDay, days: d.days }
    }
    // Migrate the original single-day draft shape.
    if (typeof d.dayIndex === 'number' && Array.isArray(d.logs)) {
      return {
        date: d.date,
        activeDay: d.dayIndex,
        days: { [d.dayIndex]: { startedAt: d.startedAt ?? Date.now(), logs: d.logs } },
      }
    }
    return null
  } catch { return null }
}

function persistDrafts(activeDay: number, days: Record<string, DayDraft>) {
  if (Object.keys(days).length === 0) localStorage.removeItem(DRAFT_KEY)
  else localStorage.setItem(DRAFT_KEY, JSON.stringify({ date: todayISO(), activeDay, days } satisfies DraftStore))
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = 880
    g.gain.value = 0.06
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.16)
    setTimeout(() => ctx.close(), 500)
  } catch { /* audio is optional */ }
}

/** Starts again from the saved draft whenever the plan itself changes. */
export function Train() {
  const { state } = useApp()
  return <Workout key={state.plan!.days.map((d) => d.name + planKey(d)).join('|')} />
}

function Workout() {
  const { state, update, go, toast } = useApp()
  const profile = state.profile!
  const plan = state.plan!
  const [saved] = useState<DraftStore | null>(() => readDraftStore())
  const sessionDay = Number(sessionStorage.getItem('baseline.day') ?? NaN)
  const initialDay = Number.isInteger(sessionDay) && sessionDay >= 0 && sessionDay < plan.days.length
    ? sessionDay
    : saved && saved.activeDay >= 0 && saved.activeDay < plan.days.length
      ? saved.activeDay
      : Math.min(plan.days.length - 1, Math.max(0, sessionDay || 0))
  const [dayIndex, setDayIndex] = useState(initialDay)
  const day = plan.days[dayIndex]
  const draftsRef = useRef<Record<string, DayDraft>>(saved?.days ? { ...saved.days } : {})

  const makeLog = (ex: Exercise, pe: PlanExercise): ExerciseLog => {
    const sug = suggestionFor(ex.id, state.sessions, ...repRange(ex, pe), logKind(ex))
    return {
      exerciseId: ex.id,
      name: ex.name,
      sets: Array.from({ length: pe.sets }, () => ({
        weight: sug.weight ? round(kgToDisplay(sug.weight, profile.units), profile.units === 'metric' ? 2.5 : 5) : 0,
        reps: sug.reps,
        done: false,
      })),
    }
  }
  const buildLogs = (idx: number): ExerciseLog[] =>
    plan.days[idx].exercises.map((pe) => makeLog(EXERCISES.find((x) => x.id === pe.exerciseId)!, pe))
  const logsFor = (idx: number, draft: DayDraft | undefined) =>
    draft ? mergeDraft(draft, plan.days[idx], buildLogs(idx)) : buildLogs(idx)

  const initialSaved = saved?.days[String(initialDay)]
  const [logs, setLogs] = useState<ExerciseLog[]>(() => logsFor(initialDay, initialSaved))
  const [startedAt, setStartedAt] = useState(initialSaved?.startedAt ?? Date.now())
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(plan.days[initialDay].exercises.slice(0, 2).map((e) => [e.exerciseId, true])))
  const [restEnd, setRestEnd] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [swapFor, setSwapFor] = useState<{ index: number; pattern: Pattern } | null>(null)
  const [keepSwap, setKeepSwap] = useState(false)
  const [editing, setEditing] = useState<'week' | 'day' | null>(() => (sessionStorage.getItem('baseline.editweek') === '1' ? 'week' : null))
  useEffect(() => sessionStorage.removeItem('baseline.editweek'), [])
  const [finished, setFinished] = useState<Session | null>(null)
  const saveTimer = useRef<number | null>(null)

  const unit = weightUnit(profile.units)
  const exMap = useMemo(() => new Map(EXERCISES.map((e) => [e.id, e])), [])

  useEffect(() => {
    const days: Record<string, DayDraft> = { ...draftsRef.current, [dayIndex]: { startedAt, logs, plan: planKey(day) } }
    draftsRef.current = days
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => persistDrafts(dayIndex, days), 250)
    return () => { if (saveTimer.current) window.clearTimeout(saveTimer.current) }
  }, [logs, dayIndex, startedAt, day])

  useEffect(() => {
    if (restEnd == null) return
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [restEnd])

  useEffect(() => {
    if (restEnd != null && now >= restEnd) {
      setRestEnd(null)
      beep()
      toast('Rest done — next set', 'blue')
    }
  }, [now, restEnd, toast])

  function selectDay(idx: number) {
    if (idx === dayIndex) return
    const days: Record<string, DayDraft> = { ...draftsRef.current, [dayIndex]: { startedAt, logs, plan: planKey(day) } }
    draftsRef.current = days
    persistDrafts(idx, days)
    const existing = days[String(idx)]
    setDayIndex(idx)
    setLogs(logsFor(idx, existing))
    setStartedAt(existing?.startedAt ?? Date.now())
    setOpen(Object.fromEntries(plan.days[idx].exercises.slice(0, 2).map((e) => [e.exerciseId, true])))
    setRestEnd(null)
    sessionStorage.setItem('baseline.day', String(idx))
  }

  function resetDay(idx = dayIndex) {
    const days = { ...draftsRef.current }
    delete days[String(idx)]
    draftsRef.current = days
    persistDrafts(idx, days)
    setDayIndex(idx)
    setLogs(buildLogs(idx))
    setStartedAt(Date.now())
    setOpen(Object.fromEntries(plan.days[idx].exercises.slice(0, 2).map((e) => [e.exerciseId, true])))
    setRestEnd(null)
    sessionStorage.setItem('baseline.day', String(idx))
  }

  const totalSets = logs.reduce((n, l) => n + l.sets.length, 0)
  const doneSets = logs.reduce((n, l) => n + l.sets.filter((s) => s.done).length, 0)
  const hasProgress = logs.some((l) => l.sets.some((s) => s.done))
  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 60000))

  function setValue(exIdx: number, setIdx: number, key: 'weight' | 'reps', value: number) {
    setLogs((prev) => prev.map((l, i) => i !== exIdx ? l : {
      ...l,
      sets: l.sets.map((s, j) => j !== setIdx ? s : { ...s, [key]: value }),
    }))
  }

  function toggleSet(exIdx: number, setIdx: number) {
    let nowDone = false
    setLogs((prev) => prev.map((l, i) => i !== exIdx ? l : {
      ...l,
      sets: l.sets.map((s, j) => {
        if (j !== setIdx) return s
        nowDone = !s.done
        return { ...s, done: !s.done }
      }),
    }))
    // The updater above may not have run yet, so read the set as it was.
    nowDone = !logs[exIdx].sets[setIdx].done
    const pe = entryFor(day, logs[exIdx], exIdx, profile)
    const rest = restSeconds(exMap.get(logs[exIdx].exerciseId), profile.goal, day.type, pe.repMax)
    if (nowDone && rest) {
      setRestEnd(Date.now() + rest * 1000)
      setNow(Date.now())
    }
  }

  function addSet(exIdx: number) {
    setLogs((prev) => prev.map((l, i) => i !== exIdx ? l : {
      ...l,
      sets: [...l.sets, { ...l.sets[l.sets.length - 1], done: false }],
    }))
  }

  function removeSet(exIdx: number) {
    setLogs((prev) => prev.map((l, i) => i !== exIdx ? l : {
      ...l,
      sets: l.sets.length > 1 ? l.sets.slice(0, -1) : l.sets,
    }))
  }

  function swap(index: number, ex: Exercise) {
    const old = entryFor(day, logs[index], index, profile)
    const entry = { ...planEntry(ex, profile, day.type), sets: old.sets }
    const nextLogs = logs.map((l, i) => (i === index ? makeLog(ex, entry) : l))
    setSwapFor(null)
    setOpen((o) => ({ ...o, [ex.id]: true }))
    const at = day.exercises.indexOf(old)
    if (keepSwap && at >= 0) {
      const nextDay = { ...day, exercises: day.exercises.map((e, i) => (i === at ? entry : e)) }
      savePlan(plan.days.map((d, i) => (i === dayIndex ? nextDay : d)), {
        ...draftsRef.current, [dayIndex]: { startedAt, logs: nextLogs, plan: planKey(nextDay) },
      })
      toast(`${ex.name} is now in ${day.name}`, 'blue')
      return
    }
    setLogs(nextLogs)
    toast(`Swapped to ${ex.name} for today`)
  }

  /** Save the drafts first: a changed plan restarts this screen from them. */
  function savePlan(days: PlanDay[], drafts: Record<string, DayDraft>, index = dayIndex, nextProfile = profile, edited = true) {
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    draftsRef.current = drafts
    persistDrafts(index, drafts)
    sessionStorage.setItem('baseline.day', String(index))
    update((s) => ({ ...s, profile: nextProfile, plan: { ...s.plan!, days, edited } }))
  }

  function saveDay(exercises: PlanExercise[]) {
    setEditing(null)
    const next = { ...day, exercises }
    if (planKey(next) === planKey(day) && JSON.stringify(exercises) === JSON.stringify(day.exercises)) return
    savePlan(plan.days.map((d, i) => (i === dayIndex ? next : d)), { ...draftsRef.current, [dayIndex]: { startedAt, logs, plan: planKey(day) } })
    toast(`${day.name} saved`, 'blue')
  }

  function saveWeek(change: WeekChange) {
    const drafts: Record<string, DayDraft> = { ...draftsRef.current, [dayIndex]: { startedAt, logs, plan: planKey(day) } }
    const lost = Object.keys(drafts).filter((k) => ticked(drafts[k].logs) && !change.from.includes(Number(k)))
    if (lost.length && !window.confirm(`You have ticked sets in ${lost.map((k) => plan.days[Number(k)]?.name ?? 'a workout').join(' and ')} that you haven’t finished. Changing your week will clear them. Continue?`)) return
    const moved: Record<string, DayDraft> = {}
    change.from.forEach((from, i) => { if (from != null && drafts[from]) moved[i] = drafts[from] })
    setEditing(null)
    savePlan(change.days, moved, Math.max(0, change.from.indexOf(dayIndex)), change.profile, !!plan.edited && change.from.some((x) => x != null))
    toast('Your week is saved', 'blue')
  }

  function finish() {
    const cleaned = logs
      .map((l) => ({ ...l, sets: l.sets.filter((s) => s.done) }))
      .filter((l) => l.sets.length > 0)
    if (!cleaned.length) { toast('Tick at least one set first'); return }
    const session: Session = {
      id: `${Date.now()}`,
      date: todayISO(),
      dayName: day.name,
      // A run is often logged afterwards, so trust its minutes over the clock.
      durationSec: Math.max(60, Math.round((Date.now() - startedAt) / 1000), cleaned.reduce((n, l) =>
        n + (exMap.get(l.exerciseId)?.minutes ? l.sets.reduce((m, s) => m + s.reps * 60, 0) : 0), 0)),
      exercises: cleaned.map((l) => ({
        ...l,
        sets: l.sets.map((s) => ({
          ...s,
          weight: Math.round(displayToKg(s.weight, profile.units) * 10) / 10,
        })),
      })),
    }
    update((s) => ({ ...s, sessions: [...s.sessions, session] }))
    const days = { ...draftsRef.current }
    delete days[String(dayIndex)]
    draftsRef.current = days
    const nextDay = plan.days.length ? (dayIndex + 1) % plan.days.length : 0
    persistDrafts(nextDay, days)
    sessionStorage.setItem('baseline.day', String(nextDay))
    setFinished(session)
    setRestEnd(null)
  }

  const elapsed = restEnd == null ? 0 : Math.max(0, Math.ceil((restEnd - now) / 1000))
  const volume = logs.reduce((t, l) => t + l.sets.filter((s) => s.done).reduce((a, s) => a + displayToKg(s.weight, profile.units) * s.reps, 0), 0)

  const alternatives = useMemo(() => {
    if (!swapFor) return []
    return EXERCISES.filter((e) => e.pattern === swapFor.pattern && canDo(e, profile.equipment) && !logs.some((l) => l.exerciseId === e.id))
  }, [swapFor, logs, profile.equipment])

  if (finished) {
    return (
      <>
        <div className="page-head">
          <div><div className="eyebrow">Session complete</div><h1>Work done.</h1></div>
        </div>
        <div className="card pad" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: 'var(--plate-yellow)', display: 'grid', placeItems: 'center', margin: '0 auto 18px' }}>
            <Icon name="check" size={30} />
          </div>
          <h2 style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 34 }}>{finished.dayName}</h2>
          <div className="row" style={{ justifyContent: 'center', gap: 28, marginTop: 22, flexWrap: 'wrap' }}>
            <div className="kpi"><div className="k">Sets</div><div className="v">{finished.exercises.reduce((n, e) => n + e.sets.length, 0)}</div></div>
            {volume > 0 && <div className="kpi"><div className="k">Volume</div><div className="v">{kgToDisplay(volume, profile.units).toFixed(0)} {unit}</div></div>}
            <div className="kpi"><div className="k">Time</div><div className="v">{Math.round(finished.durationSec / 60)} min</div></div>
          </div>
          <div className="row" style={{ justifyContent: 'center', gap: 10, marginTop: 28, flexWrap: 'wrap' }}>
            <button className="btn blue" onClick={() => go({ name: 'app', tab: 'today' })}>Back to today</button>
            <button
              className="btn ghost"
              onClick={() => {
                const nextDay = plan.days.length ? (dayIndex + 1) % plan.days.length : 0
                setFinished(null)
                resetDay(nextDay)
              }}
            >
              Log another session
            </button>
            <button className="btn ghost" onClick={() => { setFinished(null); go({ name: 'app', tab: 'progress' }) }}>See progress</button>
          </div>
        </div>
      </>
    )
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div>
          <h1>Train</h1>
          <div className="sub">{plan.days.length} days · {profile.experience} · {profile.equipment === 'gym' ? 'full gym' : profile.equipment === 'home' ? 'home setup' : 'bodyweight'}</div>
        </div>
        <button className="btn ghost" onClick={() => setEditing('week')}>
          <Icon name="edit" size={16} /> Change my week
        </button>
      </div>

      <div className="row wrap" style={{ gap: 7 }}>
        {plan.days.map((d, i) => (
          <button key={d.name} className={`chip ${i === dayIndex ? 'on' : ''}`} aria-pressed={i === dayIndex} onClick={() => selectDay(i)}>
            {d.name}
          </button>
        ))}
      </div>

      <div className="workout-hero">
        <div className="row between" style={{ alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h2>{day.name}</h2>
            <div className="meta">{day.focus} · {logs.length} {logs.length === 1 ? 'activity' : isLifting(day.type) ? 'exercises' : 'parts'}{totalSets > 1 ? ` · ${totalSets} sets` : ''} · {hasProgress ? `${duration} min elapsed` : 'not started'}</div>
          </div>
          <div className="row wrap" style={{ position: 'relative', zIndex: 1, gap: 8 }}>
            <button className="btn on-dark" onClick={() => setEditing('day')}>Edit workout</button>
            <button className="btn blue" onClick={finish}><Icon name="check" size={16} /> Finish session</button>
          </div>
        </div>
        <div style={{ marginTop: 18, position: 'relative', zIndex: 1 }}>
          <div className="row between tiny" style={{ color: 'rgba(255,255,255,0.6)', marginBottom: 6 }}>
            <span>{doneSets} of {totalSets} sets complete</span>
            <span>{Math.round((doneSets / Math.max(1, totalSets)) * 100)}%</span>
          </div>
          <div className="meter" style={{ background: 'rgba(255,255,255,0.16)' }}>
            <i style={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%`, background: 'var(--plate-yellow)' }} />
          </div>
        </div>
      </div>

      <div className="callout">
        <Icon name="info" size={16} />
        <div>
          {isLifting(day.type) ? (
            <><b>Double progression.</b> Keep the same load until every set reaches the top of the range, then add a little. Your last session is filled in for you.{day.type === 'circuit' && ' Do one set of each exercise in turn, resting about 30 seconds between them.'}</>
          ) : day.type === 'intervals' ? (
            <><b>Hard, then easy.</b> Each effort should feel like 8 out of 10. Tick it off and the timer counts your easy break. Stop if you feel chest pain, dizzy or faint.</>
          ) : day.type === 'stretch' ? (
            <><b>Gentle holds.</b> Stretch when you are warm, for two rounds of 20 to 30 seconds each. That reaches the 60 seconds per muscle that is recommended.</>
          ) : (
            <><b>Log your time.</b> Enter the minutes you did, tick it off, and finish. Swap the activity whenever you like.</>
          )}
        </div>
      </div>

      <div className="ex-list">
        {logs.map((log, i) => {
          const pe = entryFor(day, log, i, profile)
          const ex = exMap.get(log.exerciseId) ?? EXERCISES[0]
          const isOpen = !!open[log.exerciseId]
          const done = log.sets.length > 0 && log.sets.every((s) => s.done)
          const range = repRange(ex, pe)
          const sug = suggestionFor(ex.id, state.sessions, ...range, logKind(ex))
          const measure = repUnit(ex)
          const noLoad = measure === 'min' || !!ex.stretch
          const barWeight = ex.equipment[0] === 'barbell' ? (log.sets.find((s) => !s.done) ?? log.sets[log.sets.length - 1])?.weight ?? 0 : 0
          return (
            <div key={`${log.exerciseId}-${i}`} className={`ex ${done ? 'done' : ''}`}>
              <div className="ex-head" onClick={() => setOpen((o) => ({ ...o, [log.exerciseId]: !isOpen }))}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <button className="ex-name" aria-expanded={isOpen}>{ex.name}</button>
                  <div className="ex-tag">{PATTERN_LABEL[ex.pattern]} · {setsLabel(ex, pe)} · {ex.primary}</div>
                </div>
                {ex.pattern !== 'warmup' && ex.pattern !== 'cooldown' && (
                  <button className="btn sm ghost" aria-label={`Swap ${ex.name}`} onClick={(e) => { e.stopPropagation(); setKeepSwap(false); setSwapFor({ index: i, pattern: ex.pattern }) }}>
                    Swap
                  </button>
                )}
                <span className="ex-tick"><Icon name="check" size={14} /></span>
              </div>

              {isOpen && (
                <div className="ex-body">
                  <p className="tiny dim" style={{ marginBottom: 10, lineHeight: 1.5 }}>{ex.cue}</p>
                  <table className={`set-table ${noLoad ? 'no-load' : ''}`}>
                    <thead>
                      <tr><th>Set</th>{!noLoad && <th>Weight ({unit})</th>}<th>{measure === 'min' ? 'Minutes' : measure === 'seconds' ? 'Seconds' : 'Reps'}</th><th aria-label="Done" /></tr>
                    </thead>
                    <tbody>
                      {log.sets.map((s, j) => (
                        <tr key={j} className={`set-row ${s.done ? 'done' : ''}`}>
                          <td><span className="mono tiny dim">{j + 1}</span></td>
                          {!noLoad && <td>
                            <input type="number" inputMode="decimal" step={profile.units === 'metric' ? 2.5 : 5}
                              value={s.weight === 0 ? '' : s.weight} placeholder="—"
                              onChange={(e) => setValue(i, j, 'weight', Number(e.target.value))} aria-label={`Set ${j + 1} weight`} />
                          </td>}
                          <td>
                            <input type="number" inputMode="numeric" value={s.reps || ''} placeholder={String(sug.reps)}
                              onChange={(e) => setValue(i, j, 'reps', Number(e.target.value))} aria-label={`Set ${j + 1} ${measure === 'min' ? 'minutes' : measure}`} />
                          </td>
                          <td>
                            <button className={`set-check ${s.done ? 'on' : ''}`} onClick={() => toggleSet(i, j)} aria-label={`Mark set ${j + 1} done`}>
                              <Icon name="check" size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {barWeight > 0 && <LoadedBar weight={barWeight} units={profile.units} />}
                  <div className="row between" style={{ marginTop: 10 }}>
                    <div className="row" style={{ gap: 6 }}>
                      <button className="btn sm ghost" onClick={() => addSet(i)}><Icon name="plus" size={13} /> Set</button>
                      {log.sets.length > 1 && <button className="btn sm ghost" onClick={() => removeSet(i)}>−</button>}
                    </div>
                    <span className="tiny dim" style={{ textAlign: 'right', maxWidth: '62%' }}>{sug.note}</span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="row between wrap" style={{ padding: '4px 0 8px', gap: 10 }}>
        <span className="tiny dim">Session data stays on this device.</span>
        <div className="row" style={{ gap: 8 }}>
          {hasProgress && (
            <button
              className="btn ghost sm"
              onClick={() => {
                if (window.confirm(`Reset ${day.name}? Ticked sets for this day will be cleared.`)) {
                  resetDay()
                  toast('Day reset')
                }
              }}
            >
              Reset day
            </button>
          )}
          <button className="btn blue" onClick={finish}>Finish session <Icon name="right" size={15} /></button>
        </div>
      </div>

      {restEnd != null && (
        <div className="rest-timer" role="timer" aria-live="off">
          <div>
            <div className="lbl">Rest</div>
            <div className="time">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div>
          </div>
          <button className="btn sm ghost" style={{ color: 'var(--paper)', borderColor: 'rgba(255,255,255,0.3)' }} onClick={() => setRestEnd(restEnd + 30000)}>+30s</button>
          <button className="btn sm blue" onClick={() => setRestEnd(null)}>Skip</button>
        </div>
      )}

      {swapFor && (
        <Modal title={`Swap ${PATTERN_LABEL[swapFor.pattern].toLowerCase()}`} onClose={() => setSwapFor(null)}>
          <p className="small dim">These do the same job and suit your equipment. Any sets you ticked for this exercise will reset.</p>
          <div className="row between keep-swap">
            <span className="small strong" id="keep-swap">Use it every time, not just today</span>
            <Toggle on={keepSwap} onChange={setKeepSwap} label="Use it every time, not just today" />
          </div>
          <div className="stack-sm">
            {alternatives.map((alt) => (
              <button key={alt.id} className="option" onClick={() => swap(swapFor.index, alt)}>
                <div className="ot">{alt.name}</div>
                <div className="od">{alt.primary} · {alt.cue}</div>
              </button>
            ))}
            {!alternatives.length && <p className="small dim">No alternatives available for this equipment setup.</p>}
          </div>
        </Modal>
      )}

      {editing === 'week' && <WeekEditor profile={profile} days={plan.days} onSave={saveWeek} onClose={() => setEditing(null)} />}
      {editing === 'day' && <DayEditor day={day} profile={profile} onSave={saveDay} onClose={() => setEditing(null)} />}
    </div>
  )
}
