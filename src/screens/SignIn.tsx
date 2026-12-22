import { useState } from 'react'
import { useApp } from '../store'
import { Icon, Logo, Modal } from '../ui'

export function SignIn() {
  const { accounts, signIn, continueAsGuest, resetDevice } = useApp()
  const [email, setEmail] = useState(accounts[0]?.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const problem = await signIn(email, password)
    setBusy(false)
    if (problem) setError(problem)
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand"><Logo /></div>
        <div className="eyebrow no-rule">Local account</div>
        <h1 className="auth-title">Welcome back.</h1>
        <p className="auth-sub">
          Sign in to keep your training, food and progress separate from anyone else using this device.
        </p>

        <div className="account-pick" aria-label="Accounts on this device">
          {accounts.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`account-pill ${email === a.email ? 'on' : ''}`}
              onClick={() => { setEmail(a.email); setPassword(''); setError('') }}
            >
              <span className="avatar-chip">{a.name.trim().slice(0, 1).toUpperCase()}</span>
              <span className="account-pill-text">
                <b>{a.name}</b>
                <span className="account-pill-email">{a.email}</span>
              </span>
              {email === a.email && <Icon name="check" size={15} />}
            </button>
          ))}
        </div>

        <form onSubmit={submit} style={{ marginTop: 8 }}>
          <label className="field">
            <span className="fl">Email</span>
            <input
              className="input"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError('') }}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="field">
            <span className="fl">Password</span>
            <span className="password-wrap">
              <input
                className="input"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError('') }}
                placeholder="Your password"
                required
              />
              <button type="button" className="password-eye" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                <Icon name={show ? 'x' : 'key'} size={15} />
              </button>
            </span>
          </label>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <button className="btn blue block" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'} {!busy && <Icon name="right" size={15} />}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <button className="btn ghost block" type="button" onClick={continueAsGuest}>
          Continue without an account
        </button>

        <p className="auth-note">
          <Icon name="lock" size={13} /> Accounts are stored on this device only. There is no Baseline
          server and no password reset — forgetting your password means resetting the device.
        </p>

        <button className="link-btn auth-reset" type="button" onClick={() => setResetOpen(true)}>
          Forgot password? Reset this device
        </button>
      </div>

      {resetOpen && (
        <Modal title="Reset this device?" onClose={() => setResetOpen(false)}>
          <p className="small dim">
            This permanently deletes every local account, profile, plan, workout, food entry and
            setting on this device. Export any backups you still need first. It cannot be undone.
          </p>
          <div className="row wrap" style={{ gap: 10, marginTop: 18 }}>
            <button className="btn ghost" onClick={() => setResetOpen(false)}>Cancel</button>
            <button
              className="btn danger"
              style={{ background: 'var(--danger)', color: '#ffffff' }}
              onClick={() => { setResetOpen(false); resetDevice() }}
            >
              Delete everything and reset
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
