import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  todayISO, isoAddDays, formatDate, weekStart, kgToDisplay, displayToKg,
  weightUnit, sessionVolume, daysAgoISO, healthSummary, healthForDay,
} from '../lib'
import { EXERCISES } from '../data'
import { useApp } from '../store'
import { Empty, Field, Icon, Stat } from '../ui'

function WeightChart({ entries, units }: { entries: { date: string; kg: number }[]; units: 'metric' | 'imperial' }) {
  const data = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  if (data.length < 2) return null
  // Draw at the real width, so labels stay readable on a phone.
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(720)
  useLayoutEffect(() => {
    const measure = () => setW(Math.max(240, Math.round(box.current?.clientWidth || 720)))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  const h = 230
  const pad = { l: 44, r: 14, t: 16, b: 28 }
  const vals = data.map((d) => kgToDisplay(d.kg, units))
  let min = Math.min(...vals)
  let max = Math.max(...vals)
  const span = Math.max(max - min, units === 'metric' ? 1 : 2)
  min -= span * 0.15
  max += span * 0.15
  const start = new Date(data[0].date + 'T12:00:00').getTime()
  const end = new Date(data[data.length - 1].date + 'T12:00:00').getTime()
  const x = (iso: string) => {
    const t = new Date(iso + 'T12:00:00').getTime()
    return pad.l + ((t - start) / Math.max(1, end - start)) * (w - pad.l - pad.r)
  }
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (h - pad.t - pad.b)
  const pts = data.map((d) => `${x(d.date)},${y(kgToDisplay(d.kg, units))}`)
  const area = `M ${x(data[0].date)} ${h - pad.b} L ${pts.join(' L ')} L ${x(data[data.length - 1].date)} ${h - pad.b} Z`
  const ticks = [min + (max - min) * 0.1, (min + max) / 2, max - (max - min) * 0.1]
  const labelIdx = [0, Math.floor(data.length / 2), data.length - 1]

  return (
    <div ref={box}>
    <svg className="chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Bodyweight trend">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16181a" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#16181a" stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t, i) => (
        <g key={i}>
          <line className="gridline" x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} />
          <text className="axis" x={pad.l - 7} y={y(t) + 3} textAnchor="end">{t.toFixed(1)}</text>
        </g>
      ))}
      <path className="area" d={area} />
      <polyline className="line" points={pts.join(' ')} />
      {data.map((d, i) => (
        <circle key={d.date + i} className="dot" cx={x(d.date)} cy={y(kgToDisplay(d.kg, units))} r={i === data.length - 1 ? 4.5 : 2.5} />
      ))}
      {labelIdx.map((i) => (
        <text key={i} className="axis" x={x(data[i].date)} y={h - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}>
          {formatDate(data[i].date)}
        </text>
      ))}
    </svg>
    </div>
  )
}

export function Progress() {
  const { state, update, toast, isPro, openUpgrade, go } = useApp()
  const profile = state.profile!
  const unit = weightUnit(profile.units)
  const sorted = [...state.weights].sort((a, b) => a.date.localeCompare(b.date))
  const latest = sorted[sorted.length - 1]
  const first = sorted[0]
  const last7 = sorted.filter((w) => w.date >= daysAgoISO(7))
  const avg7 = last7.length ? last7.reduce((t, w) => t + w.kg, 0) / last7.length : null
  const [entry, setEntry] = useState(sorted.length ? kgToDisplay(latest.kg, profile.units).toFixed(1) : '')

  const weeks = useMemo(() => {
    const out: { start: string; count: number }[] = []
    const ws = weekStart(todayISO())
    for (let i = 7; i >= 0; i--) {
      const start = isoAddDays(ws, -i * 7)
      const end = isoAddDays(start, 6)
      out.push({ start, count: state.sessions.filter((s) => s.date >= start && s.date <= end).length })
    }
    return out
  }, [state.sessions])

  const maxWeek = Math.max(1, ...weeks.map((w) => w.count))
  const change = latest && first ? latest.kg - first.kg : 0

  const recent4 = weeks.slice(-4)
  const adherence = state.plan!.days.length
    ? Math.round((recent4.reduce((n, w) => n + w.count, 0) / (state.plan!.days.length * 4)) * 100)
    : 0
  const volume4 = state.sessions
    .filter((s) => s.date >= isoAddDays(todayISO(), -27))
    .reduce((n, s) => n + sessionVolume(s), 0)
  const h7 = healthSummary(state.healthDays ?? [], 7, todayISO())
  const hToday = healthForDay(state.healthDays ?? [], todayISO())
  const hasHealth = (state.healthDays ?? []).length > 0
  const trendPerWeek = (() => {
    if (sorted.length < 3) return null
    const firstDate = new Date(sorted[0].date + 'T12:00:00').getTime()
    const lastDate = new Date(sorted[sorted.length - 1].date + 'T12:00:00').getTime()
    const spanWeeks = (lastDate - firstDate) / (7 * 86_400_000)
    if (spanWeeks < 0.5) return null
    return (sorted[sorted.length - 1].kg - sorted[0].kg) / spanWeeks
  })()

  function saveWeight() {
    const v = Number(entry)
    if (!v || v < 25) { toast('Enter a valid weight'); return }
    const kg = Math.round(displayToKg(v, profile.units) * 10) / 10
    update((s) => ({
      ...s,
      weights: [...s.weights.filter((w) => w.date !== todayISO()), { date: todayISO(), kg }],
    }))
    toast('Weigh-in saved', 'blue')
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Progress</h1>
          <div className="sub">Judge the weekly average, not a single morning.</div>
        </div>
        <div className="badge line"><Icon name="scale" size={12} /> {unit}</div>
      </div>

      <div className="stat-grid">
        <Stat k="Current" v={latest ? kgToDisplay(latest.kg, profile.units).toFixed(1) : '—'} unit={latest ? ` ${unit}` : ''} d={latest ? formatDate(latest.date, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No weigh-ins yet'} />
        <Stat k="7-day average" v={avg7 ? kgToDisplay(avg7, profile.units).toFixed(1) : '—'} unit={avg7 ? ` ${unit}` : ''} d="Smooths daily water swings" />
        <Stat k="Since start" v={latest ? `${change > 0 ? '+' : ''}${kgToDisplay(change, profile.units).toFixed(1)}` : '—'} unit={latest ? ` ${unit}` : ''} d={first ? `From ${kgToDisplay(first.kg, profile.units).toFixed(1)} on ${formatDate(first.date)}` : ''} />
        <Stat k="Sessions" v={state.sessions.length} unit=" total" d={`${weeks[7].count} in the last 7 days`} />
      </div>

      <div className={`card pad analytics-card ${isPro ? '' : 'locked'}`}>
        <div className="row between wrap" style={{ gap: 10 }}>
          <div>
            <div className="eyebrow no-rule">Advanced analytics {!isPro && <span className="badge line tiny">Pro</span>}</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>Forecasts and trends</h3>
          </div>
          {!isPro && <button className="btn sm blue" onClick={() => openUpgrade('Advanced analytics is a Pro feature')}>Unlock <Icon name="right" size={14} /></button>}
        </div>
        <div className={`analytics-grid ${isPro ? '' : 'blurred'}`} aria-hidden={!isPro} inert={!isPro}>
          <div className="analytics-cell">
            <div className="k">4-week adherence</div>
            <div className="v">{adherence}<small>%</small></div>
            <div className="d">vs {state.plan!.days.length} planned sessions/week</div>
          </div>
          <div className="analytics-cell">
            <div className="k">Volume · 28 days</div>
            <div className="v">{Math.round(kgToDisplay(volume4, profile.units)).toLocaleString()}<small> {unit}</small></div>
            <div className="d">Completed load × reps</div>
          </div>
          <div className="analytics-cell">
            <div className="k">Projected · 8 weeks</div>
            <div className="v">
              {trendPerWeek == null
                ? '—'
                : `${trendPerWeek > 0 ? '+' : ''}${kgToDisplay(trendPerWeek * 8, profile.units).toFixed(1)}`}
              <small> {unit}</small>
            </div>
            <div className="d">{trendPerWeek == null ? 'Needs 3+ weigh-ins' : 'At your current trend'}</div>
          </div>
        </div>
        {!isPro && (
          <div className="analytics-overlay">
            <Icon name="lock" size={15} /> Pro turns your log into a forecast and an adherence score.
          </div>
        )}
      </div>

      <div className="card pad health-progress-card">
        <div className="row between wrap" style={{ gap: 10 }}>
          <div>
            <div className="eyebrow no-rule">Recovery &amp; output</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>From your health app</h3>
          </div>
          <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'health' })}><Icon name="heart" size={14} /> {hasHealth ? 'Health' : 'Connect health'}</button>
        </div>
        {hasHealth ? (
          <div className="health-progress-grid">
            <div><span>Steps · 7d avg</span><b>{h7.avgSteps != null ? Math.round(h7.avgSteps).toLocaleString() : '—'}</b><small>{hToday?.steps != null ? `${Math.round(hToday.steps).toLocaleString()} today` : 'No entry today'}</small></div>
            <div><span>Sleep · 7d avg</span><b>{h7.avgSleepMin != null ? `${Math.floor(h7.avgSleepMin / 60)}h ${String(Math.round(h7.avgSleepMin % 60)).padStart(2, '0')}m` : '—'}</b><small>{hToday?.sleepMin != null ? `${Math.floor(hToday.sleepMin / 60)}h ${String(Math.round(hToday.sleepMin % 60)).padStart(2, '0')}m last night` : 'No entry today'}</small></div>
            <div><span>Resting HR · 7d avg</span><b>{h7.avgRestingHr != null ? `${Math.round(h7.avgRestingHr)} bpm` : '—'}</b><small>{hToday?.restingHr != null ? `${hToday.restingHr} bpm today` : 'No entry today'}</small></div>
            <div><span>Active energy · 7d avg</span><b>{h7.avgActiveKcal != null ? `${Math.round(h7.avgActiveKcal)} kcal` : '—'}</b><small>{hToday?.activeKcal != null ? `${Math.round(hToday.activeKcal)} kcal today` : 'No entry today'}</small></div>
            <div><span>Workout minutes · 7d avg</span><b>{h7.avgWorkoutMin != null ? `${Math.round(h7.avgWorkoutMin)} min` : '—'}</b><small>Outside or inside the gym</small></div>
          </div>
        ) : (
          <p className="small dim" style={{ marginTop: 10 }}>
            Sync Apple Health or Health Connect on your phone, or import an export file, to track sleep, steps and resting heart rate next to your weight trend.
          </p>
        )}
      </div>

      <div className="grid progress-grid">
        <div className="card pad">
          <div className="row between" style={{ marginBottom: 10 }}>
            <div>
              <div className="eyebrow no-rule">Bodyweight</div>
              <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>All weigh-ins</h3>
            </div>
            <span className="tiny dim">{sorted.length} {sorted.length === 1 ? 'point' : 'points'}</span>
          </div>
          {sorted.length >= 2 ? (
            <WeightChart entries={sorted} units={profile.units} />
          ) : (
            <Empty icon="scale" title="Two points make a trend" text="Log a weigh-in today and again in a few days. Daily weight is mostly water — the line is what matters." />
          )}
          <div className="divider" style={{ margin: '14px 0' }} />
          <div className="weigh-row">
            <Field label={`Today's weight (${unit})`}>
              <input className="input" type="number" inputMode="decimal" step={0.1} value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.0" style={{ width: 140 }} />
            </Field>
            <button className="btn" onClick={saveWeight}>Save weigh-in</button>
            {latest && <span className="tiny dim hint">Replaces today’s entry</span>}
          </div>
        </div>

        <div className="card pad">
          <div className="eyebrow no-rule">Adherence</div>
          <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700, marginBottom: 14 }}>Sessions per week</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 150 }}>
            {weeks.map((w, i) => (
              <div key={w.start} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%' }}>
                <div style={{
                  flex: 1, width: '100%', borderRadius: 6,
                  background: 'var(--paper-2)', display: 'flex', alignItems: 'flex-end',
                  overflow: 'hidden',
                }} title={`Week of ${formatDate(w.start)}: ${w.count} sessions`}>
                  <div style={{
                    width: '100%', borderRadius: 5,
                    height: w.count ? `${Math.max(8, (w.count / maxWeek) * 100)}%` : 0,
                    background: i === 7 ? 'var(--plate-blue)' : 'var(--ink)',
                    transition: 'height 0.4s cubic-bezier(0.2,0.8,0.2,1)',
                  }} />
                </div>
                <span className="tiny mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{w.count || '·'}</span>
                <span className="tiny" style={{ fontSize: 12, color: 'var(--muted)' }}>{formatDate(w.start, { month: 'numeric', day: 'numeric' })}</span>
              </div>
            ))}
          </div>
          <div className="callout" style={{ marginTop: 16 }}>
            <Icon name="info" size={15} />
            <div>Target: <b>{state.plan!.days.length} sessions</b> most weeks. Missing one isn’t failure — missing three weeks in a row is the signal to make the plan smaller.</div>
          </div>
        </div>
      </div>

      <div className="card pad">
        <div className="row between" style={{ marginBottom: 8 }}>
          <h3 style={{ fontWeight: 650, fontSize: 15 }}>Recent sessions</h3>
          <span className="badge">{state.sessions.length} logged</span>
        </div>
        {state.sessions.length === 0 ? (
          <Empty icon="train" title="No sessions yet" text="Your first workout is the only one that matters. It is waiting in Train." />
        ) : (
          [...state.sessions].reverse().slice(0, 8).map((s) => (
            <div className="food-row" key={s.id}>
              <span style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--paper-2)', display: 'grid', placeItems: 'center', flex: 'none' }}>
                <Icon name="train" size={16} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="fname">{s.dayName}</div>
                <div className="fmeta">{formatDate(s.date, { weekday: 'short', month: 'short', day: 'numeric' })} · {s.exercises.every((e) => EXERCISES.find((x) => x.id === e.exerciseId)?.minutes) ? s.exercises.map((e) => e.name).join(', ') : `${s.exercises.reduce((n, e) => n + e.sets.length, 0)} sets`} · {Math.round(s.durationSec / 60)} min</div>
              </div>
              <div className="fkcal" style={{ fontSize: 15 }}>{sessionVolume(s) > 0 && <>{Math.round(kgToDisplay(sessionVolume(s), profile.units)).toLocaleString()} <span className="tiny dim">{unit}</span></>}</div>
              <button className="icon-btn" style={{ width: 30, height: 30 }} aria-label="Delete session"
                onClick={() => update((st) => ({ ...st, sessions: st.sessions.filter((x) => x.id !== s.id) }))}>
                <Icon name="trash" size={13} />
              </button>
            </div>
          ))
        )}
      </div>

      <p className="disclaimer">
        Scale weight includes food, water, glycogen and waste. Judge the 7-day average over 2–3 weeks, not any single morning.
      </p>
    </div>
  )
}
