import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  checkPassword, loadAccountState, loadAccounts, loadActiveAccountId, loadState,
  makeAccount, normalizeEmail, removeAccountState, saveAccountState, saveAccounts,
  saveActiveAccountId, saveState, streakOf, DEFAULT_STATE,
  subscriptionIsPro, validateLicenseKey, checkoutUrl, checkoutReady, DEFAULT_SUBSCRIPTION,
  withDeviceSubscription, saveDeviceSubscription, PRO_CONFIG, resetAccountPassword,
  type Account, type AppState,
} from './lib'
import { AppCtx, type BillingPlan, type Route, type Tab } from './store'
import { Icon, Logo, Toaster, toast } from './ui'
import { Landing } from './screens/Landing'

// Each screen loads on its own, so a first visit on a slow phone stays small.
const Onboarding = lazy(() => import('./screens/Onboarding').then((m) => ({ default: m.Onboarding })))
const Today = lazy(() => import('./screens/Today').then((m) => ({ default: m.Today })))
const Train = lazy(() => import('./screens/Train').then((m) => ({ default: m.Train })))
const Fuel = lazy(() => import('./screens/Fuel').then((m) => ({ default: m.Fuel })))
const Health = lazy(() => import('./screens/Health').then((m) => ({ default: m.Health })))
const Progress = lazy(() => import('./screens/Progress').then((m) => ({ default: m.Progress })))
const Coach = lazy(() => import('./screens/Coach').then((m) => ({ default: m.Coach })))
const Settings = lazy(() => import('./screens/Settings').then((m) => ({ default: m.Settings })))
const Users = lazy(() => import('./screens/Users').then((m) => ({ default: m.Users })))
const SignIn = lazy(() => import('./screens/SignIn').then((m) => ({ default: m.SignIn })))
const Upgrade = lazy(() => import('./screens/Upgrade').then((m) => ({ default: m.Upgrade })))

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'train', label: 'Train', icon: 'train' },
  { id: 'fuel', label: 'Food', icon: 'fuel' },
  { id: 'health', label: 'Health', icon: 'heart' },
  { id: 'progress', label: 'Progress', icon: 'progress' },
  { id: 'coach', label: 'Coach', icon: 'coach' },
]

const VALID_TABS: Tab[] = ['today', 'train', 'fuel', 'health', 'progress', 'coach', 'account', 'settings']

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
  const [state, setState] = useState<AppState>(() => withDeviceSubscription(userId ? loadAccountState(userId) : loadState()))
  const [guest, setGuest] = useState(false)
  const [route, setRoute] = useState<Route>(() => {
    const hasAccounts = loadAccounts().length > 0
    const active = loadActiveAccountId()
    if (hasAccounts && !active) return { name: 'app', tab: 'account' }
    const initial = withDeviceSubscription(active ? loadAccountState(active) : loadState())
    const fallback: Route = initial.onboarded ? { name: 'app', tab: 'today' } : { name: 'landing' }
    return location.hash ? parseHash(fallback) : fallback
  })

  useEffect(() => {
    if (userId) saveAccountState(userId, state)
    else saveState(state)
  }, [state, userId])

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
    const next = withDeviceSubscription(loadAccountState(account.id))
    setGuest(false)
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
    setGuest(false)
    setUserId(null)
    setState(withDeviceSubscription(loadState()))
    history.replaceState(null, '', '#/')
    setRoute({ name: 'landing' })
    toast('Signed out of this device')
  }

  const createAccount = async (name: string, email: string, password: string): Promise<string | null> => {
    if (!name.trim()) return 'Add your name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return 'Enter a valid email address.'
    if (password.length < 6) return 'Use a password with at least 6 characters.'
    if (accounts.some((a) => a.email === normalizeEmail(email))) return 'That email already has a local account.'
    if (!subscriptionIsPro(state.subscription) && accounts.length >= PRO_CONFIG.freeProfiles) {
      return 'The free plan includes one local profile. Upgrade to Pro for unlimited profiles.'
    }

    // A guest creating their first local account inherits their current plan
    // and logs, even if other accounts already exist on the device.
    const inheritGuest = !userId
    const account = await makeAccount(name, email, password)
    const nextAccounts = [...accounts, account]
    const initial = withDeviceSubscription(inheritGuest ? state : structuredClone(DEFAULT_STATE))

    saveAccounts(nextAccounts)
    saveAccountState(account.id, initial)
    // Drop the unscoped copy once it has moved into the new account.
    if (inheritGuest) saveState(structuredClone(DEFAULT_STATE))
    saveActiveAccountId(account.id)
    setGuest(false)
    setAccounts(nextAccounts)
    setUserId(account.id)
    setState(initial)

    const fallback: Route = initial.onboarded && initial.profile && initial.plan
      ? { name: 'app', tab: 'account' }
      : { name: 'onboarding' }
    setRoute(fallback)
    history.replaceState(null, '', hashFor(fallback))
    toast(accounts.length === 0 ? 'Local account created' : 'Account created', 'blue')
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
      setGuest(false)
      setUserId(null)
      setState(withDeviceSubscription(loadState()))
      if (!next.length) saveState(structuredClone(DEFAULT_STATE))
      history.replaceState(null, '', '#/')
      setRoute({ name: 'landing' })
    }
    toast('Account removed')
  }

  const continueAsGuest = () => {
    setGuest(true)
    history.replaceState(null, '', '#/')
    setRoute({ name: 'landing' })
  }

  const requestSignIn = () => {
    setGuest(false)
    setRoute({ name: 'landing' })
  }

  const resetDevice = () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('baseline.'))
        .forEach((k) => localStorage.removeItem(k))
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith('baseline.'))
        .forEach((k) => sessionStorage.removeItem(k))
    } catch { /* ignore */ }
    setAccounts([])
    setUserId(null)
    setGuest(false)
    setState(structuredClone(DEFAULT_STATE))
    history.replaceState(null, '', '#/')
    setRoute({ name: 'landing' })
    toast('This device has been reset')
  }

  const changePassword = async (current: string, next: string): Promise<string | null> => {
    if (!currentAccount) return 'Sign in first.'
    if (!current) return 'Enter your current password.'
    if (!(await checkPassword(currentAccount, current))) return 'Your current password is not right.'
    if (next.length < 6) return 'Use a new password with at least 6 characters.'
    const updated = await resetAccountPassword(currentAccount, next)
    const nextAccounts = accounts.map((a) => (a.id === updated.id ? updated : a))
    saveAccounts(nextAccounts)
    setAccounts(nextAccounts)
    toast('Password changed', 'blue')
    return null
  }

  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [upgradeReason, setUpgradeReason] = useState('')
  const licenceChecked = useRef(false)
  const isPro = subscriptionIsPro(state.subscription)

  const openUpgrade = (reason = '') => {
    setUpgradeReason(reason)
    setUpgradeOpen(true)
  }
  const closeUpgrade = () => setUpgradeOpen(false)

  const startCheckout = (plan: BillingPlan) => {
    if (!checkoutReady()) {
      toast('Checkout is not configured in this build yet.')
      return
    }
    const url = checkoutUrl(plan)
    if (!url) {
      toast(`The ${plan} checkout link is missing.`)
      return
    }
    const opened = window.open(url, '_blank', 'noopener,noreferrer')
    if (!opened) location.href = url
  }

  const activateLicense = async (raw: string): Promise<string | null> => {
    const key = raw.trim()
    if (!key) return 'Paste the license key from your purchase email.'
    try {
      const result = await validateLicenseKey(key)
      if (!result.valid) return result.error || 'That license is not active. Check the key in your purchase email.'
      const now = new Date().toISOString()
      const nextSub = {
        tier: 'pro' as const,
        licenseKey: key,
        status: 'active' as const,
        variant: result.variant,
        customerEmail: result.customerEmail,
        activatedAt: state.subscription.activatedAt || now,
        expiresAt: result.expiresAt,
        lastCheckedAt: now,
      }
      saveDeviceSubscription(nextSub)
      update((s) => ({ ...s, subscription: nextSub }))
      toast('Pro unlocked on this device', 'blue')
      return null
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not validate that key.'
      return msg.includes('Failed to fetch') || msg.includes('NetworkError')
        ? 'Could not reach the license server. Check your connection and try again.'
        : msg
    }
  }

  const refreshLicense = async (): Promise<string | null> => {
    const key = state.subscription.licenseKey
    if (!key) return 'No license key saved on this device.'
    try {
      const result = await validateLicenseKey(key)
      if (!result.valid) {
        const nextSub = {
          ...state.subscription,
          tier: 'free' as const,
          status: result.status === 'expired' ? 'expired' as const : 'inactive' as const,
          expiresAt: result.expiresAt,
          lastCheckedAt: new Date().toISOString(),
        }
        saveDeviceSubscription(nextSub)
        update((s) => ({ ...s, subscription: nextSub }))
        return result.error || 'That license is no longer active.'
      }
      const nextSub = {
        ...state.subscription,
        tier: 'pro' as const,
        status: 'active' as const,
        variant: result.variant || state.subscription.variant,
        customerEmail: result.customerEmail || state.subscription.customerEmail,
        expiresAt: result.expiresAt,
        lastCheckedAt: new Date().toISOString(),
      }
      saveDeviceSubscription(nextSub)
      update((s) => ({ ...s, subscription: nextSub }))
      toast('Pro license is active', 'blue')
      return null
    } catch {
      const nextSub = {
        ...state.subscription,
        status: 'offline' as const,
        lastCheckedAt: new Date().toISOString(),
      }
      saveDeviceSubscription(nextSub)
      update((s) => ({ ...s, subscription: nextSub }))
      toast('Could not reach the license server — Pro stays active for 14 days', 'blue')
      return null
    }
  }

  const clearLicense = () => {
    const nextSub = structuredClone(DEFAULT_SUBSCRIPTION)
    saveDeviceSubscription(nextSub)
    update((s) => ({ ...s, subscription: nextSub }))
    toast('License removed from this device')
  }

  useEffect(() => {
    if (licenceChecked.current) return
    licenceChecked.current = true
    const fromHash = location.hash.includes('?') ? new URLSearchParams(location.hash.split('?')[1]).get('license_key') : null
    const key = new URLSearchParams(location.search).get('license_key') || fromHash
    if (!key) return
    void activateLicense(key).then((problem) => {
      if (problem) toast(problem)
    })
    const clean = location.pathname + location.hash.replace(/\?.*$/, '')
    history.replaceState(null, '', clean || '#/')
  }, [])

  const ctx = {
    state, update, route, go, toast,
    accounts, currentAccount, createAccount, signIn, signOut, updateAccount, removeAccount,
    isPro, guest, continueAsGuest, requestSignIn, resetDevice, changePassword,
    upgradeReason, openUpgrade, closeUpgrade, startCheckout, activateLicense, refreshLicense, clearLicense,
  }

  let content: React.ReactNode
  if (accounts.length > 0 && !userId && !guest) {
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
              <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} className={`nav-item ${tab === t.id ? 'active' : ''}`} onClick={() => go({ name: 'app', tab: t.id })}>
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
            {isPro ? (
              <div className="rail-pro on">
                <span className="badge blue tiny" style={{ fontSize: 12 }}>PRO</span>
                <b>Baseline Pro</b>
                <span className="tiny dim">Hosted AI + unlimited profiles</span>
              </div>
            ) : (
              <button className="rail-pro" onClick={() => openUpgrade()}>
                <span className="badge tiny" style={{ fontSize: 12 }}>PRO</span>
                <b>Unlock Baseline Pro</b>
                <span className="tiny dim">Stronger AI · more profiles</span>
                <Icon name="right" size={13} />
              </button>
            )}
            <div className="streak-card">
              <div className="small dim">Current streak</div>
              <div className="n">{streakOf(state.sessions)}<span style={{ fontFamily: 'var(--ui)', fontSize: 13, color: 'var(--muted)' }}> days</span></div>
              <div className="tiny dim" style={{ marginTop: 2 }}>{state.sessions.length} sessions logged</div>
            </div>
            <div className={`ai-pill ${state.ai.provider === 'offline' ? 'off' : ''}`}>
              <span className="led" />
              {state.ai.provider === 'baseline' ? 'Baseline AI' : state.ai.provider === 'offline' ? 'Built-in coach' : state.ai.provider === 'ollama' ? 'Local model' : 'Own AI key'}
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
            <Suspense fallback={<p className="loading" role="status">Loading…</p>}>
            {tab === 'today' && <Today />}
            {tab === 'train' && <Train />}
            {tab === 'fuel' && <Fuel />}
            {tab === 'health' && <Health />}
            {tab === 'progress' && <Progress />}
            {tab === 'coach' && <Coach key={currentAccount?.id ?? 'guest'} />}
            {tab === 'account' && <Users />}
            {tab === 'settings' && <Settings />}
            </Suspense>
          </main>
        </div>

        <nav className="mobile-nav" aria-label="Main">
          {TABS.map((t) => (
            <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} className={`mn-item ${tab === t.id ? 'on' : ''}`} onClick={() => go({ name: 'app', tab: t.id })}>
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
      <Suspense fallback={<p className="loading" role="status">Loading…</p>}>{content}</Suspense>
      <Toaster />
      <Suspense fallback={null}>{upgradeOpen && <Upgrade />}</Suspense>
    </AppCtx.Provider>
  )
}
