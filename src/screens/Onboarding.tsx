import { useMemo, useState } from 'react'
import { EXERCISES, PRESETS, presetWeek, type PresetId } from '../data'
import {
  generatePlan, sessionMinutes, cmToDisplay, displayToCm, kgToDisplay, displayToKg, todayISO,
  type Profile, type Goal, type Units,
} from '../lib'
import { useApp } from '../store'
import { MacroBarbell, Notices, Working } from '../evidence'
import { energyFor } from '../science'
import { WeekEditor } from '../PlanEditor'
import { Field, Icon, Logo } from '../ui'

interface Form {
  name: string
  sex: 'male' | 'female'
  age: number
  height: number
  weight: number
  units: Units
  goal: Goal
  experience: Profile['experience']
  days: number
  equipment: Profile['equipment']
  activity: Profile['activity']
  style: PresetId
}

const GOALS: { id: Goal; title: string; desc: string }[] = [
  { id: 'fat', title: 'Lose fat', desc: 'Keep muscle while the scale trends down.' },
  { id: 'muscle', title: 'Build muscle', desc: 'Lean surplus, hard sets, more size.' },
  { id: 'recomp', title: 'Recomposition', desc: 'Train at maintenance and change shape.' },
  { id: 'strength', title: 'Get stronger', desc: 'Heavy compounds and low rep ranges.' },
]

const DEFAULT_FORM: Form = {
  name: '', sex: 'male', age: 30, height: 175, weight: 75, units: 'metric',
  goal: 'fat', experience: 'beginner', days: 3, equipment: 'gym', activity: 'light', style: 'auto',
}

/** Start from the details already entered in the calculator on the home page. */
function initialForm(): Form {
  try {
    const raw = sessionStorage.getItem('baseline.prefill')
    if (!raw) return DEFAULT_FORM
    const { heightCm, weightKg, ...p } = JSON.parse(raw) as Profile
    return {
      ...DEFAULT_FORM, ...p,
      height: Math.round((p.units === 'metric' ? heightCm : heightCm / 2.54) * 10) / 10,
      weight: Math.round(kgToDisplay(weightKg, p.units) * 10) / 10,
    }
  } catch { return DEFAULT_FORM }
}

export function Onboarding() {
  const { update, go, toast } = useApp()
  const [step, setStep] = useState(0)
  const [plan, setPlan] = useState<ReturnType<typeof generatePlan> | null>(null)
  const [form, setForm] = useState<Form>(initialForm)
  const [week, setWeek] = useState<Profile['week']>()
  const [editing, setEditing] = useState(false)

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))

  const heightUnit = form.units === 'metric' ? 'cm' : 'in'
  const weightUnit = form.units === 'metric' ? 'kg' : 'lb'

  function switchUnits(u: Units) {
    if (u === form.units) return
    const h = form.units === 'metric' ? form.height / 2.54 : form.height * 2.54
    const w = form.units === 'metric' ? form.weight * 2.20462 : form.weight / 2.20462
    setForm((f) => ({ ...f, units: u, height: Math.round(h * 10) / 10, weight: Math.round(w * 10) / 10 }))
  }

  function profileOf(): Profile {
    return {
      name: form.name.trim(),
      sex: form.sex,
      age: form.age,
      heightCm: displayToCm(form.height, form.units),
      weightKg: displayToKg(form.weight, form.units),
      goal: form.goal,
      experience: form.experience,
      days: form.days,
      equipment: form.equipment,
      activity: form.activity,
      units: form.units,
      ...(week ? { week } : {}),
    }
  }

  const valid = useMemo(() => {
    if (step === 0) return true
    if (step === 1) {
      const hcm = form.height * (form.units === 'metric' ? 1 : 2.54)
      const wkg = form.weight * (form.units === 'metric' ? 1 : 0.4536)
      return form.age >= 14 && form.age <= 90 && hcm >= 120 && hcm <= 230 && wkg >= 35 && wkg <= 250
    }
    return true
  }, [step, form])

  function next() {
    if (!valid) { toast('Check your age, height and weight', 'ink'); return }
    if (step < 2) { setStep(step + 1); scrollTo(0, 0); return }
    const chosen = presetWeek(form.style, form.days)
    setWeek(chosen)
    setPlan(generatePlan({ ...profileOf(), week: chosen }))
    setStep(3)
    scrollTo(0, 0)
  }

  function finish() {
    const p = profileOf()
    const generated = plan ?? generatePlan(p)
    update((s) => ({
      ...s,
      onboarded: true,
      profile: { ...p, units: form.units },
      plan: generated,
      weights: s.weights.length ? s.weights : [{ date: todayISO(), kg: p.weightKg }],
    }))
    sessionStorage.removeItem('baseline.prefill')
    toast('Your plan is ready', 'blue')
    go({ name: 'app', tab: 'today' })
  }

  const progress = Math.min(3, step + (step === 3 ? 0 : 1))

  return (
    <div className="onboard">
      <div className="onboard-top">
        <button className="brand" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => go({ name: 'landing' })}>
          <Logo />
        </button>
        <div className="ob-progress" role="img" aria-label={`Step ${progress} of 3`}>
          {[0, 1, 2].map((i) => <i key={i} className={i < progress ? 'on' : ''} />)}
        </div>
      </div>

      <div className="onboard-body">
        <div className="onboard-card">
          {step === 0 && (
            <div>
              <div className="eyebrow">Step 1 of 3</div>
              <h2 style={{ marginTop: 14 }}>What is your main goal?</h2>
              <p className="qsub">You can change it later and your plan will update.</p>
              <div className="option-grid">
                {GOALS.map((g) => (
                  <button key={g.id} className={`option ${form.goal === g.id ? 'on' : ''}`} onClick={() => set('goal', g.id)}>
                    <div className="ot">{g.title}</div>
                    <div className="od">{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="eyebrow">Step 2 of 3</div>
              <h2 style={{ marginTop: 14 }}>A few details about you</h2>
              <p className="qsub">We use these to work out your calories and protein. They stay on this device.</p>

              <div className="stack" style={{ marginTop: 24 }}>
                <div className="row between wrap">
                  <div className="field" style={{ flex: '1 1 200px', minWidth: 180 }}>
                    <label>Your name (optional)</label>
                    <input className="input" placeholder="Alex" value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={30} />
                  </div>
                  <div className="field">
                    <label>Units</label>
                    <div className="seg">
                      <button className={form.units === 'metric' ? 'on' : ''} onClick={() => switchUnits('metric')}>Metric</button>
                      <button className={form.units === 'imperial' ? 'on' : ''} onClick={() => switchUnits('imperial')}>Imperial</button>
                    </div>
                  </div>
                </div>

                <div className="grid two keep">
                  <Field label="Biological sex">
                    <div className="seg" style={{ width: '100%' }}>
                      <button style={{ flex: 1 }} className={form.sex === 'male' ? 'on' : ''} onClick={() => set('sex', 'male')}>Male</button>
                      <button style={{ flex: 1 }} className={form.sex === 'female' ? 'on' : ''} onClick={() => set('sex', 'female')}>Female</button>
                    </div>
                  </Field>
                  <Field label="Age">
                    <input className="input" type="number" inputMode="numeric" value={form.age} min={14} max={90}
                      onChange={(e) => set('age', Number(e.target.value))} />
                  </Field>
                  <Field label={`Height (${heightUnit})`}>
                    <input className="input" type="number" inputMode="decimal" value={form.height} step={0.5}
                      onChange={(e) => set('height', Number(e.target.value))} />
                  </Field>
                  <Field label={`Weight (${weightUnit})`}>
                    <input className="input" type="number" inputMode="decimal" value={form.weight} step={0.1}
                      onChange={(e) => set('weight', Number(e.target.value))} />
                  </Field>
                </div>
                <p className="tiny dim">These calculations were not designed for pregnancy or breastfeeding. Please ask your doctor or midwife instead.</p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="eyebrow">Step 3 of 3</div>
              <h2 style={{ marginTop: 14 }}>Fit it to your week</h2>
              <p className="qsub">Pick what you can keep up most weeks.</p>

              <div className="stack" style={{ marginTop: 22 }}>
                <Field label="Training experience">
                  <div className="pill-row">
                    {([['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']] as const).map(([v, l]) => (
                      <button key={v} className={`chip ${form.experience === v ? 'on' : ''}`} onClick={() => set('experience', v)}>{l}</button>
                    ))}
                  </div>
                </Field>

                <Field label="Days per week you can train">
                  <div className="pill-row">
                    {[1, 2, 3, 4, 5, 6].map((d) => (
                      <button key={d} className={`chip ${form.days === d ? 'on' : ''}`} onClick={() => setForm((f) => ({ ...f, days: d, style: PRESETS.some((p) => p.id === f.style && d >= p.days[0] && d <= p.days[1]) ? f.style : 'auto' }))}>{d}</button>
                    ))}
                  </div>
                </Field>

                <Field label="Kind of workouts" hint={`${PRESETS.find((p) => p.id === form.style)!.desc}. You can change any day later.`}>
                  <div className="pill-row">
                    {PRESETS.filter((p) => form.days >= p.days[0] && form.days <= p.days[1]).map((p) => (
                      <button key={p.id} className={`chip ${form.style === p.id ? 'on' : ''}`} aria-pressed={form.style === p.id} onClick={() => set('style', p.id)}>{p.label}</button>
                    ))}
                  </div>
                </Field>

                <Field label="Equipment">
                  <div className="pill-row">
                    {([['gym', 'Full gym'], ['home', 'Dumbbells + bands'], ['bodyweight', 'Bodyweight only']] as const).map(([v, l]) => (
                      <button key={v} className={`chip ${form.equipment === v ? 'on' : ''}`} onClick={() => set('equipment', v)}>{l}</button>
                    ))}
                  </div>
                </Field>

                <Field label="Daily activity outside training">
                  <div className="pill-row">
                    {([['sedentary', 'Desk-bound'], ['light', 'Lightly active'], ['moderate', 'Moderately active'], ['high', 'Very active']] as const).map(([v, l]) => (
                      <button key={v} className={`chip ${form.activity === v ? 'on' : ''}`} onClick={() => set('activity', v)}>{l}</button>
                    ))}
                  </div>
                </Field>
              </div>
            </div>
          )}

          {step === 3 && plan && (
            <div>
              <h2 style={{ marginTop: 12 }}>{form.name ? `${form.name}, your` : 'Your'} plan is ready</h2>
              <p className="qsub">{plan.summary}</p>
              <div className="plan-bar"><MacroBarbell energy={energyFor(profileOf())} /></div>
              <Notices ids={plan.notices} />
              <details className="how" style={{ marginTop: 14 }}>
                <summary>How we worked this out</summary>
                <Working profile={profileOf()} energy={energyFor(profileOf())} />
              </details>

              <div className="card flat" style={{ marginTop: 12, padding: '6px 16px 12px' }}>
                {plan.days.map((d) => (
                  <div key={d.name} className="row between" style={{ padding: '11px 0', borderBottom: '1px solid var(--line)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{d.name}</div>
                      <div className="tiny dim">{d.focus}</div>
                    </div>
                    <div className="tiny dim mono">about {sessionMinutes(d, form.goal)} min</div>
                  </div>
                ))}
                <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => setEditing(true)}><Icon name="edit" size={14} /> Change my week</button>
              </div>
              {editing && (
                <WeekEditor profile={profileOf()} days={plan.days} onClose={() => setEditing(false)}
                  onSave={(c) => { setWeek(c.profile.week); set('days', c.days.length); setPlan({ ...generatePlan(c.profile), days: c.days }); setEditing(false) }} />
              )}

              <div className="callout" style={{ marginTop: 14 }}>
                <Icon name="zap" size={16} />
                <div>
                  <b>{plan.days[0].name}:</b>{' '}
                  {plan.days[0].exercises.map((e) => EXERCISES.find((x) => x.id === e.exerciseId)?.name).join(' · ')}
                </div>
              </div>

              <p className="disclaimer" style={{ marginTop: 14 }}>
                Estimates only. Review with a qualified coach or clinician if you have health conditions, injuries or a history of disordered eating.
              </p>
            </div>
          )}

          <div className="onboard-foot">
            {step > 0 && step < 3 && (
              <button className="icon-btn" onClick={() => { setStep(step - 1); scrollTo(0, 0) }} aria-label="Back">
                <Icon name="left" size={16} />
              </button>
            )}
            {step < 3 ? (
              <>
                <button className="btn blue" onClick={next} disabled={!valid}>
                  {step === 2 ? 'Generate my plan' : 'Continue'} <Icon name="right" size={15} />
                </button>
                <span className="spacer" />
                <span className="tiny dim">{step + 1} / 3</span>
              </>
            ) : (
              <>
                <button className="btn blue" onClick={finish}>Open Baseline <Icon name="right" size={15} /></button>
                <button className="btn ghost" onClick={() => setStep(0)}>Adjust answers</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
