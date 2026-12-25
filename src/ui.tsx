import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from 'react'

/* ------------------------------------------------------------------ icons */

const PATHS: Record<string, ReactNode> = {
  today: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M9.5 19.5v-5h5v5" /></>,
  train: <><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" /></>,
  fuel: <><path d="M12 21c4 0 7-2.9 7-7 0-3-2-5.6-3.5-7.5C14 4.8 13 3 13 3s-.2 2.3-1.6 4C9.9 9 8 10.6 8 14c0 1 .3 2 .9 2.8" /><path d="M12 21c-2.2 0-4-1.8-4-4 0-1.6 1-2.8 2-3.8" /></>,
  progress: <><path d="M4 19V5M4 19h16" /><path d="m7 15 4-5 3 2 5-7" /></>,
  coach: <><path d="M12 3 13.8 8.2 19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z" /><path d="m18 15 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8Z" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.7 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.7a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.3 9v.09a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51.88Z" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  check: <path d="m5 13 4.5 4.5L19 7" />,
  x: <><path d="M6 6l12 12M18 6 6 18" /></>,
  right: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  left: <><path d="M19 12H5M11 18l-6-6 6-6" /></>,
  timer: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2M9 2h6" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
  download: <><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></>,
  upload: <><path d="M12 21V9M7 14l5-5 5 5M5 3h14" /></>,
  shield: <><path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6Z" /><path d="m9 12 2 2 4-4" /></>,
  zap: <path d="M13 2 4 14h7l-1 8 9-12h-7Z" />,
  walk: <><circle cx="13" cy="4" r="2" /><path d="m9 21 2.5-5 3.5-2-1-4-3 2-2-1M15 13l2 3 3 1M11 12l-2 4" /></>,
  fork: <><path d="M7 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M9 12v9M16 3c-1.5 1-2 2.5-2 5s.5 4 2 5v8" /></>,
  moon: <path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10Z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  apple: <><path d="M16.5 12.5c0-2.2 1.8-3.2 1.9-3.3-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.6.8-3.3.8-.7 0-1.8-.8-3-.8-1.6 0-3 1-3.8 2.5-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.8-1.1-2.8-4.3Z" /><path d="M14.5 5.5c.6-.8 1.1-1.9 1-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3Z" /></>,
  android: <><path d="M5 15a7 7 0 0 1 14 0" /><path d="M5 15h14v2a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z" /><path d="m8 8-1.5-2M16 8l1.5-2" /><path d="M9.5 12h.01M14.5 12h.01" /></>,
  monitor: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M6.5 8a7 7 0 0 1 11.7-1L20 9M4 15l1.8 2a7 7 0 0 0 11.7-1" /></>,
  send: <path d="m4 12 16-8-6 16-2.5-6.5Z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" /></>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M14 9l2 2" /></>,
  external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M19 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h6" /></>,
  flame: <path d="M12 22c4 0 6.5-2.7 6.5-6.2 0-2.7-1.6-4.7-3-6.3C14 7.7 13 5.5 13 2c-2.5 2-5 5.3-5 8.3 0 1.1.3 2 .8 2.8C7 13 6 14.6 6 16.5 6 19.7 8.6 22 12 22Z" />,
  scale: <><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M8 9a4 4 0 0 1 8 0M12 13v3" /></>,
  heart: <path d="M20.8 5.6a5.1 5.1 0 0 0-7.2 0L12 7.2l-1.6-1.6a5.1 5.1 0 0 0-7.2 7.2L12 21l8.8-8.2a5.1 5.1 0 0 0 0-7.2Z" />,
  activity: <><path d="M3 12h4l2.5-6 5 12 2.5-6h4" /></>,
  drop: <path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11Z" />,
  scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M7 12h10" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  camera: <><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  bookmark: <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1Z" />,
  minus: <path d="M5 12h14" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  edit: <><path d="M4 20h4l11-11-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>,
  wheat: <><path d="M12 21V9M12 9c-2 0-3.5-1.5-3.5-3.5C10.5 5.5 12 7 12 9Zm0 0c2 0 3.5-1.5 3.5-3.5C13.5 5.5 12 7 12 9Zm0 4c-2 0-3.5-1.5-3.5-3.5M12 13c2 0 3.5-1.5 3.5-3.5M12 17c-2 0-3.5-1.5-3.5-3.5M12 17c2 0 3.5-1.5 3.5-3.5" /></>,
}

export function Icon({ name, size = 18, className = '', stroke = 1.75 }: { name: string; size?: number; className?: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {PATHS[name] ?? PATHS.info}
    </svg>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand" style={{ padding: 0 }}>
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      {!compact && <span className="brand-name">Baseline</span>}
    </span>
  )
}

/* ------------------------------------------------------------------ toast */

type ToastItem = { id: number; msg: string; tone: 'ink' | 'blue' }
let toastListener: ((t: ToastItem) => void) | null = null
let toastId = 0
export function toast(msg: string, tone: 'ink' | 'blue' = 'ink') {
  toastListener?.({ id: ++toastId, msg, tone })
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([])
  useEffect(() => {
    toastListener = (t) => {
      setItems((prev) => [...prev, t])
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), 4000)
    }
    return () => { toastListener = null }
  }, [])
  return (
    <div className="toast-wrap" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.tone === 'blue' ? 'blue' : ''}`}>
          <Icon name="check" size={15} /> {t.msg}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ ring */

export function Ring({ value, max, size = 132, stroke = 9, color = 'var(--ink)', track = 'var(--paper-2)', children }: {
  value: number; max: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div className="macro-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${c * pct} ${c}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s cubic-bezier(0.2,0.8,0.2,1)' }} />
      </svg>
      <div className="center">{children}</div>
    </div>
  )
}

export function MacroBar({ label, value, max, unit = 'g', color = 'var(--ink)', digits = 0 }: {
  label: string; value: number; max: number; unit?: string; color?: string; digits?: number
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  const show = (n: number) => (digits > 0 ? n.toFixed(digits) : String(Math.round(n)))
  return (
    <div className="macro-bar">
      <div className="top">
        <b>{label}</b>
        <span>{show(value)} / {show(max)} {unit}</span>
      </div>
      <div className="meter"><i style={{ width: `${pct}%`, background: color }} /></div>
    </div>
  )
}

/* ------------------------------------------------------------------ modal */

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  // Read during render: an autofocused field inside would already have taken over.
  const [before] = useState(() => document.activeElement as HTMLElement | null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) box.current?.focus()
    const fn = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { close.current(); return }
      if (e.key !== 'Tab' || !box.current) return
      // Keep keyboard focus inside the dialog.
      const items = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select, textarea, summary')]
        .filter((el) => el.offsetParent)
      const first = items[0], last = items[items.length - 1]
      const at = document.activeElement
      if (e.shiftKey && (at === first || at === box.current)) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first?.focus() }
    }
    window.addEventListener('keydown', fn)
    return () => { window.removeEventListener('keydown', fn); before?.focus() }
  }, [])
  return (
    <div className="scrim" onClick={onClose} role="presentation">
      <div ref={box} tabIndex={-1} className="modal" style={wide ? { width: 'min(680px, 100%)' } : undefined} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between" style={{ marginBottom: 18 }}>
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" size={17} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ misc */

export function Stat({ k, v, d, unit }: { k: string; v: string | number; d?: string; unit?: string }) {
  return (
    <div className="stat">
      <div className="k">{k}</div>
      <div className="v">{v}{unit && <small>{unit}</small>}</div>
      {d && <div className="d">{d}</div>}
    </div>
  )
}

export function Empty({ icon = 'info', title, text }: { icon?: string; title: string; text: string }) {
  return (
    <div className="empty">
      <div className="eicon"><Icon name={icon} /></div>
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  )
}

/** Ties the label to a single control, or names a group of buttons. */
function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  if (isValidElement<{ id?: string }>(children) && ['input', 'select', 'textarea'].includes(String(children.type))) {
    return <><label htmlFor={children.props.id ?? id}>{label}</label>{cloneElement(children, { id: children.props.id ?? id })}</>
  }
  return <><span className="fl" id={id}>{label}</span><div role="group" aria-labelledby={id}>{children}</div></>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="field">
      <FieldLabel label={label}>{children}</FieldLabel>
      {hint && <span className="tiny dim">{hint}</span>}
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)} aria-pressed={on} aria-label={label} />
  )
}
