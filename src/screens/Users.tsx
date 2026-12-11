import { useEffect, useState } from 'react'
import { PRO_CONFIG } from '../lib'
import { useApp } from '../store'
import { Icon } from '../ui'

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (parts[0]?.[0] || '?').toUpperCase() + (parts.length > 1 ? parts[parts.length - 1][0].toUpperCase() : '')
}

export function Users() {
  const { accounts, currentAccount, state, createAccount, signIn, signOut, updateAccount, removeAccount, isPro, openUpgrade } = useApp()
  const [name, setName] = useState(currentAccount?.name ?? state.profile?.name ?? '')
  const [email, setEmail] = useState(currentAccount?.email ?? '')
  const [profileError, setProfileError] = useState('')

  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newConfirm, setNewConfirm] = useState('')
  const [addError, setAddError] = useState('')
  const [addBusy, setAddBusy] = useState(false)

  const [switchId, setSwitchId] = useState<string | null>(null)
  const [switchPassword, setSwitchPassword] = useState('')
  const [switchError, setSwitchError] = useState('')
  const [switchBusy, setSwitchBusy] = useState(false)

  useEffect(() => {
    setName(currentAccount?.name ?? state.profile?.name ?? '')
    setEmail(currentAccount?.email ?? '')
    setProfileError('')
  }, [currentAccount?.id, currentAccount?.name, currentAccount?.email, state.profile?.name])

  function saveProfile(e: React.FormEvent) {
    e.preventDefault()
    setProfileError('')
    const problem = updateAccount(name, email)
    if (problem) setProfileError(problem)
  }

  async function addUser(e: React.FormEvent) {
    e.preventDefault()
    setAddError('')
    if (!isPro && accounts.length >= PRO_CONFIG.freeProfiles) {
      setAddError('The free plan includes one local profile. Upgrade to Pro for unlimited profiles.')
      return
    }
    if (newPassword !== newConfirm) { setAddError('The passwords do not match.'); return }
    setAddBusy(true)
    const problem = await createAccount(newName, newEmail, newPassword)
    setAddBusy(false)
    if (problem) { setAddError(problem); return }
    setAdding(false)
    setNewName(''); setNewEmail(''); setNewPassword(''); setNewConfirm('')
  }

  async function switchUser(e: React.FormEvent) {
    e.preventDefault()
    const target = accounts.find((a) => a.id === switchId)
    if (!target) return
    setSwitchError('')
    setSwitchBusy(true)
    const problem = await signIn(target.email, switchPassword)
    setSwitchBusy(false)
    if (problem) { setSwitchError(problem); return }
    setSwitchId(null)
    setSwitchPassword('')
  }

  const otherAccounts = accounts.filter((a) => a.id !== currentAccount?.id)

  return (
    <div>
      <div className="page-head">
        <div style={{ flex: '1 1 520px' }}>
          <div className="eyebrow">Users</div>
          <h1>Your people, your data.</h1>
          <p className="sub">
            Local accounts keep separate training, food and progress logs on this device. No account
            is sent to a server, and no data leaves the device.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn blue" onClick={() => {
            if (!isPro && accounts.length >= PRO_CONFIG.freeProfiles) {
              openUpgrade('Add unlimited profiles with Pro')
              return
            }
            setAdding((v) => !v); setAddError('')
          }}>
            <Icon name="plus" size={16} /> Add user
          </button>
        </div>
      </div>

      <div className="grid two" style={{ alignItems: 'start' }}>
        <div className="card pad">
          {currentAccount ? (
            <>
              <div className="account-hero">
                <span className="avatar-lg">{initials(currentAccount.name)}</span>
                <div>
                  <div className="badge blue">Signed in</div>
                  <h3 style={{ fontFamily: 'var(--display)', fontSize: 26, fontWeight: 400, marginTop: 6 }}>{currentAccount.name}</h3>
                  <div className="tiny dim">{currentAccount.email}</div>
                </div>
              </div>

              <form onSubmit={saveProfile} style={{ marginTop: 18 }}>
                <div className="grid two">
                  <label className="field">
                    <span className="fl">Name</span>
                    <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                  </label>
                  <label className="field">
                    <span className="fl">Email</span>
                    <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  </label>
                </div>
                {profileError && <div className="auth-error" role="alert">{profileError}</div>}
                <div className="row" style={{ marginTop: 4 }}>
                  <button className="btn sm ink" type="submit">Save details</button>
                  <button className="btn sm ghost" type="button" onClick={signOut}>
                    <Icon name="left" size={15} /> Sign out
                  </button>
                </div>
              </form>

              <p className="tiny dim" style={{ marginTop: 14, lineHeight: 1.55 }}>
                <Icon name="lock" size={12} /> Signed in on this device. Export a JSON backup from
                Settings before switching phones or clearing browser data.
              </p>
            </>
          ) : (
            <>
              <div className="account-hero">
                <span className="avatar-lg"><Icon name="user" size={24} /></span>
                <div>
                  <div className="badge line">Guest mode</div>
                  <h3 style={{ fontFamily: 'var(--display)', fontSize: 26, fontWeight: 400, marginTop: 6 }}>Using Baseline without an account</h3>
                  <div className="tiny dim">Your data still stays on this device.</div>
                </div>
              </div>
              <p className="small dim" style={{ marginTop: 14, lineHeight: 1.55 }}>
                Create a local account to protect this profile with a password and add other people
                to the same device. Your current plan and logs move into the first account.
              </p>
            </>
          )}
        </div>

        <div className="card pad">
          <div className="eyebrow no-rule">How local accounts work</div>
          <ul className="account-facts">
            <li><b>Separate data.</b> Each account has its own plan, workouts, food log and progress.</li>
            <li><b>On this device.</b> Passwords are hashed and stored locally. There is no server, sync or password reset.</li>
            <li><b>Free includes one profile.</b> Pro removes the limit and adds the stronger hosted coach.</li>
            <li><b>Back up.</b> Use Settings → Export JSON before clearing browser data or moving to a new device.</li>
          </ul>
          {!isPro && (
            <div className="callout info" style={{ marginTop: 14 }}>
              <Icon name="user" size={16} />
              <div className="tiny">
                You’re using {accounts.length} of {PRO_CONFIG.freeProfiles} free profile{PRO_CONFIG.freeProfiles === 1 ? '' : 's'}.
                {' '}<button className="link-btn" onClick={() => openUpgrade('Add unlimited profiles with Pro')}>Go Pro for unlimited profiles</button>.
              </div>
            </div>
          )}
          <div className="callout" style={{ marginTop: 14 }}>
            <Icon name="shield" size={16} />
            <div className="tiny">
              A local password separates profiles on a shared device; it does not encrypt the browser
              storage. Anyone with access to the device’s developer tools can read the data.
            </div>
          </div>
        </div>
      </div>

      {adding && (
        <div className="card pad" style={{ marginTop: 16 }}>
          <div className="row between" style={{ marginBottom: 6 }}>
            <div>
              <div className="eyebrow no-rule">New local account</div>
              <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 3 }}>
                Add someone to this device
              </h3>
            </div>
            <button className="icon-btn" onClick={() => setAdding(false)} aria-label="Close">
              <Icon name="x" size={16} />
            </button>
          </div>
          <p className="tiny dim" style={{ marginBottom: 12 }}>
            The new account starts with a blank profile and its own onboarding. You can switch back
            with your password.
          </p>
          <form onSubmit={addUser}>
            <div className="grid two">
              <label className="field">
                <span className="fl">Name</span>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} autoComplete="name" required />
              </label>
              <label className="field">
                <span className="fl">Email</span>
                <input className="input" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} autoComplete="email" required />
              </label>
              <label className="field">
                <span className="fl">Password</span>
                <input className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" minLength={6} required />
              </label>
              <label className="field">
                <span className="fl">Confirm password</span>
                <input className="input" type="password" value={newConfirm} onChange={(e) => setNewConfirm(e.target.value)} autoComplete="new-password" minLength={6} required />
              </label>
            </div>
            {addError && <div className="auth-error" role="alert">{addError}</div>}
            <button className="btn blue" type="submit" disabled={addBusy}>
              {addBusy ? 'Creating…' : 'Create account'} {!addBusy && <Icon name="right" size={15} />}
            </button>
          </form>
        </div>
      )}

      {currentAccount && (
        <div className="card pad" style={{ marginTop: 16 }}>
          <div className="row between" style={{ marginBottom: 4 }}>
            <div>
              <div className="eyebrow no-rule">Switch account</div>
              <h3 style={{ fontFamily: 'var(--display)', fontSize: 24, fontWeight: 400, marginTop: 3 }}>
                Other people on this device
              </h3>
            </div>
            <span className="badge line">{accounts.length} account{accounts.length === 1 ? '' : 's'}</span>
          </div>

          {otherAccounts.length === 0 ? (
            <p className="small dim" style={{ marginTop: 8 }}>
              No other accounts yet. Use <b>Add user</b> to create one.
            </p>
          ) : (
            <div className="account-list">
              {otherAccounts.map((a) => (
                <div key={a.id} className="account-row">
                  <span className="avatar-chip">{initials(a.name)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{a.name}</b>
                    <div className="tiny dim" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.email}</div>
                  </div>
                  <button
                    className="btn sm ghost"
                    onClick={() => { setSwitchId(switchId === a.id ? null : a.id); setSwitchPassword(''); setSwitchError('') }}
                  >
                    {switchId === a.id ? 'Cancel' : 'Switch'}
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Remove ${a.name}`}
                    onClick={() => {
                      if (window.confirm(`Remove ${a.name} and delete all of their local data? This cannot be undone.`)) {
                        removeAccount(a.id)
                      }
                    }}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {switchId && (
            <form onSubmit={switchUser} className="switch-form">
              <label className="field" style={{ flex: 1 }}>
                <span className="fl">Password for {accounts.find((a) => a.id === switchId)?.name}</span>
                <input
                  className="input"
                  type="password"
                  value={switchPassword}
                  onChange={(e) => { setSwitchPassword(e.target.value); setSwitchError('') }}
                  autoComplete="current-password"
                  autoFocus
                  required
                />
              </label>
              <button className="btn blue" type="submit" disabled={switchBusy}>
                {switchBusy ? 'Signing in…' : 'Sign in'}
              </button>
              {switchError && <div className="auth-error" role="alert">{switchError}</div>}
            </form>
          )}
        </div>
      )}
    </div>
  )
}
