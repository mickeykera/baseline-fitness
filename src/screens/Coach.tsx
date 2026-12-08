import { useEffect, useRef, useState } from 'react'
import { askCoach, PROVIDER_META, type ChatMessage } from '../lib'
import { useApp } from '../store'
import { Icon } from '../ui'

const CHAT_KEY = 'baseline.chat.v1'

const STARTERS = [
  'I’ve plateaued — what should I change?',
  'How much protein do I actually need?',
  'Build me a 25-minute version of today’s session',
  'Is my cardio hurting my gains?',
  'How do I know when to deload?',
]

function initialMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ChatMessage[]
      if (Array.isArray(parsed) && parsed.length) return parsed
    }
  } catch { /* ignore */ }
  return [{
    role: 'assistant',
    content: 'I’m your Baseline coach. I can see your targets, split and recent logs, so ask me something specific — a plateau, a missed week, a meal, or what to do in today’s session.',
  }]
}

export function Coach() {
  const { state, go } = useApp()
  const profile = state.profile!
  const plan = state.plan!
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const meta = PROVIDER_META[state.ai.provider]

  useEffect(() => {
    const ask = sessionStorage.getItem('baseline.ask')
    if (ask) {
      sessionStorage.removeItem('baseline.ask')
      setInput(ask)
      inputRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-60)))
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, thinking])

  async function send(text: string) {
    const content = text.trim()
    if (!content || thinking) return
    setInput('')
    setError(null)
    const next = [...messages, { role: 'user' as const, content }]
    setMessages(next)
    setThinking(true)
    try {
      const reply = await askCoach(next, profile, plan, state.sessions, state.foods, state.ai)
      setMessages((m) => [...m, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setThinking(false)
    }
  }

  function clearChat() {
    setMessages([{
      role: 'assistant',
      content: 'Fresh page. What do you want to figure out?',
    }])
    setError(null)
  }

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="page-head" style={{ marginBottom: 2 }}>
        <div>
          <div className="eyebrow">Coach</div>
          <h1>Ask better questions.</h1>
          <div className="sub">Grounded in your numbers — not a generic chatbot.</div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className={`badge ${state.ai.provider === 'offline' ? 'line' : 'lime'}`}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
            {state.ai.provider === 'offline' ? 'On-device' : meta.name}
          </span>
          <button className="icon-btn" onClick={clearChat} aria-label="Clear chat"><Icon name="refresh" size={16} /></button>
          <button className="icon-btn" onClick={() => go({ name: 'app', tab: 'settings' })} aria-label="Coach settings"><Icon name="settings" size={16} /></button>
        </div>
      </div>

      <div className="chat">
        <div className="chat-head">
          <span style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--ink)', color: 'var(--lime)', display: 'grid', placeItems: 'center' }}>
            <Icon name="coach" size={16} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 650, fontSize: 13 }}>Baseline Coach</div>
            <div className="tiny dim">
              {state.ai.provider === 'offline'
                ? 'Rules engine · works offline · private'
                : `${meta.name} · ${state.ai.model || meta.models[0]} · request goes direct`}
            </div>
          </div>
          <span className="badge line tiny" style={{ fontSize: 9 }}>Not medical advice</span>
        </div>

        <div className="chat-scroll" ref={scrollRef}>
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role === 'user' ? 'me' : ''}`}>
              <span className="avatar">{m.role === 'user' ? (profile.name ? profile.name[0].toUpperCase() : 'Y') : 'B'}</span>
              <div className="bubble">{m.content}</div>
            </div>
          ))}
          {thinking && (
            <div className="msg">
              <span className="avatar">B</span>
              <div className="bubble"><span className="typing"><i /><i /><i /></span></div>
            </div>
          )}
          {error && (
            <div className="callout warn" style={{ alignSelf: 'stretch' }}>
              <Icon name="info" size={16} />
              <div>
                <b>Couldn’t reach the AI.</b> {error}{' '}
                <button className="btn sm ghost" style={{ marginLeft: 6 }} onClick={() => go({ name: 'app', tab: 'settings' })}>Open settings</button>
              </div>
            </div>
          )}
        </div>

        {messages.length <= 2 && !thinking && (
          <div className="suggestions">
            {STARTERS.slice(0, 3).map((s) => (
              <button key={s} className="suggestion" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}

        <div className="chat-input">
          <textarea
            ref={inputRef}
            value={input}
            rows={1}
            placeholder="Ask about training, food, recovery…"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) }
            }}
            aria-label="Message your coach"
          />
          <button className="btn lime" onClick={() => send(input)} disabled={!input.trim() || thinking} aria-label="Send">
            <Icon name="send" size={16} />
          </button>
        </div>
      </div>

      {state.ai.provider === 'offline' && (
        <div className="row between wrap" style={{ gap: 12, padding: '2px 2px 0' }}>
          <p className="tiny dim" style={{ maxWidth: '62ch' }}>
            You are using the built-in coach: deterministic, offline and private. For open-ended conversation, connect a free
            API key or a local Ollama model — no hosting or card required.
          </p>
          <button className="btn sm ghost" onClick={() => go({ name: 'app', tab: 'settings' })}>
            <Icon name="key" size={14} /> Connect free AI
          </button>
        </div>
      )}
    </div>
  )
}
