import { useEffect, useMemo, useRef, useState } from 'react'
import { EXERCISES, PATTERN_LABEL, type Exercise, type Pattern } from '../data'
import {
  suggestionFor, todayISO, kgToDisplay, displayToKg, weightUnit, round,
  repRange, restSeconds, type ExerciseLog, type Session,
} from '../lib'
import { useApp } from '../store'
import { LoadedBar } from '../evidence'
import { Icon, Modal } from '../ui'

interface DayDraft {
  startedAt: number
  logs: ExerciseLog[]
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

export function Train() {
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

  const buildLogs = (idx: number): ExerciseLog[] => {
    const d = plan.days[idx]
    return d.exercises.map((pe) => {
      const ex = EXERCISES.find((x) => x.id === pe.exerciseId)!
      const sug = suggestionFor(ex.id, state.sessions, ...repRange(ex, pe), ex.hold)
      return {
        exerciseId: ex.id,
        name: ex.name,
        sets: Array.from({ length: pe.sets }, () => ({
          weight: sug.weight ? round(kgToDisplay(sug.weight, profile.units), profile.units === 'metric' ? 2.5 : 5) : 0,
          reps: sug.reps,
          done: false,
        })),
      }
    })
  }

  const initialSaved = saved?.days[String(initialDay)]
  const [logs, setLogs] = useState<ExerciseLog[]>(() => initialSaved?.logs ?? buildLogs(initialDay))
  const [startedAt, setStartedAt] = useState(initialSaved?.startedAt ?? Date.now())
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(plan.days[initialDay].exercises.slice(0, 2).map((e) => [e.exerciseId, true])))
  const [restEnd, setRestEnd] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [swapFor, setSwapFor] = useState<{ index: number; pattern: Pattern } | null>(null)
  const [finished, setFinished] = useState<Session | null>(null)
  const saveTimer = useRef<number | null>(null)

  const unit = weightUnit(profile.units)
  const exMap = useMemo(() => new Map(EXERCISES.map((e) => [e.id, e])), [])

  useEffect(() => {
    const days: Record<string, DayDraft> = { ...draftsRef.current, [dayIndex]: { startedAt, logs } }
    draftsRef.current = days
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => persistDrafts(dayIndex, days), 250)
    return () => { if (saveTimer.current) window.clearTimeout(saveTimer.current) }
  }, [logs, dayIndex, startedAt])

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
    const days: Record<string, DayDraft> = { ...draftsRef.current, [dayIndex]: { startedAt, logs } }
    draftsRef.current = days
    persistDrafts(idx, days)
    const existing = days[String(idx)]
    setDayIndex(idx)
    setLogs(existing?.logs ?? buildLogs(idx))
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
    if (nowDone) {
      setRestEnd(Date.now() + restSeconds(exMap.get(logs[exIdx].exerciseId), profile.goal) * 1000)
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
    setLogs((prev) => prev.map((l, i) => i !== index ? l : {
      ...l,
      exerciseId: ex.id,
      name: ex.name,
      sets: l.sets.map((s) => ({ ...s, done: false })),
    }))
    setOpen((o) => ({ ...o, [ex.id]: true }))
    setSwapFor(null)
    toast(`Swapped to ${ex.name}`)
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
      durationSec: Math.max(60, Math.round((Date.now() - startedAt) / 1000)),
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
    const allowed = profile.equipment === 'gym' ? undefined : profile.equipment === 'home' ? ['dumbbell', 'bands', 'bodyweight'] : ['bodyweight']
    return EXERCISES.filter((e) => e.pattern === swapFor.pattern && e.id !== logs[swapFor.index]?.exerciseId && (!allowed || e.equipment.some((q) => allowed.includes(q))))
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
            <div className="kpi"><div className="k">Volume</div><div className="v">{kgToDisplay(volume, profile.units).toFixed(0)} {unit}</div></div>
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
        <button className="btn ghost sm" onClick={() => go({ name: 'app', tab: 'settings' })}>
          <Icon name="settings" size={14} /> Adjust plan
        </button>
      </div>

      <div className="row wrap" style={{ gap: 7 }}>
        {plan.days.map((d, i) => (
          <button key={d.name} className={`chip ${i === dayIndex ? 'on' : ''}`} onClick={() => selectDay(i)}>
            {d.name}
          </button>
        ))}
      </div>

      <div className="workout-hero">
        <div className="row between" style={{ alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h2>{day.name}</h2>
            <div className="meta">{day.focus} · {logs.length} exercises · {totalSets} sets · {hasProgress ? `${duration} min elapsed` : 'not started'}</div>
          </div>
          <button className="btn blue" onClick={finish} style={{ position: 'relative', zIndex: 1 }}>
            <Icon name="check" size={16} /> Finish session
          </button>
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
          <b>Double progression.</b> Keep the same load until every set reaches the top of the range, then add a little. Your last session is filled in for you.
        </div>
      </div>

      <div className="ex-list">
        {logs.map((log, i) => {
          const pe = day.exercises[i]
          const ex = exMap.get(log.exerciseId) ?? EXERCISES[0]
          const isOpen = !!open[log.exerciseId]
          const done = log.sets.length > 0 && log.sets.every((s) => s.done)
          const range = repRange(ex, pe)
          const sug = suggestionFor(ex.id, state.sessions, ...range, ex.hold)
          const barWeight = ex.equipment[0] === 'barbell' ? (log.sets.find((s) => !s.done) ?? log.sets[log.sets.length - 1])?.weight ?? 0 : 0
          return (
            <div key={`${log.exerciseId}-${i}`} className={`ex ${done ? 'done' : ''}`}>
              <div className="ex-head" onClick={() => setOpen((o) => ({ ...o, [log.exerciseId]: !isOpen }))}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <button className="ex-name" aria-expanded={isOpen}>{ex.name}</button>
                  <div className="ex-tag">{PATTERN_LABEL[ex.pattern]} · {pe.sets} × {range[0]}–{range[1]}{ex.hold ? ' seconds' : ''} · {ex.primary}</div>
                </div>
                <button className="btn sm ghost" aria-label={`Swap ${ex.name}`} onClick={(e) => { e.stopPropagation(); setSwapFor({ index: i, pattern: ex.pattern }) }}>
                  Swap
                </button>
                <span className="ex-tick"><Icon name="check" size={14} /></span>
              </div>

              {isOpen && (
                <div className="ex-body">
                  <p className="tiny dim" style={{ marginBottom: 10, lineHeight: 1.5 }}>{ex.cue}</p>
                  <table className="set-table">
                    <thead>
                      <tr><th>Set</th><th>Weight ({unit})</th><th>{ex.hold ? 'Seconds' : 'Reps'}</th><th aria-label="Done" /></tr>
                    </thead>
                    <tbody>
                      {log.sets.map((s, j) => (
                        <tr key={j} className={`set-row ${s.done ? 'done' : ''}`}>
                          <td><span className="mono tiny dim">{j + 1}</span></td>
                          <td>
                            <input type="number" inputMode="decimal" step={profile.units === 'metric' ? 2.5 : 5}
                              value={s.weight === 0 ? '' : s.weight} placeholder="—"
                              onChange={(e) => setValue(i, j, 'weight', Number(e.target.value))} aria-label={`Set ${j + 1} weight`} />
                          </td>
                          <td>
                            <input type="number" inputMode="numeric" value={s.reps || ''} placeholder={String(sug.reps)}
                              onChange={(e) => setValue(i, j, 'reps', Number(e.target.value))} aria-label={`Set ${j + 1} ${ex.hold ? 'seconds' : 'reps'}`} />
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
          <p className="small dim" style={{ marginBottom: 14 }}>Same movement pattern, matched to your equipment. Your logged sets reset so you can pick a sensible load.</p>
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
    </div>
  )
}
