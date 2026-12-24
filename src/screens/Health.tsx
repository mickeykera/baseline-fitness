import { useEffect, useMemo, useRef, useState } from 'react'
import {
  healthForDay, healthSummary, isoAddDays, todayISO, formatDate, weekdayShort,
  type HealthDay, type HealthSettings, type WeightEntry, type FoodEntry,
} from '../lib'
import {
  detectHealthPlatform, syncNativeHealth, openNativeHealthSettings,
  readHealthFile, generateSampleHealthData, mergeHealthDays, mergeWeights,
  type HealthImportResult, type HealthPlatform,
} from '../health'
import { useApp } from '../store'
import { Empty, Field, Icon, Modal, Toggle } from '../ui'

type ChartMetric = 'steps' | 'sleepMin' | 'activeKcal' | 'restingHr' | 'workoutMin'

const METRICS: { id: ChartMetric; label: string; short: string; color: string; unit: string }[] = [
  { id: 'steps', label: 'Steps', short: 'steps', color: 'var(--blue-deep)', unit: 'steps' },
  { id: 'sleepMin', label: 'Sleep', short: 'sleep', color: 'var(--navy)', unit: 'min' },
  { id: 'restingHr', label: 'Resting HR', short: 'RHR', color: 'var(--blue)', unit: 'bpm' },
  { id: 'activeKcal', label: 'Active kcal', short: 'active', color: 'var(--periwinkle)', unit: 'kcal' },
  { id: 'workoutMin', label: 'Workout', short: 'workout', color: '#1f8a70', unit: 'min' },
]

const EMPTY_MANUAL = { date: todayISO(), steps: '', sleepH: '', restingHr: '', activeKcal: '', workoutMin: '' }

function fmtMin(mins: number | null | undefined): string {
  if (mins == null) return '—'
  const total = Math.round(mins)
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

function sourceLabel(source: string | undefined): string {
  if (!source) return ''
  if (source === 'sample') return 'Sample'
  if (source === 'manual') return 'Manual'
  return source
}

export function Health() {
  const { state, update, toast, go } = useApp()
  const [platform, setPlatform] = useState<HealthPlatform>(null)
  const [platformChecked, setPlatformChecked] = useState(false)
  const [metric, setMetric] = useState<ChartMetric>('steps')
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [importing, setImporting] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manual, setManual] = useState(EMPTY_MANUAL)
  const [guideOpen, setGuideOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const settings: HealthSettings = state.health ?? { provider: '', lastSyncAt: null, lastSource: '', importNutrition: true }
  const days = state.healthDays ?? []
  const today = todayISO()

  useEffect(() => {
    let alive = true
    void detectHealthPlatform().then((p) => {
      if (alive) { setPlatform(p); setPlatformChecked(true) }
    })
    return () => { alive = false }
  }, [])

  const summary = useMemo(() => healthSummary(days, 7, today), [days, today])
  const t = healthForDay(days, today)
  const recent = useMemo(() => [...days].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14), [days])

  const chartDays = useMemo(
    () => Array.from({ length: 14 }, (_, i) => isoAddDays(today, -(13 - i))),
    [today],
  )
  const chartValues = useMemo(
    () => chartDays.map((d) => {
      const row = healthForDay(days, d)
      const v = row?.[metric]
      return { date: d, value: typeof v === 'number' ? v : null }
    }),
    [chartDays, days, metric],
  )
  const chartMax = Math.max(1, ...chartValues.map((d) => d.value ?? 0))
  const chartAvg = useMemo(() => {
    const vals = chartValues.map((d) => d.value).filter((v): v is number => v != null)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
  }, [chartValues])

  function applyResult(result: HealthImportResult, opts: { provider: HealthSettings['provider']; extraMessage?: string }) {
    update((s) => {
      const existingFoodIds = new Set(s.foods.map((f) => f.externalId).filter(Boolean))
      const incomingFoods = result.foods.filter((f) => !f.externalId || !existingFoodIds.has(f.externalId))
      const existingKeys = new Set(s.foods.filter((f) => f.source === 'health').map((f) => `${f.date}|${f.name}|${Math.round(f.kcal)}`))
      const dedupedFoods = incomingFoods.filter((f) => {
        const key = `${f.date}|${f.name}|${Math.round(f.kcal)}`
        if (existingKeys.has(key)) return false
        existingKeys.add(key)
        return true
      })
      return {
        ...s,
        healthDays: mergeHealthDays(s.healthDays ?? [], result.days),
        weights: result.weights.length ? mergeWeights(s.weights, result.weights) : s.weights,
        foods: dedupedFoods.length ? [...s.foods, ...dedupedFoods] : s.foods,
        health: {
          ...s.health,
          provider: opts.provider,
          lastSyncAt: new Date().toISOString(),
          lastSource: result.source,
        },
      }
    })
    toast(opts.extraMessage ?? result.summary, 'blue')
  }

  async function runNativeSync() {
    setSyncing(true)
    setSyncError('')
    try {
      const result = await syncNativeHealth({ importNutrition: settings.importNutrition, days: 30 })
      if (!result.days.length && !result.foods.length && !result.weights.length) {
        setSyncError('No health records were returned for the last 30 days. Make sure your health app has data and permissions are granted, or import an export file.')
        return
      }
      applyResult(result, { provider: platform === 'ios' ? 'healthkit' : 'health-connect' })
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Health sync failed.')
    } finally {
      setSyncing(false)
    }
  }

  async function onFilePicked(file: File) {
    setImporting(true)
    setSyncError('')
    try {
      const result = await readHealthFile(file)
      applyResult(result, { provider: 'file' })
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Could not import that file.')
    } finally {
      setImporting(false)
    }
  }

  function loadSample() {
    const sample = generateSampleHealthData(28)
    applyResult(
      { days: sample, weights: [], foods: [], source: 'sample', summary: `Loaded ${sample.length} days of sample health data.` },
      { provider: 'sample' },
    )
  }

  function saveManual() {
    if (!manual.date) { toast('Pick a date first'); return }
    const day: HealthDay = { date: manual.date, source: 'manual' }
    let any = false
    const put = (key: 'steps' | 'activeKcal' | 'restingHr' | 'workoutMin', raw: string) => {
      if (raw.trim() === '') return
      const n = Number(raw)
      if (Number.isFinite(n) && n >= 0) { day[key] = key === 'restingHr' ? Math.round(n) : Math.round(n); any = true }
    }
    put('steps', manual.steps)
    put('activeKcal', manual.activeKcal)
    put('restingHr', manual.restingHr)
    put('workoutMin', manual.workoutMin)
    if (manual.sleepH.trim() !== '') {
      const h = Number(manual.sleepH)
      if (Number.isFinite(h) && h >= 0) { day.sleepMin = Math.round(h * 60); any = true }
    }
    if (!any) { toast('Add at least one metric'); return }
    update((s) => ({
      ...s,
      healthDays: mergeHealthDays(s.healthDays ?? [], [day]),
      health: { ...s.health, provider: s.health.provider || 'file', lastSyncAt: new Date().toISOString(), lastSource: 'manual' },
    }))
    toast(`Saved ${formatDate(day.date)}`, 'blue')
    setManual(EMPTY_MANUAL)
    setManualOpen(false)
  }

  function removeDay(date: string) {
    update((s) => ({ ...s, healthDays: (s.healthDays ?? []).filter((d) => d.date !== date) }))
    toast('Day removed')
  }

  function toggleImportNutrition(v: boolean) {
    update((s) => ({ ...s, health: { ...s.health, importNutrition: v } }))
  }

  function exportHealthJson() {
    const payload = { exportedAt: new Date().toISOString(), healthDays: days }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `baseline-health-${today}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('Health data exported', 'blue')
  }

  const activeMetric = METRICS.find((m) => m.id === metric) ?? METRICS[0]
  const latestSync = settings.lastSyncAt
    ? new Date(settings.lastSyncAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div className="stack health-page" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 2 }}>
        <div>
          <div className="eyebrow">Health</div>
          <h1>Your phone already counts.</h1>
          <div className="sub">Bring steps, sleep, workouts and bodyweight together with your training and food log — on this device.</div>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn ghost" onClick={() => setGuideOpen(true)}><Icon name="info" size={15} /> Import guide</button>
          <button className="btn ghost" onClick={() => setManualOpen(true)}><Icon name="edit" size={15} /> Add manually</button>
        </div>
      </div>

      <div className="health-connect-grid">
        <div className={`card pad health-source ${platform ? 'live' : ''}`}>
          <div className="row between" style={{ gap: 12, alignItems: 'flex-start' }}>
            <div className="row" style={{ gap: 12, alignItems: 'flex-start', minWidth: 0 }}>
              <span className="health-source-icon"><Icon name={platform === 'ios' ? 'apple' : platform === 'android' ? 'android' : 'activity'} size={20} /></span>
              <div style={{ minWidth: 0 }}>
                <div className="eyebrow no-rule">{platform === 'ios' ? 'Apple Health' : platform === 'android' ? 'Health Connect' : 'Phone health apps'}</div>
                <h3 className="health-source-title">
                  {platform === 'ios' ? 'Connect Apple Health' : platform === 'android' ? 'Connect Health Connect' : 'Connect a health app'}
                </h3>
                <p className="small dim" style={{ marginTop: 4 }}>
                  {platform === 'ios'
                    ? 'Sync steps, active energy, workouts, weight and (optionally) nutrition from Apple Health on this iPhone.'
                    : platform === 'android'
                      ? 'Sync steps, active energy, workouts, weight and (optionally) nutrition from Health Connect on this Android phone.'
                      : platformChecked
                        ? 'Native sync lives inside the Baseline iPhone and Android apps. In the browser or desktop app, import an export file from Apple Health, Health Connect, Samsung Health, Fitbit or Garmin.'
                        : 'Checking this device for a native health bridge…'}
                </p>
              </div>
            </div>
            {platform && <span className="badge blue"><Icon name="check" size={11} /> Available</span>}
          </div>

          <div className="health-source-actions">
            {platform && (
              <>
                <button className="btn blue" onClick={() => void runNativeSync()} disabled={syncing}>
                  <Icon name="refresh" size={15} /> {syncing ? 'Syncing…' : 'Sync last 30 days'}
                </button>
                <button className="btn ghost" onClick={() => { void openNativeHealthSettings().catch(() => toast('Could not open health settings')) }}>
                  <Icon name="settings" size={15} /> Permissions
                </button>
              </>
            )}
            {!platform && (
              <button className="btn blue" onClick={() => fileRef.current?.click()} disabled={importing}>
                <Icon name="upload" size={15} /> {importing ? 'Importing…' : 'Import export file'}
              </button>
            )}
            {platform && (
              <button className="btn ghost" onClick={() => fileRef.current?.click()} disabled={importing}>
                <Icon name="upload" size={15} /> {importing ? 'Importing…' : 'Import file'}
              </button>
            )}
            <input ref={fileRef} type="file" accept=".xml,.csv,.tsv,.json,application/json,text/csv,text/xml" style={{ display: 'none' }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFilePicked(f); e.target.value = '' }} />
          </div>

          <div className="row between health-toggle-row">
            <div>
              <div className="small strong">Import nutrition from health app</div>
              <div className="tiny dim">Native sync can copy meals logged in Apple Health or Health Connect into Fuel.</div>
            </div>
            <Toggle on={settings.importNutrition} onChange={toggleImportNutrition} label="Import nutrition from health app" />
          </div>
          <p className="tiny dim" style={{ marginTop: 10, lineHeight: 1.55 }}>
            Native sync reads steps, active calories, workouts and weight. Sleep and resting heart rate come from an imported file or manual entry.
          </p>
          {syncError && <div className="callout warn" style={{ marginTop: 12 }}><Icon name="info" size={15} /><div>{syncError}</div></div>}
          {latestSync && (
            <div className="health-sync-meta">
              <Icon name="check" size={13} /> Last updated {latestSync}{settings.lastSource ? ` · ${sourceLabel(settings.lastSource)}` : ''}
            </div>
          )}
        </div>

        <div className="card pad health-quick">
          <div className="eyebrow no-rule">No data yet?</div>
          <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 5 }}>Try it with sample data</h3>
          <p className="small dim" style={{ marginTop: 5 }}>
            Loads four weeks of realistic steps, sleep, resting heart rate, active energy and workouts so you can explore charts on any device.
          </p>
          <div className="row wrap" style={{ gap: 8, marginTop: 14 }}>
            <button className="btn sm" onClick={loadSample}><Icon name="zap" size={14} /> Load sample data</button>
            {days.length > 0 && <button className="btn sm ghost" onClick={exportHealthJson}><Icon name="download" size={14} /> Export JSON</button>}
          </div>
          <div className="health-file-types">
            <span><Icon name="apple" size={13} /> Apple Health export.xml</span>
            <span><Icon name="android" size={13} /> Health Connect / Takeout</span>
            <span><Icon name="activity" size={13} /> Samsung Health · Fitbit · Garmin CSV/JSON</span>
          </div>
        </div>
      </div>

      {days.length === 0 ? (
        <div className="card pad">
          <Empty
            icon="heart"
            title="No health data yet"
            text="Sync from your phone, import an export file, add a day manually, or load sample data to see how signals connect to your training and nutrition."
          />
          <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            <button className="btn ghost sm" onClick={() => setGuideOpen(true)}>How to export</button>
            <button className="btn ghost sm" onClick={loadSample}>Load sample data</button>
            <button className="btn blue sm" onClick={() => setManualOpen(true)}><Icon name="plus" size={13} /> Add a day</button>
          </div>
        </div>
      ) : (
        <>
          <div className="stat-grid health-stat-grid">
            <div className="stat health-stat">
              <div className="k">Steps · today</div>
              <div className="v">{t?.steps != null ? t.steps.toLocaleString() : '—'}</div>
              <div className="d">7-day avg {summary.avgSteps != null ? Math.round(summary.avgSteps).toLocaleString() : '—'}</div>
            </div>
            <div className="stat health-stat">
              <div className="k">Sleep · last night</div>
              <div className="v">{fmtMin(t?.sleepMin)}</div>
              <div className="d">7-day avg {fmtMin(summary.avgSleepMin)}</div>
            </div>
            <div className="stat health-stat">
              <div className="k">Resting HR</div>
              <div className="v">{t?.restingHr != null ? t.restingHr : '—'}{t?.restingHr != null && <small> bpm</small>}</div>
              <div className="d">7-day avg {summary.avgRestingHr != null ? `${Math.round(summary.avgRestingHr)} bpm` : '—'}</div>
            </div>
            <div className="stat health-stat">
              <div className="k">Active energy</div>
              <div className="v">{t?.activeKcal != null ? Math.round(t.activeKcal) : '—'}{t?.activeKcal != null && <small> kcal</small>}</div>
              <div className="d">7-day avg {summary.avgActiveKcal != null ? `${Math.round(summary.avgActiveKcal)} kcal` : '—'}</div>
            </div>
          </div>

          <div className="card pad health-chart-card">
            <div className="row between wrap" style={{ gap: 10, marginBottom: 12 }}>
              <div>
                <div className="eyebrow no-rule">Last 14 days</div>
                <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 3 }}>{activeMetric.label}</h3>
              </div>
              <div className="seg wrap-seg">
                {METRICS.map((m) => (
                  <button key={m.id} className={metric === m.id ? 'on' : ''} onClick={() => setMetric(m.id)}>{m.label}</button>
                ))}
              </div>
            </div>
            <div className="health-chart-legend">
              <span><b>{summary.avgWorkoutMin != null ? `${Math.round(summary.avgWorkoutMin)} min` : '—'}</b> avg workout / day</span>
              <span><b>{chartAvg != null ? Math.round(chartAvg).toLocaleString() : '—'}</b> 14-day avg {activeMetric.unit}</span>
              <span><b>{summary.days}</b> of last 7 days with data</span>
            </div>
            <div className="health-chart" role="img" aria-label={`${activeMetric.label} over the last 14 days`}>
              {chartValues.map((d) => {
                const pct = d.value != null ? Math.max(4, (d.value / chartMax) * 100) : 0
                return (
                  <div className="health-col" key={d.date} title={`${formatDate(d.date)}: ${d.value != null ? Math.round(d.value).toLocaleString() + ' ' + activeMetric.unit : 'no data'}`}>
                    <div className="health-track">
                      <div className={`health-bar ${d.date === today ? 'today' : ''} ${d.value == null ? 'empty' : ''}`}
                        style={{ height: `${pct}%`, background: d.value != null ? activeMetric.color : undefined }} />
                    </div>
                    <span className="health-day">{weekdayShort(d.date).slice(0, 1)}</span>
                  </div>
                )
              })}
            </div>
            <div className="health-chart-axis">
              <span>{formatDate(chartDays[0], { month: 'short', day: 'numeric' })}</span>
              <span>{formatDate(chartDays[7], { month: 'short', day: 'numeric' })}</span>
              <span>Today</span>
            </div>
          </div>

          <div className="grid health-bottom-grid">
            <div className="card pad">
              <div className="row between" style={{ marginBottom: 8 }}>
                <div>
                  <div className="eyebrow no-rule">Recent days</div>
                  <h3 className="section-title">Daily signals</h3>
                </div>
                <span className="badge">{days.length} day{days.length === 1 ? '' : 's'}</span>
              </div>
              {recent.map((d) => (
                <div className="health-day-row" key={d.date}>
                  <div className="health-day-date">
                    <b>{formatDate(d.date, { weekday: 'short' })}</b>
                    <span>{formatDate(d.date, { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="health-day-metrics">
                    {d.steps != null && <span title="Steps"><Icon name="walk" size={12} /> {Math.round(d.steps).toLocaleString()}</span>}
                    {d.sleepMin != null && <span title="Sleep"><Icon name="moon" size={12} /> {fmtMin(d.sleepMin)}</span>}
                    {d.restingHr != null && <span title="Resting heart rate"><Icon name="heart" size={12} /> {d.restingHr} bpm</span>}
                    {d.activeKcal != null && <span title="Active calories"><Icon name="flame" size={12} /> {Math.round(d.activeKcal)} kcal</span>}
                    {d.workoutMin != null && d.workoutMin > 0 && <span title="Workout minutes"><Icon name="train" size={12} /> {Math.round(d.workoutMin)} min</span>}
                  </div>
                  <span className="health-day-source">{sourceLabel(d.source)}</span>
                  <button className="icon-btn sm-icon" aria-label={`Remove health data for ${formatDate(d.date)}`} onClick={() => removeDay(d.date)}>
                    <Icon name="trash" size={13} />
                  </button>
                </div>
              ))}
              <p className="disclaimer" style={{ marginTop: 10 }}>
                Removing a day only clears these signals. Workouts logged in Train and weigh-ins on Progress are kept.
              </p>
            </div>

            <div className="stack" style={{ gap: 14 }}>
              <div className="card pad">
                <div className="eyebrow no-rule">Connected view</div>
                <h3 className="section-title">Use it across Baseline</h3>
                <p className="small dim" style={{ marginTop: 5, marginBottom: 12 }}>
                  Your sleep, steps and resting heart rate are included in the coach context and shown on Today and Progress.
                </p>
                <div className="row wrap" style={{ gap: 8 }}>
                  <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'today' })}><Icon name="today" size={14} /> Today</button>
                  <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'progress' })}><Icon name="progress" size={14} /> Progress</button>
                  <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'coach' })}><Icon name="coach" size={14} /> Coach</button>
                </div>
              </div>
              <div className="card pad health-signal-card">
                <div className="eyebrow no-rule">What to look for</div>
                <h3 className="section-title">Signals, not verdicts</h3>
                <ul className="health-tips">
                  <li><b>Steps &amp; active energy</b> show daily movement outside planned training.</li>
                  <li><b>Sleep</b> consistency matters more than any single night. A run of short nights often explains a flat week.</li>
                  <li><b>Resting HR</b> is personal. A sustained rise of a few beats over a week is worth pairing with more rest and fewer hard sets.</li>
                  <li><b>Workout minutes</b> from your watch may not match the strength log in Train. Use both as rough signals.</li>
                </ul>
              </div>
              <div className="callout info">
                <Icon name="shield" size={16} />
                <div><b>Private by default.</b> Health data is read only when you sync or import, and stays in this app’s local storage. Nothing is uploaded by Baseline.</div>
              </div>
            </div>
          </div>
        </>
      )}

      {manualOpen && (
        <Modal title="Add health data" onClose={() => setManualOpen(false)}>
          <p className="small dim" style={{ marginBottom: 14 }}>
            Type the numbers from your watch or health app. Leave anything blank to keep it unchanged.
          </p>
          <div className="grid two keep" style={{ gap: 10 }}>
            <Field label="Date">
              <input className="input" type="date" max={today} value={manual.date} onChange={(e) => setManual({ ...manual, date: e.target.value })} />
            </Field>
            <Field label="Steps">
              <input className="input" type="number" inputMode="numeric" min={0} value={manual.steps} placeholder="e.g. 8200"
                onChange={(e) => setManual({ ...manual, steps: e.target.value })} />
            </Field>
            <Field label="Sleep (hours)">
              <input className="input" type="number" inputMode="decimal" min={0} step={0.1} value={manual.sleepH} placeholder="e.g. 7.5"
                onChange={(e) => setManual({ ...manual, sleepH: e.target.value })} />
            </Field>
            <Field label="Resting heart rate (bpm)">
              <input className="input" type="number" inputMode="numeric" min={0} value={manual.restingHr} placeholder="e.g. 58"
                onChange={(e) => setManual({ ...manual, restingHr: e.target.value })} />
            </Field>
            <Field label="Active calories (kcal)">
              <input className="input" type="number" inputMode="numeric" min={0} value={manual.activeKcal} placeholder="e.g. 450"
                onChange={(e) => setManual({ ...manual, activeKcal: e.target.value })} />
            </Field>
            <Field label="Workout minutes">
              <input className="input" type="number" inputMode="numeric" min={0} value={manual.workoutMin} placeholder="e.g. 45"
                onChange={(e) => setManual({ ...manual, workoutMin: e.target.value })} />
            </Field>
          </div>
          <div className="row wrap" style={{ gap: 10, marginTop: 16 }}>
            <button className="btn ghost" onClick={() => setManualOpen(false)}>Cancel</button>
            <button className="btn blue" onClick={saveManual}><Icon name="check" size={15} /> Save day</button>
          </div>
        </Modal>
      )}

      {guideOpen && (
        <Modal title="Import from your health app" onClose={() => setGuideOpen(false)} wide>
          <p className="small dim" style={{ marginBottom: 14 }}>
            Native sync is the fastest path inside the Baseline iOS and Android apps. Everywhere else — or for sleep and resting heart rate — export a file from your health app and import it here. Files are parsed on this device and never uploaded.
          </p>
          <div className="guide-grid">
            <div className="guide-card">
              <div className="row" style={{ gap: 8 }}><Icon name="apple" size={17} /><b>Apple Health</b></div>
              <ol>
                <li>Open the Health app → tap your profile picture.</li>
                <li>Tap <b>Export All Health Data</b> and confirm.</li>
                <li>Unzip the export, then choose <code>export.xml</code> here.</li>
              </ol>
              <p className="tiny dim">Reads steps, active energy, workouts, body mass, resting heart rate and sleep analysis.</p>
            </div>
            <div className="guide-card">
              <div className="row" style={{ gap: 8 }}><Icon name="android" size={17} /><b>Health Connect / Google Takeout</b></div>
              <ol>
                <li>In Health Connect, open <b>Export data</b> (or Google Takeout → Fitbit/Health Connect).</li>
                <li>Save the CSV or JSON export to this device.</li>
                <li>Choose the file here.</li>
              </ol>
              <p className="tiny dim">Dates, steps, active calories, sleep, resting heart rate, exercise minutes and weight are recognised.</p>
            </div>
            <div className="guide-card">
              <div className="row" style={{ gap: 8 }}><Icon name="activity" size={17} /><b>Samsung Health</b></div>
              <ol>
                <li>Samsung Health → Settings → <b>Download personal data</b>.</li>
                <li>Pick steps, sleep, heart rate and activity, then export.</li>
                <li>Import the CSV or JSON file here.</li>
              </ol>
            </div>
            <div className="guide-card">
              <div className="row" style={{ gap: 8 }}><Icon name="heart" size={17} /><b>Fitbit &amp; Garmin</b></div>
              <ol>
                <li>Fitbit: account settings → <b>Export your account data</b>.</li>
                <li>Garmin Connect: <b>Export your data</b> → daily summary CSV/JSON.</li>
                <li>Choose the file here; one row per day works best.</li>
              </ol>
            </div>
          </div>
          <div className="callout info" style={{ marginTop: 14 }}>
            <Icon name="info" size={16} />
            <div><b>Expected columns.</b> A date (or start time) plus any of: steps, active calories, sleep minutes/hours, resting heart rate, workout/exercise minutes, weight. Extra columns are ignored.</div>
          </div>
          <div className="row wrap" style={{ gap: 10, marginTop: 16 }}>
            <button className="btn blue" onClick={() => { setGuideOpen(false); fileRef.current?.click() }}><Icon name="upload" size={15} /> Choose a file</button>
            <button className="btn ghost" onClick={() => setGuideOpen(false)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
