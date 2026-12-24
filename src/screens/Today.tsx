import { nutritionForDay, waterForDay, healthForDay, healthSummary, todayISO, weekStart, isoAddDays, weekdayShort, formatDate, weightUnit, kgToDisplay, weeklySessionCount, streakOf, fmt } from '../lib'
import { useApp } from '../store'
import { Icon, MacroBar, Ring } from '../ui'

export function Today() {
  const { state, go } = useApp()
  const profile = state.profile!
  const plan = state.plan!
  const today = todayISO()
  const nutrition = nutritionForDay(state.foods, today)
  const dayWater = waterForDay(state.water ?? [], today)
  const ws = weekStart(today)
  const week = Array.from({ length: 7 }, (_, i) => isoAddDays(ws, i))
  const sessionsThisWeek = weeklySessionCount(state.sessions)
  const nextIdx = plan.days.length ? sessionsThisWeek % plan.days.length : 0
  const next = plan.days[nextIdx]

  const sortedWeights = [...state.weights].sort((a, b) => a.date.localeCompare(b.date))
  const latest = sortedWeights[sortedWeights.length - 1]
  const baseline = sortedWeights[0]
  const delta = latest && baseline ? latest.kg - baseline.kg : 0
  const unit = weightUnit(profile.units)

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const name = profile.name ? `, ${profile.name}` : ''

  const startWorkout = () => {
    sessionStorage.setItem('baseline.day', String(nextIdx))
    sessionStorage.removeItem('baseline.focus')
    go({ name: 'app', tab: 'train' })
  }

  const kcalPct = plan.calories ? Math.round((nutrition.kcal / plan.calories) * 100) : 0
  const healthToday = healthForDay(state.healthDays ?? [], today)
  const health7 = healthSummary(state.healthDays ?? [], 7, today)
  const hasHealth = (state.healthDays ?? []).length > 0
  const sleepLabel = healthToday?.sleepMin != null
    ? `${Math.floor(healthToday.sleepMin / 60)}h ${String(Math.round(healthToday.sleepMin % 60)).padStart(2, '0')}m`
    : '—'

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head">
        <div>
          <div className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
          <h1>{greeting}{name}.</h1>
          <div className="sub">{sessionsThisWeek} {sessionsThisWeek === 1 ? 'session' : 'sessions'} this week · {Math.max(0, plan.days.length - sessionsThisWeek)} to go</div>
        </div>
        <span className="badge line"><Icon name="flame" size={12} /> {streakOf(state.sessions)} day streak</span>
      </div>

      <div className="workout-hero">
        <div className="row between" style={{ alignItems: 'flex-start', gap: 20 }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="eyebrow" style={{ color: 'rgba(255,255,255,0.55)' }}>Next session · day {nextIdx + 1} of {plan.days.length}</div>
            <h2 style={{ marginTop: 12 }}>{next.name}</h2>
            <div className="meta">{next.focus} · {next.exercises.length} movements · ~{35 + next.exercises.length * 3} min</div>
            <div className="row" style={{ marginTop: 20, gap: 9, flexWrap: 'wrap' }}>
              <button className="btn blue" onClick={startWorkout}>Start workout <Icon name="right" size={15} /></button>
              <button className="btn ghost" style={{ color: 'var(--paper)', borderColor: 'rgba(255,255,255,0.3)' }} onClick={() => go({ name: 'app', tab: 'train' })}>
                See the week
              </button>
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 1, textAlign: 'right' }}>
            <div style={{ fontFamily: 'var(--display)', fontSize: 54, lineHeight: 1 }}>{sessionsThisWeek}<span style={{ fontSize: 20, opacity: 0.45 }}>/{plan.days.length}</span></div>
            <div className="tiny" style={{ color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>this week</div>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="k">Bodyweight</div>
          <div className="v">{latest ? kgToDisplay(latest.kg, profile.units).toFixed(1) : '—'}<small>{unit}</small></div>
          <div className="d">{!latest ? 'Log your first weigh-in' : state.weights.length === 1 ? 'Starting point' : `${delta > 0 ? '+' : ''}${kgToDisplay(delta, profile.units).toFixed(1)} ${unit} since start`}</div>
        </div>
        <div className="stat">
          <div className="k">Calories today</div>
          <div className="v">{fmt(nutrition.kcal)}<small>/{fmt(plan.calories)}</small></div>
          <div className="d">{kcalPct}% of target</div>
        </div>
        <div className="stat">
          <div className="k">Protein today</div>
          <div className="v">{fmt(nutrition.protein)}<small>/{plan.protein} g</small></div>
          <div className="d">{Math.max(0, Math.round(plan.protein - nutrition.protein))} g remaining</div>
        </div>
        <div className="stat">
          <div className="k">Sessions logged</div>
          <div className="v">{state.sessions.length}<small> total</small></div>
          <div className="d">Keep the weekly trend</div>
        </div>
      </div>

      <div className="grid two">
        <div className="card pad">
          <div className="row between" style={{ marginBottom: 14 }}>
            <div>
              <div className="eyebrow no-rule">Fuel</div>
              <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 3 }}>Today’s intake</h3>
            </div>
            <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'fuel' })}>Log food</button>
          </div>
          <div className="row" style={{ gap: 22, alignItems: 'center' }}>
            <Ring value={nutrition.kcal} max={plan.calories} size={120} stroke={9} color="var(--blue-deep)">
              <b>{Math.max(0, plan.calories - nutrition.kcal)}</b>
              <span>kcal left</span>
            </Ring>
            <div className="macro-bars">
              <MacroBar label="Protein" value={nutrition.protein} max={plan.protein} color="var(--blue)" />
              <MacroBar label="Carbs" value={nutrition.carbs} max={plan.carbs} color="var(--navy)" />
              <MacroBar label="Fat" value={nutrition.fat} max={plan.fat} color="var(--periwinkle)" />
              <MacroBar label="Water" value={dayWater / 1000} max={plan.waterMl / 1000} unit="L" digits={1} color="var(--blue-bright)" />
            </div>
          </div>
          <div className="hint" style={{ marginTop: 14 }}>
            <Icon name="info" size={14} /> Protein first. Then fill the rest with food you can repeat.
          </div>
        </div>

        <div className="card pad">
          <div className="row between" style={{ marginBottom: 14 }}>
            <div>
              <div className="eyebrow no-rule">Consistency</div>
              <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 3 }}>This week</h3>
            </div>
            <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'progress' })}>Progress</button>
          </div>
          <div className="week-grid">
            {week.map((d) => {
              const hit = state.sessions.some((s) => s.date === d)
              return (
                <div key={d} className={`week-cell ${hit ? 'hit' : ''} ${d === today ? 'today' : ''}`}>
                  <div className="wd">{weekdayShort(d).slice(0, 2)}</div>
                  <div className="dot" />
                  <div className="tiny" style={{ marginTop: 4, fontSize: 9, color: 'var(--muted)' }}>{formatDate(d, { day: 'numeric' })}</div>
                </div>
              )
            })}
          </div>
          <div className="divider" style={{ margin: '16px 0 12px' }} />
          <div className="row between">
            <div>
              <div className="tiny dim">Weekly target</div>
              <div style={{ fontWeight: 600 }}>{sessionsThisWeek} of {plan.days.length} sessions</div>
            </div>
            <div style={{ flex: 1, maxWidth: 130 }}>
              <div className="meter blue"><i style={{ width: `${Math.min(100, (sessionsThisWeek / plan.days.length) * 100)}%` }} /></div>
            </div>
          </div>
        </div>
      </div>

      <div className="card pad health-today-card">
        <div className="row between wrap" style={{ gap: 10, marginBottom: hasHealth ? 14 : 0 }}>
          <div>
            <div className="eyebrow no-rule">Body signals</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 3 }}>Recovery &amp; daily output</h3>
          </div>
          <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'health' })}>
            <Icon name="heart" size={14} /> {hasHealth ? 'Health' : 'Connect health'}
          </button>
        </div>
        {hasHealth ? (
          <div className="health-today-grid">
            <div className="health-today-cell">
              <span><Icon name="walk" size={14} /> Steps</span>
              <b>{healthToday?.steps != null ? Math.round(healthToday.steps).toLocaleString() : '—'}</b>
              <small>7-day avg {health7.avgSteps != null ? Math.round(health7.avgSteps).toLocaleString() : '—'}</small>
            </div>
            <div className="health-today-cell">
              <span><Icon name="moon" size={14} /> Sleep</span>
              <b>{sleepLabel}</b>
              <small>7-day avg {health7.avgSleepMin != null ? `${Math.floor(health7.avgSleepMin / 60)}h ${String(Math.round(health7.avgSleepMin % 60)).padStart(2, '0')}m` : '—'}</small>
            </div>
            <div className="health-today-cell">
              <span><Icon name="heart" size={14} /> Resting HR</span>
              <b>{healthToday?.restingHr != null ? `${healthToday.restingHr}` : '—'}{healthToday?.restingHr != null && <em> bpm</em>}</b>
              <small>7-day avg {health7.avgRestingHr != null ? `${Math.round(health7.avgRestingHr)} bpm` : '—'}</small>
            </div>
            <div className="health-today-cell">
              <span><Icon name="flame" size={14} /> Active kcal</span>
              <b>{healthToday?.activeKcal != null ? Math.round(healthToday.activeKcal).toLocaleString() : '—'}</b>
              <small>7-day avg {health7.avgActiveKcal != null ? Math.round(health7.avgActiveKcal).toLocaleString() : '—'}</small>
            </div>
          </div>
        ) : (
          <div className="health-today-empty">
            <span className="health-today-empty-icon"><Icon name="activity" size={18} /></span>
            <p className="small dim">
              Sync Apple Health or Health Connect on your phone, or import an export file, to see steps, sleep and resting heart rate alongside your training.
            </p>
            <button className="btn sm blue" onClick={() => go({ name: 'app', tab: 'health' })}>Open Health <Icon name="right" size={14} /></button>
          </div>
        )}
      </div>

      <div className="card pad" style={{ background: 'var(--paper-2)' }}>
        <div className="row between wrap" style={{ gap: 16 }}>
          <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <span style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--ink)', color: 'var(--blue)', display: 'grid', placeItems: 'center', flex: 'none' }}>
              <Icon name="coach" size={19} />
            </span>
            <div>
              <div style={{ fontWeight: 650 }}>Not sure what to change?</div>
              <div className="small dim" style={{ marginTop: 2 }}>Ask the coach using your real targets and logs — free, on this device.</div>
            </div>
          </div>
          <div className="pill-row">
            {['I’ve plateaued — what now?', 'How much protein do I need?', 'Am I doing too much cardio?'].map((q) => (
              <button key={q} className="chip" onClick={() => {
                sessionStorage.setItem('baseline.ask', q)
                go({ name: 'app', tab: 'coach' })
              }}>{q}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
