import { useEffect, useState } from 'react'
import { loadState, saveState, streakOf, type AppState } from './lib'
import { AppCtx, type Route, type Tab } from './store'
import { Icon, Logo, Toaster, toast } from './ui'
import { Landing } from './screens/Landing'
import { Onboarding } from './screens/Onboarding'
import { Today } from './screens/Today'
import { Train } from './screens/Train'
import { Fuel } from './screens/Fuel'
import { Progress } from './screens/Progress'
import { Coach } from './screens/Coach'
import { Settings } from './screens/Settings'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'train', label: 'Train', icon: 'train' },
  { id: 'fuel', label: 'Fuel', icon: 'fuel' },
  { id: 'progress', label: 'Progress', icon: 'progress' },
  { id: 'coach', label: 'Coach', icon: 'coach' },
]

const VALID_TABS: Tab[] = ['today', 'train', 'fuel', 'progress', 'coach', 'settings']

function parseHash(fallback: Route): Route {
  const h = location.hash.replace(/^#\/?/, '')
  if (h.startsWith('app/')) {
    const tab = h.slice(4) as Tab
    if (VALID_TABS.includes(tab)) return { name: 'app', tab }
  }
  if (h === 'start') return { name: 'onboarding' }
  if (h === 'landing') return { name: 'landing' }
  return fallback
}

function hashFor(r: Route): string {
  if (r.name === 'onboarding') return '#/start'
  if (r.name === 'app') return `#/app/${r.tab}`
  return '#/'
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [route, setRoute] = useState<Route>(() => {
    const initial = loadState()
    const fallback: Route = initial.onboarded ? { name: 'app', tab: 'today' } : { name: 'landing' }
    return location.hash ? parseHash(fallback) : fallback
  })

  useEffect(() => { saveState(state) }, [state])

  useEffect(() => {
    const onHash = () => {
      const fallback: Route = state.onboarded ? { name: 'app', tab: 'today' } : { name: 'landing' }
      setRoute(parseHash(fallback))
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [state.onboarded])

  const go = (r: Route) => {
    setRoute(r)
    history.replaceState(null, '', hashFor(r))
    scrollTo(0, 0)
  }

  const update = (u: AppState | ((p: AppState) => AppState)) => {
    setState((prev) => (typeof u === 'function' ? (u as (p: AppState) => AppState)(prev) : u))
  }

  const ctx = { state, update, route, go, toast }

  let content: React.ReactNode
  if (!state.onboarded && route.name !== 'landing') {
    content = <Onboarding />
  } else if (route.name === 'landing') {
    content = <Landing />
  } else if (route.name === 'onboarding' || !state.profile || !state.plan) {
    content = <Onboarding />
  } else {
    const tab = route.name === 'app' ? route.tab : 'today'
    content = (
      <div className="app">
        <aside className="rail">
          <a href="#/" className="brand" onClick={(e) => { e.preventDefault(); go({ name: 'app', tab: 'today' }) }}>
            <Logo />
          </a>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }} aria-label="Main">
            {TABS.map((t) => (
              <button key={t.id} className={`nav-item ${tab === t.id ? 'active' : ''}`} onClick={() => go({ name: 'app', tab: t.id })}>
                <Icon name={t.icon} size={19} className="ni" />
                {t.label}
                {t.id === 'train' && <span className="count">{state.plan!.days.length}</span>}
              </button>
            ))}
          </nav>
          <div style={{ height: 18 }} />
          <button className={`nav-item ${tab === 'settings' ? 'active' : ''}`} onClick={() => go({ name: 'app', tab: 'settings' })}>
            <Icon name="settings" size={19} className="ni" /> Settings
          </button>

          <div className="rail-foot">
            <div className="streak-card">
              <div style={{ fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700 }}>Current streak</div>
              <div className="n">{streakOf(state.sessions)}<span style={{ fontFamily: 'var(--ui)', fontSize: 13, color: 'var(--muted)' }}> days</span></div>
              <div className="tiny dim" style={{ marginTop: 2 }}>{state.sessions.length} sessions logged</div>
            </div>
            <div className={`ai-pill ${state.ai.provider === 'offline' ? 'off' : ''}`}>
              <span className="led" />
              {state.ai.provider === 'offline' ? 'Built-in coach' : state.ai.provider === 'ollama' ? 'Local model' : 'Free AI connected'}
            </div>
          </div>
        </aside>

        <div className="main">
          <div className="topbar">
            <button className="brand" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => go({ name: 'app', tab: 'today' })}>
              <Logo compact />
              <span className="brand-name" style={{ fontSize: 18 }}>Baseline</span>
            </button>
            <div className="row" style={{ gap: 8 }}>
              <span className="badge line" style={{ height: 32 }}>
                <Icon name="flame" size={12} /> {streakOf(state.sessions)}
              </span>
              <button className="icon-btn" onClick={() => go({ name: 'app', tab: 'settings' })} aria-label="Settings">
                <Icon name="settings" size={17} />
              </button>
            </div>
          </div>

          <main className="main-inner">
            {tab === 'today' && <Today />}
            {tab === 'train' && <Train />}
            {tab === 'fuel' && <Fuel />}
            {tab === 'progress' && <Progress />}
            {tab === 'coach' && <Coach />}
            {tab === 'settings' && <Settings />}
          </main>
        </div>

        <nav className="mobile-nav" aria-label="Main">
          {TABS.map((t) => (
            <button key={t.id} className={`mn-item ${tab === t.id ? 'on' : ''}`} onClick={() => go({ name: 'app', tab: t.id })}>
              <Icon name={t.icon} size={21} />
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    )
  }

  return (
    <AppCtx.Provider value={ctx}>
      {content}
      <Toaster />
    </AppCtx.Provider>
  )
}
