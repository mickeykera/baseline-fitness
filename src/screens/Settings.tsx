import { useRef, useState } from 'react'
import {
  cmToDisplay, displayToCm, displayToKg, kgToDisplay, generatePlan, todayISO,
  exportState, importState, PROVIDER_META, defaultModel, testCoach,
  hostedAiReady, PRO_CONFIG, aiQuota, withDeviceSubscription,
  type AISettings, type Profile, type Provider, type Units,
} from '../lib'
import { useApp } from '../store'
import { Field, Icon, Modal } from '../ui'

const FREE_LINKS: Record<Provider, { url: string; label: string; steps: string[] }> = {
  baseline: {
    url: '',
    label: '',
    steps: [
      'Included with Baseline. Free accounts get a daily allowance of hosted messages.',
      'Pro raises the limit and routes requests to the stronger model.',
      'Your workout data is summarised in the prompt; the proxy does not store it.',
    ],
  },
  offline: {
    url: '',
    label: '',
    steps: ['No setup. Runs on rules and your own numbers, fully offline.'],
  },
  gemini: {
    url: 'https://aistudio.google.com/apikey',
    label: 'aistudio.google.com/apikey',
    steps: [
      'Sign in with a Google account and click “Create API key”.',
      'Paste the key here — no billing details are needed for the free tier.',
      'Free tier covers Flash models with daily limits. If your country is unsupported, use Groq or OpenRouter instead.',
    ],
  },
  groq: {
    url: 'https://console.groq.com/keys',
    label: 'console.groq.com/keys',
    steps: [
      'Create a free Groq account (no card).',
      'Open API Keys → Create API Key → copy it.',
      'Paste it here. It answers fast; free limits reset daily.',
    ],
  },
  openrouter: {
    url: 'https://openrouter.ai/keys',
    label: 'openrouter.ai/keys',
    steps: [
      'Create an account and open Keys → Create Key.',
      'Pick a model whose id ends in “:free” — those cost nothing.',
      'Paste the key and the model id here. Free models are rate-limited at peak times.',
    ],
  },
  ollama: {
    url: 'https://ollama.com/download',
    label: 'ollama.com/download',
    steps: [
      'Install Ollama on this computer (Windows, Mac or Linux).',
      'Run: ollama pull llama3.2',
      'Restart Ollama with OLLAMA_ORIGINS=* so the app can call localhost, then set the model to llama3.2.',
      'No key, no internet, no cost. Desktop only.',
    ],
  },
}

export function Settings() {
  const { state, update, toast, isPro, openUpgrade, currentAccount, updateAccount, resetDevice, go } = useApp()
  const profile = state.profile!
  const plan = state.plan!
  const [form, setForm] = useState<Profile>({ ...profile })
  const [height, setHeight] = useState(cmToDisplay(profile.heightCm, profile.units))
  const [weight, setWeight] = useState(kgToDisplay(profile.weightKg, profile.units))
  const [ai, setAi] = useState<AISettings>({ ...state.ai })
  const [showKey, setShowKey] = useState(false)
  const [testState, setTestState] = useState<'idle' | 'testing' | 'ok' | 'error'>('idle')
  const [testMsg, setTestMsg] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const unit = form.units === 'metric' ? 'kg' : 'lb'
  const hUnit = form.units === 'metric' ? 'cm' : 'in'

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setForm((f) => ({ ...f, [k]: v }))

  function switchUnits(u: Units) {
    if (u === form.units) return
    setHeight(Math.round(cmToDisplay(displayToCm(height, form.units), u) * 10) / 10)
    setWeight(Math.round(kgToDisplay(displayToKg(weight, form.units), u) * 10) / 10)
    set('units', u)
  }

  function saveProfile() {
    const next: Profile = {
      ...form,
      heightCm: Math.round(displayToCm(height, form.units) * 10) / 10,
      weightKg: Math.round(displayToKg(weight, form.units) * 10) / 10,
    }
    // A measured maintenance only holds while the details behind it do.
    if (next.activity !== profile.activity || next.sex !== profile.sex || next.age !== profile.age || next.heightCm !== profile.heightCm) {
      delete next.measuredTdee
    }
    const fresh = generatePlan(next)
    const training = (p: Profile) => JSON.stringify([p.goal, p.experience, p.days, p.equipment, p.week])
    // Workouts are only rebuilt when a training choice changed, and never over hand-made edits without asking.
    const keep = training(next) === training(profile)
      || (!!plan.edited && next.days === plan.days.length
        && !window.confirm('Rebuild your workouts to match? This replaces the exercises you chose. Cancel keeps them and only updates your targets.'))
    const nextPlan = keep ? { ...fresh, days: plan.days, edited: plan.edited } : fresh
    if (currentAccount && next.name.trim() && currentAccount.name !== next.name.trim()) {
      updateAccount(next.name, currentAccount.email)
    }
    const changedWeight = Math.abs(next.weightKg - profile.weightKg) > 0.05
    update((s) => ({
      ...s,
      profile: next,
      plan: nextPlan,
      weights: changedWeight
        ? [...s.weights.filter((w) => w.date !== todayISO()), { date: todayISO(), kg: next.weightKg }]
        : s.weights,
    }))
    toast('Plan recalculated', 'blue')
  }

  function saveAi() {
    update((s) => ({ ...s, ai }))
    toast('Coach settings saved', 'blue')
  }

  async function runTest() {
    setTestState('testing')
    setTestMsg('')
    try {
      const msg = await testCoach(ai)
      setTestState('ok')
      setTestMsg(msg)
    } catch (e) {
      setTestState('error')
      setTestMsg(e instanceof Error ? e.message : 'Connection failed.')
    }
  }

  function download() {
    const blob = new Blob([exportState(state)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `baseline-backup-${todayISO()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('Backup downloaded', 'blue')
  }

  function doImport(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const next = withDeviceSubscription(importState(String(reader.result)))
        update(next)
        toast('Backup restored', 'blue')
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Import failed')
      }
    }
    reader.readAsText(file)
  }

  const meta = PROVIDER_META[ai.provider]

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h1>Settings</h1>
          <div className="sub">Your profile, coach, data and backups.</div>
        </div>
        <span className="badge line"><Icon name="shield" size={12} /> Local-first</span>
      </div>

      {/* plan */}
      <div className={`card pad sub-card ${isPro ? 'pro' : ''}`}>
        <div className="row between wrap" style={{ gap: 12 }}>
          <div>
            <div className="eyebrow no-rule">Plan & billing</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>
              {isPro ? 'Baseline Pro is active' : 'You’re on the free plan'}
            </h3>
            <p className="small dim" style={{ marginTop: 4, maxWidth: '64ch' }}>
              {isPro
                ? `${PRO_CONFIG.proDailyMessages} hosted coach messages a day, unlimited profiles and advanced analytics. ${state.subscription.variant ? `Plan: ${state.subscription.variant}.` : ''}`
                : `Full plan and logging, the on-device coach, and ${PRO_CONFIG.freeDailyMessages} hosted AI messages a day. Pro adds the stronger model, more messages and unlimited profiles.`}
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {isPro ? (
              <>
                <span className="badge blue"><Icon name="check" size={11} /> Pro</span>
                <button className="btn sm" onClick={() => openUpgrade()}>Manage</button>
              </>
            ) : (
              <button className="btn blue sm" onClick={() => openUpgrade()}>Go Pro <Icon name="right" size={14} /></button>
            )}
          </div>
        </div>
        <div className="sub-meta">
          <span><Icon name="coach" size={13} /> {aiQuota(state, isPro).left} hosted messages left today</span>
          <span><Icon name="user" size={13} /> {isPro ? 'Unlimited profiles' : `${PRO_CONFIG.freeProfiles} profile on Free`}</span>
          <span><Icon name="shield" size={13} /> License stored on this device</span>
        </div>
      </div>

      {/* profile */}
      <div className="card pad">
        <div className="row between wrap" style={{ gap: 10 }}>
          <div>
            <div className="eyebrow no-rule">Profile</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>Inputs & targets</h3>
          </div>
          <div className="seg">
            <button className={form.units === 'metric' ? 'on' : ''} onClick={() => switchUnits('metric')}>Metric</button>
            <button className={form.units === 'imperial' ? 'on' : ''} onClick={() => switchUnits('imperial')}>Imperial</button>
          </div>
        </div>

        <div className="grid two keep" style={{ marginTop: 16 }}>
          <Field label="Name"><input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={30} /></Field>
          <Field label="Age"><input className="input" type="number" value={form.age} onChange={(e) => set('age', Number(e.target.value))} /></Field>
          <Field label={`Height (${hUnit})`}><input className="input" type="number" step={0.5} value={height} onChange={(e) => setHeight(Number(e.target.value))} /></Field>
          <Field label={`Weight (${unit})`}><input className="input" type="number" step={0.1} value={weight} onChange={(e) => setWeight(Number(e.target.value))} /></Field>
          <Field label="Sex">
            <select className="select" value={form.sex} onChange={(e) => set('sex', e.target.value as Profile['sex'])}>
              <option value="male">Male</option><option value="female">Female</option>
            </select>
          </Field>
          <Field label="Daily activity">
            <select className="select" value={form.activity} onChange={(e) => set('activity', e.target.value as Profile['activity'])}>
              <option value="sedentary">Sedentary</option><option value="light">Lightly active</option>
              <option value="moderate">Moderately active</option><option value="high">Very active</option>
            </select>
          </Field>
        </div>

        <div className="grid two keep" style={{ marginTop: 12 }}>
          <Field label="Goal">
            <select className="select" value={form.goal} onChange={(e) => set('goal', e.target.value as Profile['goal'])}>
              <option value="fat">Fat loss</option><option value="muscle">Build muscle</option>
              <option value="recomp">Recomposition</option><option value="strength">Strength</option>
            </select>
          </Field>
          <Field label="Experience">
            <select className="select" value={form.experience} onChange={(e) => set('experience', e.target.value as Profile['experience'])}>
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
            </select>
          </Field>
          <Field label="Training days / week">
            <select className="select" value={form.days} onChange={(e) => setForm((f) => ({ ...f, days: Number(e.target.value), week: undefined }))}>
              {[1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Equipment">
            <select className="select" value={form.equipment} onChange={(e) => set('equipment', e.target.value as Profile['equipment'])}>
              <option value="gym">Full gym</option><option value="home">Dumbbells + bands</option><option value="bodyweight">Bodyweight only</option>
            </select>
          </Field>
        </div>

        <div className="row between wrap settings-link">
          <span className="small">Workouts: <b>{plan.days.map((d) => d.name).join(', ')}</b></span>
          <button className="btn ghost sm" onClick={() => { sessionStorage.setItem('baseline.editweek', '1'); go({ name: 'app', tab: 'train' }) }}>Change workout types</button>
        </div>

        <div className="row between wrap" style={{ marginTop: 16, gap: 12 }}>
          <div className="tiny dim">
            Current: <b>{plan.calories.toLocaleString()} kcal</b> · {plan.protein} g protein · {plan.carbs} g carbs · {plan.fat} g fat
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn ghost sm" onClick={() => { setForm({ ...profile }); setHeight(cmToDisplay(profile.heightCm, profile.units)); setWeight(kgToDisplay(profile.weightKg, profile.units)) }}>Reset</button>
            <button className="btn sm" onClick={saveProfile}>Save & recalculate</button>
          </div>
        </div>
      </div>

      {/* AI */}
      <div className="card pad">
        <div className="row between wrap" style={{ gap: 10 }}>
          <div>
            <div className="eyebrow no-rule">AI coach</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>Choose your coach</h3>
          </div>
          <span className="badge blue">Free allowance</span>
        </div>
        <p className="small dim" style={{ marginTop: 6, maxWidth: '72ch' }}>
          Baseline AI runs on a hosted model with your training context and is included on a daily allowance.
          You can also use the on-device coach, paste your own free provider key, or run Ollama locally.
          Only the hosted option touches a Baseline proxy; the other paths go straight from this device.
        </p>
        {profile.age < 18 && (
          <p className="small" style={{ marginTop: 8 }}>Online AI is for adults only. You will get answers from the built-in coach, whichever option is selected.</p>
        )}
        {ai.provider === 'gemini' && profile.age >= 18 && (
          <p className="small" style={{ marginTop: 8 }}>On a free Gemini key, Google may use your messages to improve its products and people may review them. Your profile and logs are included.</p>
        )}

        <div className="grid two keep" style={{ marginTop: 16 }}>
          {(Object.keys(PROVIDER_META) as Provider[]).map((p) => (
            <button key={p} className={`option ${ai.provider === p ? 'on' : ''}`} onClick={() => {
              setAi((a) => ({ ...a, provider: p, model: a.provider === p ? a.model : defaultModel(p) }))
              setTestState('idle')
              setTestMsg('')
            }}>
              <div className="ot">{PROVIDER_META[p].name}</div>
              <div className="od">{PROVIDER_META[p].cost} — {PROVIDER_META[p].note}</div>
            </button>
          ))}
        </div>

        {ai.provider !== 'offline' && ai.provider !== 'baseline' && (
          <div className="grid two keep" style={{ marginTop: 14 }}>
            <Field label="Model" hint={meta.models.length ? `Suggested: ${meta.models.join(', ')}` : undefined}>
              <input className="input" value={ai.model} placeholder={defaultModel(ai.provider)}
                onChange={(e) => setAi({ ...ai, model: e.target.value })} list="model-options" />
              <datalist id="model-options">
                {meta.models.map((m) => <option key={m} value={m} />)}
              </datalist>
            </Field>
            {ai.provider !== 'ollama' ? (
              <Field label="API key (stored on this device only)">
                <div className="row" style={{ gap: 6 }}>
                  <input className="input" type={showKey ? 'text' : 'password'} value={ai.apiKey} placeholder="Paste your key"
                    autoComplete="off" onChange={(e) => setAi({ ...ai, apiKey: e.target.value })} />
                  <button className="btn ghost sm" onClick={() => setShowKey(!showKey)}>{showKey ? 'Hide' : 'Show'}</button>
                </div>
              </Field>
            ) : (
              <Field label="Ollama address">
                <input className="input" value="http://localhost:11434" readOnly />
              </Field>
            )}
          </div>
        )}

        {ai.provider === 'baseline' && (
          <div className="callout info" style={{ marginTop: 14 }}>
            <Icon name="coach" size={16} />
            <div>
              <b>Hosted with your context.</b>{' '}
              {hostedAiReady()
                ? 'Free accounts get a daily allowance; Pro uses the stronger model and a higher limit. The proxy receives your training summary, not your password or account email.'
                : 'Hosted AI is not connected in this build yet, so messages fall back to the on-device coach. Deploy the included Cloudflare Worker and set VITE_AI_PROXY_URL to turn it on.'}
            </div>
          </div>
        )}

        {ai.provider !== 'offline' && ai.provider !== 'baseline' && (
          <div style={{ marginTop: 14 }}>
            <div className="callout info">
              <Icon name="key" size={16} />
              <div>
                <b>Get a free key.</b>{' '}
                <a href={FREE_LINKS[ai.provider].url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>{FREE_LINKS[ai.provider].label}</a>
                <ol style={{ margin: '7px 0 0', paddingLeft: 18, lineHeight: 1.55 }}>
                  {FREE_LINKS[ai.provider].steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </div>
            </div>
            <div className="row wrap" style={{ gap: 9, marginTop: 12 }}>
              <button className="btn sm" onClick={saveAi}>Save coach settings</button>
              <button className="btn ghost sm" onClick={runTest} disabled={testState === 'testing'}>
                {testState === 'testing' ? 'Testing…' : 'Test connection'}
              </button>
              {testState === 'ok' && <span className="badge blue"><Icon name="check" size={11} /> {testMsg}</span>}
              {testState === 'error' && <span className="badge" style={{ background: '#fff1f0', color: 'var(--danger)', textTransform: 'none', letterSpacing: 0, lineHeight: 1.4 }}>{testMsg.slice(0, 120)}</span>}
            </div>
            {testState === 'error' && <p className="tiny" style={{ color: 'var(--danger)', marginTop: 8, lineHeight: 1.5 }}>{testMsg}</p>}
            <p className="tiny dim" style={{ marginTop: 10, lineHeight: 1.55 }}>
              Requests go straight from this device to the provider. Gemini, Groq and OpenRouter all accept browser
              origins, so the same key works in the web, Android, iOS and desktop builds — no proxy or server.
              If a request fails, check your connection or network/VPN before changing the key.
            </p>
            {ai.provider === 'ollama' && (
              <p className="tiny dim" style={{ marginTop: 6, lineHeight: 1.55 }}>
                Ollama must run on the same computer as the app. On a phone, use the built-in coach or a free cloud key.
              </p>
            )}
          </div>
        )}

        {ai.provider === 'baseline' && (
          <div className="row wrap" style={{ gap: 9, marginTop: 12 }}>
            <button className="btn sm" onClick={saveAi}>Save coach settings</button>
            <button className="btn ghost sm" onClick={runTest} disabled={testState === 'testing' || !hostedAiReady()}>
              {testState === 'testing' ? 'Testing…' : 'Test connection'}
            </button>
            {!isPro && <button className="btn ghost sm" onClick={() => openUpgrade()}>Raise my limit <Icon name="right" size={14} /></button>}
            {testState === 'ok' && <span className="badge blue"><Icon name="check" size={11} /> {testMsg}</span>}
            {testState === 'error' && <span className="badge" style={{ background: '#fff1f0', color: 'var(--danger)', textTransform: 'none', letterSpacing: 0, lineHeight: 1.4 }}>{testMsg.slice(0, 120)}</span>}
          </div>
        )}
        {ai.provider === 'offline' && (
          <div className="callout" style={{ marginTop: 14 }}>
            <Icon name="shield" size={16} />
            <div><b>Nothing leaves the device.</b> The built-in coach composes answers from your targets and logs with a rules engine. It will not write free-form essays, but it always works and costs nothing.</div>
          </div>
        )}
        {ai.provider !== state.ai.provider && (
          <p className="tiny" style={{ color: 'var(--danger)', marginTop: 10 }}>Unsaved changes — press “Save coach settings”.</p>
        )}
      </div>

      {/* health */}
      <div className="card pad">
        <div className="row between wrap" style={{ gap: 10 }}>
          <div>
            <div className="eyebrow no-rule">Health data</div>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>Connected signals</h3>
          </div>
          <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'health' })}><Icon name="heart" size={14} /> Open Health</button>
        </div>
        <p className="small dim" style={{ marginTop: 5, maxWidth: '70ch' }}>
          Connect Apple Health or Health Connect on a phone, or import Apple Health XML, Health Connect, Samsung Health, Fitbit or Garmin exports. Native sync covers steps, active energy, workouts, weight and nutrition; sleep and resting heart rate come from files or manual entry.
        </p>
        <div className="sub-meta">
          <span><Icon name="activity" size={13} /> {(state.healthDays ?? []).length} day{(state.healthDays ?? []).length === 1 ? '' : 's'} of health data</span>
          <span><Icon name="refresh" size={13} /> {state.health.lastSyncAt ? `Last updated ${new Date(state.health.lastSyncAt).toLocaleDateString()}` : 'Not synced yet'}</span>
          <span><Icon name="shield" size={13} /> Stored on this device only</span>
        </div>
      </div>

      {/* data */}
      <div className="card pad">
        <div className="eyebrow no-rule">Data</div>
        <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>Portable by default</h3>
        <p className="small dim" style={{ marginTop: 4 }}>Everything lives in this app’s local storage. Back it up before changing phones or clearing site data.</p>
        <div className="row wrap" style={{ gap: 9, marginTop: 14 }}>
          <button className="btn sm" onClick={download}><Icon name="download" size={14} /> Export JSON</button>
          <button className="btn ghost sm" onClick={() => fileRef.current?.click()}><Icon name="upload" size={14} /> Import backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
          <span className="spacer" />
          <button className="btn danger sm" onClick={() => setResetOpen(true)}>Reset app</button>
        </div>
        <div className="row between" style={{ marginTop: 14 }}>
          <span className="tiny dim">{state.sessions.length} sessions · {state.weights.length} weigh-ins · {state.foods.length} food entries · {(state.water ?? []).length} water logs · {(state.healthDays ?? []).length} health days</span>
          <span className="tiny dim">Storage: localStorage</span>
        </div>
      </div>

      {/* install */}
      <div className="card pad">
        <div className="eyebrow no-rule">Install</div>
        <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 700 }}>One app, four homes</h3>
        <div className="grid two keep" style={{ marginTop: 14 }}>
          <div className="callout info">
            <Icon name="monitor" size={16} />
            <div><b>Web / PWA.</b> Open the hosted page in Chrome or Safari, then use “Install app” or “Add to Home Screen”. Works offline after the first load.</div>
          </div>
          <div className="callout info">
            <Icon name="android" size={16} />
            <div><b>Android.</b> Install the generated <code>.apk</code> (allow installs from this source). Or build it: <code>npm run android:apk</code>.</div>
          </div>
          <div className="callout info">
            <Icon name="apple" size={16} />
            <div><b>iPhone / iPad.</b> Add to Home Screen from Safari for the easiest path. A signed IPA needs an Apple account; an unsigned IPA can be sideloaded with AltStore/Sideloadly and re-signed weekly.</div>
          </div>
          <div className="callout info">
            <Icon name="monitor" size={16} />
            <div><b>Windows / macOS.</b> Use the desktop build from CI (<code>.exe</code>/<code>.msi</code>, <code>.dmg</code>/<code>.app</code>) or run <code>npm run desktop:build</code> on that OS.</div>
          </div>
        </div>
      </div>

      <div className="row between wrap" style={{ gap: 10, paddingBottom: 10 }}>
        <div style={{ maxWidth: '70ch' }}>
          <p className="disclaimer">
            Baseline is an independent educational project, not affiliated with Built With Science or any other brand.
            It is not medical advice, diagnosis or treatment. If you have an injury, are pregnant, or have a history of
            disordered eating, work with a qualified professional.
          </p>
          <p className="tiny dim" style={{ marginTop: 6 }}>
            <a href="./privacy.html" target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Privacy policy</a>
            {' · '}Health data stays on this device unless you choose to send it to an AI provider.
          </p>
        </div>
        <span className="tiny dim">v1.4.0</span>
      </div>

      {resetOpen && (
        <Modal title="Reset this device?" onClose={() => setResetOpen(false)}>
          <p className="small dim">
            This deletes every local account, profile, plan, session, weigh-in, food log, water log,
            health data, custom food, meal template, chat and AI setting on this device. Export a backup first if you might want it back.
            This cannot be undone.
          </p>
          <div className="row wrap" style={{ gap: 10, marginTop: 18 }}>
            <button className="btn ghost" onClick={() => setResetOpen(false)}>Cancel</button>
            <button className="btn" style={{ background: 'var(--danger)' }} onClick={() => {
              setResetOpen(false)
              resetDevice()
            }}>Delete everything</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
