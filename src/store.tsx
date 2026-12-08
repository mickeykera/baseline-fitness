import { createContext, useContext } from 'react'
import type { AppState } from './lib'

export type Tab = 'today' | 'train' | 'fuel' | 'progress' | 'coach' | 'settings'
export type Route = { name: 'landing' } | { name: 'onboarding' } | { name: 'app'; tab: Tab }

type Updater = AppState | ((prev: AppState) => AppState)

export interface Ctx {
  state: AppState
  update: (u: Updater) => void
  route: Route
  go: (r: Route) => void
  toast: (msg: string, tone?: 'ink' | 'lime') => void
}

export const AppCtx = createContext<Ctx | null>(null)

export function useApp(): Ctx {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp outside provider')
  return ctx
}
