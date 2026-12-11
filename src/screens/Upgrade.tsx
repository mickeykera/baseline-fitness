import { useState } from 'react'
import {
  PRO_CONFIG, checkoutReady, hostedAiReady,
} from '../lib'
import { useApp } from '../store'
import { Icon, Modal } from '../ui'

const FREE_FEATURES = [
  'Goal-aware training plan',
  'Workout, food and weigh-in logging',
  'On-device coach, always free',
  'Progress charts and JSON export',
  '1 local profile',
]

const PRO_FEATURES = [
  'Baseline AI — stronger hosted model',
  `${PRO_CONFIG.proDailyMessages} coach messages a day`,
  'Unlimited local profiles',
  'Advanced analytics and projections',
  'Priority answers and longer context',
]

export function Upgrade() {
  const {
    state, isPro, upgradeReason, closeUpgrade, startCheckout, activateLicense, refreshLicense, clearLicense,
  } = useApp()
  const [key, setKey] = useState(state.subscription.licenseKey)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const problem = await activateLicense(key)
    setBusy(false)
    if (problem) { setError(problem); return }
    closeUpgrade()
  }

  async function refresh() {
    setRefreshing(true)
    const problem = await refreshLicense()
    setRefreshing(false)
    if (problem) setError(problem)
  }

  if (isPro) {
    const sub = state.subscription
    return (
      <Modal title="Baseline Pro" onClose={closeUpgrade} wide>
        <div className="pro-active">
          <span className="pro-check"><Icon name="check" size={22} /></span>
          <div>
            <div className="badge blue">Active on this device</div>
            <h4 style={{ marginTop: 10 }}>Pro is unlocked</h4>
            <p className="small dim" style={{ marginTop: 4 }}>
              {sub.variant || 'Baseline Pro'} · {sub.customerEmail || 'license key saved'}
              {sub.expiresAt ? ` · renews ${new Date(sub.expiresAt).toLocaleDateString()}` : ''}
            </p>
            {sub.status === 'offline' && (
              <p className="tiny dim" style={{ marginTop: 6 }}>
                Offline check — Pro stays active for up to 14 days without a connection.
              </p>
            )}
          </div>
        </div>

        <div className="pro-feature-list" style={{ marginTop: 18 }}>
          {PRO_FEATURES.map((f) => (
            <div key={f}><Icon name="check" size={14} /> {f}</div>
          ))}
        </div>

        <div className="row wrap" style={{ gap: 10, marginTop: 20 }}>
          <button className="btn sm" onClick={refresh} disabled={refreshing}>
            {refreshing ? 'Checking…' : 'Refresh license'}
          </button>
          <a className="btn sm ghost" href="https://app.lemonsqueezy.com/my-orders" target="_blank" rel="noreferrer">
            Manage billing <Icon name="external" size={14} />
          </a>
          <button className="btn sm ghost" onClick={() => { clearLicense(); closeUpgrade() }}>
            Remove from device
          </button>
        </div>
        <p className="tiny dim" style={{ marginTop: 14, lineHeight: 1.55 }}>
          Removing the license only clears it from this device. Cancel or change payment from your Lemon Squeezy receipt.
        </p>
      </Modal>
    )
  }

  return (
    <Modal title={upgradeReason || 'Go further with Pro'} onClose={closeUpgrade} wide>
      <p className="small dim" style={{ marginTop: -6 }}>
        The free app stays free. Pro funds the hosted coach and adds the tools a serious block needs.
      </p>

      <div className="pro-grid">
        <div className="pro-card">
          <div className="pro-plan">Free</div>
          <div className="pro-price"><b>$0</b><span>forever</span></div>
          <div className="pro-feature-list">
            {FREE_FEATURES.map((f) => (
              <div key={f}><Icon name="check" size={14} /> {f}</div>
            ))}
          </div>
          <button className="btn ghost full" onClick={closeUpgrade}>Keep using Free</button>
        </div>

        <div className="pro-card featured">
          <div className="row between">
            <div className="pro-plan">Pro</div>
            <span className="badge blue tiny">Cancel anytime</span>
          </div>
          <div className="pro-price"><b>{PRO_CONFIG.monthlyPrice}</b><span>/ month</span></div>
          <div className="pro-feature-list">
            {PRO_FEATURES.map((f) => (
              <div key={f}><Icon name="check" size={14} /> {f}</div>
            ))}
          </div>
          <button className="btn blue full" onClick={() => startCheckout('monthly')}>
            Start monthly <Icon name="right" size={15} />
          </button>
          <button className="pro-annual" onClick={() => startCheckout('annual')}>
            or {PRO_CONFIG.annualPrice}/year — {PRO_CONFIG.annualMonthly}/mo
          </button>
          {!checkoutReady() && (
            <p className="tiny dim" style={{ marginTop: 10 }}>
              Checkout is not configured in this build. Add your Lemon Squeezy checkout URLs to enable it —
              existing licenses can still be activated below.
            </p>
          )}
        </div>
      </div>

      <div className="pro-license">
        <div>
          <div className="eyebrow no-rule">Already subscribed?</div>
          <p className="tiny dim" style={{ marginTop: 6 }}>
            Paste the license key from your Lemon Squeezy email to unlock Pro on this device.
          </p>
        </div>
        <form onSubmit={submit} className="pro-license-form">
          <input
            className="input"
            value={key}
            onChange={(e) => { setKey(e.target.value); setError('') }}
            placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
            autoComplete="off"
            spellCheck={false}
            aria-label="License key"
          />
          <button className="btn" type="submit" disabled={busy || !key.trim()}>
            {busy ? 'Checking…' : 'Activate'}
          </button>
        </form>
        {error && <div className="auth-error" role="alert">{error}</div>}
      </div>

      <div className="pro-foot">
        <span><Icon name="lock" size={13} /> Your training data stays on this device.</span>
        <span><Icon name="refresh" size={13} /> Cancel anytime from your receipt.</span>
        {!hostedAiReady() && (
          <span><Icon name="info" size={13} /> Hosted AI is not connected in this build yet.</span>
        )}
      </div>

      {state.subscription.licenseKey && (
        <button className="btn sm ghost" style={{ marginTop: 12 }} onClick={() => { void refresh(); }}>
          Re-check my saved license
        </button>
      )}
    </Modal>
  )
}
