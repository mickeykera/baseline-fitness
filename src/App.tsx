import { useEffect, useState } from 'react'
import {
  checkPassword, loadAccountState, loadAccounts, loadActiveAccountId, loadState,
  makeAccount, normalizeEmail, removeAccountState, saveAccountState, saveAccounts,
  saveActiveAccountId, saveState, streakOf, DEFAULT_STATE,
  type Account, type AppState,
} from './lib'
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
import { Users } from './screens/Users'
import { SignIn } from './screens/SignIn'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'train', label: 'Train', icon: 'train' },
  { id: 'fuel', label: 'Fuel', icon: 'fuel' },
  { id: 'progress', label: 'Progress', icon: 'progress' },
  { id: 'coach', label: 'Coach', icon: 'coach' },
]

const VALID_TABS: Tab[] = ['today', 'train', 'fuel', 'progress', 'coach', 'account', 'settings']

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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (parts[0]?.[0] || '?').toUpperCase() + (parts.length > 1 ? parts[parts.length - 1][0].toUpperCase() : '')
}

export default function App() {
  const [accounts, setAccounts] = useState<Account[]>(() => loadAccounts())
  const [userId, setUserId] = useState<string | null>(() => {
    const id = loadActiveAccountId()
    return id && loadAccounts().some((a) => a.id === id) ? id : null
  })
  const [state, setState] = useState<AppState>(() => (userId ? loadAccountState(userId) : loadState()))
  const [route, setRoute] = useState<Route>(() => {
    const hasAccounts = loadAccounts().length > 0
    const active = loadActiveAccountId()
    if (hasAccounts && !active) return { name: 'app', tab: 'account' }
    const initial = active ? loadAccountState(active) : loadState()
    const fallback: Route = initial.onboarded ? { name: 'app', tab: 'today' } : { name: 'landing' }
    return location.hash ? parseHash(fallback) : fallback
  })

  useEffect(() => {
    if (userId) saveAccountState(userId, state)
    else if (!accounts.length) saveState(state)
  }, [state, userId, accounts.length])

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

  const currentAccount = accounts.find((a) => a.id === userId) ?? null

  const signIn = async (email: string, password: string): Promise<string | null> => {
    const account = accounts.find((a) => a.email === normalizeEmail(email))
    if (!account) return 'No local account uses that email.'
    if (!(await checkPassword(account, password))) return 'That password is not right.'
    const next = loadAccountState(account.id)
    setUserId(account.id)
    saveActiveAccountId(account.id)
    setState(next)
    const fallback: Route = next.onboarded && next.profile && next.plan
      ? { name: 'app', tab: 'today' }
      : { name: 'onboarding' }
    setRoute(fallback)
    history.replaceState(null, '', hashFor(fallback))
    toast(`Signed in as ${account.name}`, 'blue')
    return null
  }

  const signOut = () => {
    saveActiveAccountId(null)
    setUserId(null)
    setState(structuredClone(DEFAULT_STATE))
    history.replaceState(null, '', '#/')
    setRoute({ name: 'app', tab: 'account' })
    toast('Signed out of this device')
  }

  const createAccount = async (name: string, email: string, password: string): Promise<string | null> => {
    if (!name.trim()) return 'Add your name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return 'Enter a valid email address.'
    if (password.length < 6) return 'Use a password with at least 6 characters.'
    if (accounts.some((a) => a.email === normalizeEmail(email))) return 'That email already has a local account.'

    const first = accounts.length === 0
    const account = await makeAccount(name, email, password)
    const nextAccounts = [...accounts, account]
    const initial = first ? state : structuredClone(DEFAULT_STATE)

    saveAccounts(nextAccounts)
    saveAccountState(account.id, initial)
    // The first account inherits the guest profile; drop the unscoped copy so
    // it is not left behind after the account is later removed.
    if (first) saveState(structuredClone(DEFAULT_STATE))
    saveActiveAccountId(account.id)
    setAccounts(nextAccounts)
    setUserId(account.id)
    setState(initial)

    const fallback: Route = initial.onboarded && initial.profile && initial.plan
      ? { name: 'app', tab: 'account' }
      : { name: 'onboarding' }
    setRoute(fallback)
    history.replaceState(null, '', hashFor(fallback))
    toast(first ? 'Local account created' : 'Account created', 'blue')
    return null
  }

  const updateAccount = (name: string, email: string): string | null => {
    if (!currentAccount) return 'Sign in first.'
    if (!name.trim()) return 'Add your name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return 'Enter a valid email address.'
    const normalized = normalizeEmail(email)
    if (accounts.some((a) => a.id !== currentAccount.id && a.email === normalized)) return 'That email already has a local account.'
    const next = accounts.map((a) => (a.id === currentAccount.id ? { ...a, name: name.trim(), email: normalized } : a))
    saveAccounts(next)
    setAccounts(next)
    if (state.profile) update((s) => ({ ...s, profile: s.profile ? { ...s.profile, name: name.trim() } : s.profile }))
    toast('Account updated', 'blue')
    return null
  }

  const removeAccount = (id: string) => {
    const next = accounts.filter((a) => a.id !== id)
    saveAccounts(next)
    removeAccountState(id)
    setAccounts(next)
    if (id === userId) {
      saveActiveAccountId(null)
      setUserId(null)
      setState(structuredClone(DEFAULT_STATE))
      if (!next.length) saveState(structuredClone(DEFAULT_STATE))
      history.replaceState(null, '', '#/')
      setRoute({ name: 'app', tab: 'account' })
    }
    toast('Account removed')
  }

  const ctx = {
    state, update, route, go, toast,
    accounts, currentAccount, createAccount, signIn, signOut, updateAccount, removeAccount,
  }

  let content: React.ReactNode
  if (accounts.length > 0 && !userId) {
    content = <SignIn />
  } else if (!state.onboarded && route.name !== 'landing') {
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
          <button className={`nav-item ${tab === 'account' ? 'active' : ''}`} onClick={() => go({ name: 'app', tab: 'account' })}>
            <Icon name="user" size={19} className="ni" /> Users
          </button>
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
              <button className="avatar-btn" onClick={() => go({ name: 'app', tab: 'account' })} aria-label="Users and accounts">
                {currentAccount ? initials(currentAccount.name) : <Icon name="user" size={16} />}
              </button>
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
            {tab === 'account' && <Users />}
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
