import { createContext, useContext } from 'react'
import type { Account, AppState } from './lib'

export type Tab = 'today' | 'train' | 'fuel' | 'health' | 'progress' | 'coach' | 'account' | 'settings'
export type Route = { name: 'landing' } | { name: 'onboarding' } | { name: 'app'; tab: Tab }
export type BillingPlan = 'monthly' | 'annual'

type Updater = AppState | ((prev: AppState) => AppState)

export interface Ctx {
  state: AppState
  update: (u: Updater) => void
  route: Route
  go: (r: Route) => void
  toast: (msg: string, tone?: 'ink' | 'blue') => void
  accounts: Account[]
  currentAccount: Account | null
  createAccount: (name: string, email: string, password: string) => Promise<string | null>
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => void
  updateAccount: (name: string, email: string) => string | null
  removeAccount: (id: string) => void
  isPro: boolean
  guest: boolean
  continueAsGuest: () => void
  requestSignIn: () => void
  resetDevice: () => void
  changePassword: (current: string, next: string) => Promise<string | null>
  upgradeReason: string
  openUpgrade: (reason?: string) => void
  closeUpgrade: () => void
  startCheckout: (plan: BillingPlan) => void
  activateLicense: (key: string) => Promise<string | null>
  refreshLicense: () => Promise<string | null>
  clearLicense: () => void
}

export const AppCtx = createContext<Ctx | null>(null)

export function useApp(): Ctx {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp outside provider')
  return ctx
}
