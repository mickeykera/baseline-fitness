import { useState } from 'react'
import { EXERCISES } from '../data'
import { LoadedBar, MacroBarbell, Notices, Source, Working } from '../evidence'
import {
  displayToCm, displayToKg, generatePlan, hostedAiReady, kgToDisplay, PRO_CONFIG, suggestionFor, weeklySets,
  type Equipment, type Goal, type Profile, type Session, type Units,
} from '../lib'
import { energyFor } from '../science'
import { useApp } from '../store'
import { Logo } from '../ui'

export const PREFILL_KEY = 'baseline.prefill'

const GOALS: [Goal, string][] = [['fat', 'Lose fat'], ['muscle', 'Build muscle'], ['recomp', 'Stay the same weight'], ['strength', 'Get stronger']]
const EQUIPMENT: [Equipment, string][] = [['gym', 'Full gym'], ['home', 'Dumbbells and bands'], ['bodyweight', 'No equipment']]
const LAST_SETS: [string, number[]][] = [['10, 10, 10', [10, 10, 10]], ['10, 9, 8', [10, 9, 8]], ['7, 7, 6', [7, 7, 6]]]

function Choice<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  )
}

function NumberInput({ label, unit, value, min, max, onChange }: {
  label: string; unit: string; value: number; min: number; max: number; onChange: (v: number) => void
}) {
  const [text, setText] = useState(String(value))
  const v = Number(text)
  const ok = text.trim() !== '' && v >= min && v <= max
  return (
    <label className="num">
      <span>{label}</span>
      <span className="num-box">
        <input
          type="number" inputMode="decimal" value={text} min={min} max={max} aria-invalid={!ok}
          onChange={(e) => {
            setText(e.target.value)
            const next = Number(e.target.value)
            if (e.target.value.trim() !== '' && next >= min && next <= max) onChange(next)
          }}
        />
        <span>{unit}</span>
      </span>
      {!ok && <span className="num-error" role="alert">Enter {min} to {max}</span>}
    </label>
  )
}

export function Landing() {
  const { go, state, accounts, isPro, openUpgrade, guest, requestSignIn } = useApp()
  const [p, setP] = useState<Profile>({
    name: '', sex: 'female', age: 30, heightCm: 165, weightKg: 70, goal: 'fat',
    experience: 'beginner', days: 3, equipment: 'gym', activity: 'light', units: 'metric',
  })
  const [last, setLast] = useState(0)
  const set = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }))
  const metric = p.units === 'metric'

  const energy = energyFor(p)
  const plan = generatePlan(p)
  const sets = weeklySets(plan)
  const maxSets = Math.max(12, ...sets.map((s) => s.sets))

  const lastSession = [{
    id: 'example', date: '2026-01-01', dayName: 'Example', durationSec: 0,
    exercises: [{ exerciseId: 'bench', name: 'Bench', sets: LAST_SETS[last][1].map((reps) => ({ weight: 60, reps, done: true })) }],
  }] satisfies Session[]
  const next = suggestionFor('bench', lastSession, 6, 10)

  const start = () => {
    if (state.onboarded) { go({ name: 'app', tab: 'today' }); return }
    sessionStorage.setItem(PREFILL_KEY, JSON.stringify(p))
    go({ name: 'onboarding' })
  }
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    const el = document.getElementById(id)
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    el?.focus({ preventScroll: true })
  }
  const signedOut = accounts.length > 0 && (guest || !state.onboarded)

  return (
    <div className="landing">
      <a className="skip" href="#calculator" onClick={jump('calculator')}>Skip to the calculator</a>
      <header className="l-nav">
        <div className="wrap">
          <Logo />
          <nav aria-label="Page sections">
            <a href="#working" onClick={jump('working')}>The maths</a>
            <a href="#week" onClick={jump('week')}>Training</a>
            <a href="#price" onClick={jump('price')}>Price</a>
            <a href="#questions" onClick={jump('questions')}>Questions</a>
          </nav>
          {signedOut
            ? <button className="btn sm on-dark" onClick={guest ? requestSignIn : () => go({ name: 'app', tab: 'account' })}>Sign in</button>
            : <button className="btn sm blue" onClick={start}>{state.onboarded ? 'Open app' : 'Start free'}</button>}
        </div>
      </header>

      <main>
        <section className="l-hero">
          <div className="wrap">
            <h1>A free fitness plan that shows its working</h1>
            <p>Change the details below and watch your daily target load onto the bar. No account needed.</p>
          </div>
          <div id="calculator" tabIndex={-1} className="wrap calc">
            <div aria-live="polite"><MacroBarbell energy={energy} /></div>
            <div className="calc-controls">
              <Choice label="Goal" value={p.goal} options={GOALS} onChange={(goal) => set({ goal })} />
              <div className="calc-row">
                <Choice label="Sex" value={p.sex} options={[['female', 'Female'], ['male', 'Male']]} onChange={(sex) => set({ sex })} />
                <Choice label="Units" value={p.units} options={[['metric', 'kg, cm'], ['imperial', 'lb, in']]} onChange={(units: Units) => set({ units })} />
              </div>
              <div className="calc-row nums">
                <NumberInput label="Age" unit="years" value={p.age} min={14} max={90} onChange={(age) => set({ age })} />
                <NumberInput key={`h${p.units}`} label="Height" unit={metric ? 'cm' : 'in'} value={Math.round(metric ? p.heightCm : p.heightCm / 2.54)}
                  min={metric ? 120 : 48} max={metric ? 230 : 90} onChange={(v) => set({ heightCm: displayToCm(v, p.units) })} />
                <NumberInput key={`w${p.units}`} label="Weight" unit={metric ? 'kg' : 'lb'} value={Math.round(kgToDisplay(p.weightKg, p.units))}
                  min={metric ? 35 : 78} max={metric ? 250 : 550} onChange={(v) => set({ weightKg: displayToKg(v, p.units) })} />
                <label className="num wide">
                  <span>Daily activity, without training</span>
                  <select value={p.activity} onChange={(e) => set({ activity: e.target.value as Profile['activity'] })}>
                    <option value="sedentary">Mostly sitting</option><option value="light">On my feet a little</option>
                    <option value="moderate">On my feet most of the day</option><option value="high">Physical job</option>
                  </select>
                </label>
              </div>
              <Notices ids={energy.notices} />
              <button className="btn blue big" onClick={start}>{state.onboarded ? 'Open my plan' : 'Build my plan with these'}</button>
            </div>
          </div>
        </section>

        <section className="l-sec" id="working" tabIndex={-1}>
          <div className="wrap split">
            <div className="sticky">
              <h2>Check every number yourself</h2>
              <p>This is the calculation for the details you just entered. Each rule links to the study it comes from, and we say so when a number is our own judgement.</p>
            </div>
            <Working profile={p} energy={energy} />
          </div>
        </section>

        <section className="l-sec tint" id="week" tabIndex={-1}>
          <div className="wrap">
            <h2>A training week that fits your life</h2>
            <p className="l-lede">Choose how many days you have and what you can train with.</p>
            <div className="week-controls">
              <Choice label="Training days a week" value={p.days} options={[1, 2, 3, 4, 5, 6].map((d) => [d, d === 1 ? '1 day' : String(d)] as [number, string])} onChange={(days) => set({ days })} />
              <Choice label="Equipment" value={p.equipment} options={EQUIPMENT} onChange={(equipment) => set({ equipment })} />
            </div>
            <div className="week-days">
              {plan.days.map((d) => (
                <div key={d.name}>
                  <h3>{d.name}</h3>
                  <ul>
                    {d.exercises.map((e) => {
                      const ex = EXERCISES.find((x) => x.id === e.exerciseId)
                      return <li key={e.exerciseId}><span>{ex?.name}</span><span>{e.sets} × {e.repMin}–{e.repMax}{ex?.hold ? ' s' : ''}</span></li>
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="l-sec">
          <div className="wrap split">
            <div>
              <h2>Count the sets for each muscle</h2>
              <p>These are the weekly sets in the plan above. For growth, the evidence favours 10 or more. For strength, 2 or 3 heavy sets a session, twice a week, is enough.</p>
              <p><Source id="training" /></p>
            </div>
            <div>
              <ul className="sets">
                {sets.map((s) => (
                  <li key={s.muscle}>
                    <span>{s.muscle}</span>
                    <span className="sets-track"><i className={s.sets >= 10 ? 'enough' : ''} style={{ width: `${(s.sets / maxSets) * 100}%` }} /><em style={{ left: `${(10 / maxSets) * 100}%` }} /></span>
                    <b>{s.sets}</b>
                  </li>
                ))}
              </ul>
              <p className="small dim">The line marks 10 sets. We count direct work only, so arms and shoulders also get extra from presses and rows.</p>
            </div>
          </div>
        </section>

        <section className="l-sec dark">
          <div className="wrap split">
            <div>
              <h2>Know what to lift next time</h2>
              <p>Log your sets and the app picks the next load. Try it: last time you benched {metric ? '60 kg' : '132 lb'} for three sets. How many reps did you get?</p>
              <Choice label="Reps last time" value={last} options={LAST_SETS.map(([t], i) => [i, t] as [number, string])} onChange={setLast} />
            </div>
            <div className="next-lift" aria-live="polite">
              <p>Next session</p>
              <strong>{Math.round(kgToDisplay(next.weight ?? 0, p.units) / (metric ? 2.5 : 5)) * (metric ? 2.5 : 5)} {metric ? 'kg' : 'lb'} × {next.reps}</strong>
              <LoadedBar weight={Math.round(kgToDisplay(next.weight ?? 0, p.units) / (metric ? 2.5 : 5)) * (metric ? 2.5 : 5)} units={p.units} />
              <p>{next.note}</p>
            </div>
          </div>
        </section>

        <section className="l-sec">
          <div className="wrap">
            <h2>It learns what you really burn</h2>
            <p className="l-lede">Any calculator is a guess until it meets your body. After two weeks of food and weight logs, the app works out your real maintenance and offers to update your target.</p>
            <div className="equation" role="img" aria-label="Example: eating 2,100 kcal a day while losing 0.3 kg a week means you burn about 2,430 kcal a day">
              <div><b>2,100</b><span>kcal eaten a day</span></div><i>+</i>
              <div><b>330</b><span>a day from losing 0.3 kg a week</span></div><i>=</i>
              <div><b>2,430</b><span>kcal you really burn</span></div>
            </div>
            <p className="small dim">Example numbers. One kilogram is counted as 7,700 kcal, which is a good approximation over a few weeks.</p>
          </div>
        </section>

        <section className="l-sec tint">
          <div className="wrap split">
            <h2>Works on the phone you already have</h2>
            <dl className="facts">
              <div><dt>Any phone or computer</dt><dd>Open this page and add it to your home screen. There is no app store and no account.</dd></div>
              <div><dt>Little or no data</dt><dd>After the first visit, your plan, logs and built-in coach work without internet.</dd></div>
              <div><dt>Any equipment</dt><dd>Plans work with a full gym, a pair of dumbbells, or nothing at all.</dd></div>
              <div><dt>Your data stays yours</dt><dd>Everything is stored on your device. You can export it whenever you like.</dd></div>
            </dl>
          </div>
        </section>

        <section className="l-sec" id="price" tabIndex={-1}>
          <div className="wrap">
            <h2>Free covers everything you need</h2>
            <p className="l-lede">Pro is {PRO_CONFIG.monthlyPrice} a month or {PRO_CONFIG.annualPrice} a year. It pays for the online AI coach, which costs us money for every message.</p>
            <table className="prices">
              <thead><tr><th scope="col"><span className="sr-only">Feature</span></th><th scope="col">Free</th><th scope="col">Pro</th></tr></thead>
              <tbody>
                <tr><th scope="row">Plan, workout log, food log and progress</th><td>Yes</td><td>Yes</td></tr>
                <tr><th scope="row">Built-in coach, works offline</th><td>Yes</td><td>Yes</td></tr>
                <tr><th scope="row">Online AI coach, messages a day</th><td>{PRO_CONFIG.freeDailyMessages}</td><td>{PRO_CONFIG.proDailyMessages}</td></tr>
                <tr><th scope="row">People on one device</th><td>1</td><td>Unlimited</td></tr>
                <tr><th scope="row">Forecasts and adherence score</th><td>No</td><td>Yes</td></tr>
              </tbody>
            </table>
            {!hostedAiReady() && <p className="small dim">The online AI coach is not switched on yet. The built-in coach works today.</p>}
            <div className="cta-row">
              <button className="btn blue big" onClick={start}>{state.onboarded ? 'Open my plan' : 'Start free'}</button>
              <button className="btn ghost big" onClick={() => openUpgrade(isPro ? '' : 'Upgrade to Baseline Pro')}>{isPro ? 'Manage Pro' : 'See Pro'}</button>
            </div>
          </div>
        </section>

        <section className="l-sec limits">
          <div className="wrap split">
            <h2>What it can’t do</h2>
            <ul>
              <li>It can’t diagnose pain or replace a doctor, dietitian or physio.</li>
              <li>Its calorie targets are not for pregnancy, breastfeeding or anyone with an eating disorder.</li>
              <li>It never sets a deficit for people under 18 or already underweight.</li>
              <li>It can’t watch your form. If a lift is new to you, start light and ask someone experienced.</li>
            </ul>
          </div>
        </section>

        <section className="l-sec" id="questions" tabIndex={-1}>
          <div className="wrap split">
            <h2>Questions</h2>
            <div className="faq">
              {[
                ['How accurate is it?', 'The resting-energy equation lands within 10% of a lab test for about 8 in 10 adults, and for 3 in 4 adults with obesity. Activity adds more uncertainty. That is why the app replaces the estimate with your own measured number once you have logged enough.'],
                ['Is it really free?', 'Yes. The plan, logs, progress and built-in coach have no trial and no card. Pro is optional.'],
                ['Where is my data?', 'On your device only. If you use the online AI coach, your question, targets and recent logs are sent so it can answer. Scanning a barcode sends only the barcode number.'],
                ['Does it work with my watch?', 'The Android and iPhone builds can read Health Connect and Apple Health. On any device you can import files from Apple Health, Samsung Health, Fitbit or Garmin.'],
                ['Is this Built With Science?', 'No. Baseline is independent and has no connection to them. The plans, design and code are original.'],
              ].map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>
          </div>
        </section>
      </main>

      <footer className="l-foot">
        <div className="wrap">
          <Logo />
          <p>General fitness information, not medical advice.</p>
          <nav aria-label="Footer">
            <a href="./privacy.html">Privacy</a>
            <a href="https://github.com/mickeykera/baseline-fitness" target="_blank" rel="noreferrer">Source code</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
