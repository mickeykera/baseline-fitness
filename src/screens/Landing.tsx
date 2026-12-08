import { useApp } from '../store'
import { Icon, Logo } from '../ui'

export function Landing() {
  const { go, state } = useApp()
  const start = () => go(state.onboarded ? { name: 'app', tab: 'today' } : { name: 'onboarding' })

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="wrap inner">
          <Logo />
          <nav className="links" aria-label="Primary">
            <a href="#method">Method</a>
            <a href="#coach">AI coach</a>
            <a href="#platforms">Platforms</a>
            <a href="#faq">FAQ</a>
          </nav>
          <span className="spacer" />
          <button className="btn sm ghost" onClick={() => go(state.onboarded ? { name: 'app', tab: 'today' } : { name: 'onboarding' })}>
            {state.onboarded ? 'Open app' : 'Try the builder'}
          </button>
          <button className="btn sm lime" onClick={start}>
            Start free <Icon name="right" size={15} />
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Personalized training · nutrition · progress</div>
            <h1 style={{ marginTop: 22 }}>
              Train like the<br />
              research <em><span className="hl">actually</span></em><br />
              says.
            </h1>
            <p className="lede">
              Answer a few questions. Get a training split, calorie and protein targets,
              and progressive overload that adapts to what you log. Built on the
              fundamentals that survive meta-analyses — not the trend of the month.
            </p>
            <div className="cta-row">
              <button className="btn lime" onClick={start}>
                Build my plan <Icon name="right" size={16} />
              </button>
              <a className="btn ghost" href="#method">See the method</a>
            </div>
            <div className="hero-note">
              <Icon name="shield" size={14} /> No account. No subscription. Your data stays on your device.
            </div>
          </div>

          <div className="hero-side">
            <div className="protocol">
              <div className="ph"><span>Protocol preview</span><span className="badge lime">Live</span></div>
              <div className="big">4 <small>sessions / week</small></div>
              <div style={{ marginTop: 14 }}>
                <div className="prow"><span>Daily energy</span><b>2,240 kcal</b></div>
                <div className="prow"><span>Protein target</span><b>160 g · 2.0 g/kg</b></div>
                <div className="prow"><span>Split</span><b>Upper / Lower ×2</b></div>
                <div className="prow"><span>Progression</span><b className="plime">Double progression</b></div>
                <div className="prow"><span>Next session</span><b>Lower A · 42 min</b></div>
              </div>
              <div style={{ marginTop: 14, fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(243,240,231,0.4)', fontWeight: 700 }}>
                Generated in under two minutes
              </div>
            </div>
            <p className="hero-note" style={{ marginTop: 14 }}>
              <Icon name="zap" size={13} /> Works offline. AI coach runs on-device or on a free key.
            </p>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((n) => (
            <span key={n} style={{ display: 'flex', gap: 40 }}>
              <span>Progressive overload</span><span>Protein first</span><span>Weekly trend &gt; daily noise</span>
              <span>Full range of motion</span><span>10–20 sets per muscle</span><span>Sleep is a supplement</span>
              <span>Adherence beats perfection</span><span>Progressive overload</span><span>Protein first</span>
              <span>Weekly trend &gt; daily noise</span><span>Full range of motion</span><span>10–20 sets per muscle</span>
            </span>
          ))}
        </div>
      </div>

      <section className="section" id="method">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">The method</div>
            <h2>Everything that moves the needle. Nothing that doesn’t.</h2>
            <p>
              Most fitness apps sell complexity. Baseline starts from the handful of variables
              with real evidence behind them, then makes them specific to you.
            </p>
          </div>
          <div className="feature-grid">
            <div className="feature tint">
              <div className="fi"><Icon name="train" size={19} /></div>
              <h3>Training that progresses</h3>
              <p>
                A split matched to your days and equipment. Compound-led, with rep ranges and a
                double-progression rule: hit the top of the range, add load, repeat.
              </p>
            </div>
            <div className="feature">
              <div className="fi"><Icon name="fork" size={19} /></div>
              <h3>Targets, not guesswork</h3>
              <p>
                Mifflin–St Jeor for resting energy, an activity multiplier for maintenance,
                and protein set by bodyweight and goal. Calories follow the weekly trend.
              </p>
            </div>
            <div className="feature">
              <div className="fi"><Icon name="progress" size={19} /></div>
              <h3>Measure what matters</h3>
              <p>
                Load, reps, bodyweight trend and sessions completed. One screen that tells you
                whether the plan is working — without vanity metrics.
              </p>
            </div>
            <div className="feature dark">
              <div className="fi"><Icon name="coach" size={19} /></div>
              <h3>An AI coach with your context</h3>
              <p>
                It sees your targets, split and recent logs, so answers are about your plan —
                not generic advice. Runs offline by default.
              </p>
            </div>
            <div className="feature">
              <div className="fi"><Icon name="shield" size={19} /></div>
              <h3>Local-first by design</h3>
              <p>
                No sign-up, no server, no tracking pixel. Your profile and logs live in your
                device’s storage. Export them any time.
              </p>
            </div>
            <div className="feature">
              <div className="fi"><Icon name="monitor" size={19} /></div>
              <h3>One codebase, every screen</h3>
              <p>
                Install on Android, iPhone, Windows or Mac. The same plan and logs, whether
                you are in the gym or at a desk.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">How it works</div>
            <h2>Two minutes to a plan you can run for eight weeks.</h2>
          </div>
          <div className="steps">
            <div className="step">
              <h3>Tell us the constraints</h3>
              <p>Goal, experience, days per week, equipment and a few body measurements. No 40-question quiz.</p>
            </div>
            <div className="step">
              <h3>Get the numbers</h3>
              <p>Energy, protein, fibre and a split built from movement patterns — fillable with the kit you actually have.</p>
            </div>
            <div className="step">
              <h3>Log, progress, adjust</h3>
              <p>Check sets as you train. Next time the app tells you what to add. Review the weekly trend and change one thing.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="coach" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="ai-panel">
            <div className="eyebrow" style={{ color: 'rgba(243,240,231,0.55)' }}>The hosting problem, solved</div>
            <h2 style={{ marginTop: 14 }}>The coach runs where the AI is free.</h2>
            <p>
              There is no server bill because there is no server. Baseline runs the coach in
              three ways: a built-in rules engine that always works, an optional local model via
              Ollama, or a free-tier API key you own. No card, no subscription, no middleman.
            </p>
            <div className="ai-grid">
              <div className="ai-opt">
                <div className="t">Built-in <span className="badge lime">Default</span></div>
                <div className="d">Instant, offline answers using your calories, macros and logs. Zero setup.</div>
              </div>
              <div className="ai-opt">
                <div className="t">Free API key <span className="badge line" style={{ color: 'rgba(243,240,231,0.6)', borderColor: 'rgba(243,240,231,0.25)' }}>0$/mo</span></div>
                <div className="d">Gemini, Groq or OpenRouter free tiers. The request goes from your device straight to them.</div>
              </div>
              <div className="ai-opt">
                <div className="t">Local model <span className="badge line" style={{ color: 'rgba(243,240,231,0.6)', borderColor: 'rgba(243,240,231,0.25)' }}>Private</span></div>
                <div className="d">Ollama on your own machine. Nothing leaves the computer, even the question.</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="platforms" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Platforms</div>
            <h2>Install it once. Keep it everywhere.</h2>
            <p>One app, four ways to run it. The web build is the source of truth; the native shells wrap the same code.</p>
          </div>
          <div className="feature-grid four">
            {[
              { icon: 'monitor', t: 'Web', d: 'Install as a PWA in Chrome, Edge or Safari. Works offline.' },
              { icon: 'android', t: 'Android', d: 'APK sideload or install from the browser. No Play Store required.' },
              { icon: 'apple', t: 'iPhone / iPad', d: 'IPA for sideloading, or add to home screen. Built with Capacitor.' },
              { icon: 'monitor', t: 'Windows / Mac', d: 'Native desktop wrapper. Small footprint, same local data.' },
            ].map((p) => (
              <div className="feature" key={p.t} style={{ minHeight: 170 }}>
                <div className="fi"><Icon name={p.icon} size={19} /></div>
                <h3>{p.t}</h3>
                <p>{p.d}</p>
              </div>
            ))}
          </div>
          <div className="callout info" style={{ marginTop: 18 }}>
            <Icon name="info" size={16} />
            <div>
              <b>About the install files.</b> The repo ships a web build, an Android project and a desktop shell.
              Store-ready binaries need a signing key and, for iOS, a Mac with Xcode. The build guide includes the
              exact commands and a free CI path — you do not need paid hosting for any of it.
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Straight answers</div>
            <h2>Questions people actually ask.</h2>
          </div>
          <div className="faq">
            {[
              ['Is Baseline really free?', 'Yes. The plan generator, workout log, nutrition targets and built-in coach work without an account or a server. If you connect a free-tier AI key, that provider’s limits apply — not a Baseline subscription.'],
              ['Where does the AI run?', 'By default, on your device, using a deterministic rules engine that reads your targets and logs. You can optionally point it at a free API key (Gemini, Groq, OpenRouter) or at Ollama running locally. There is no Baseline server in the middle.'],
              ['What do you do with my data?', 'Nothing. It is stored in your browser or app storage. Export it as JSON whenever you like. The only outbound requests are the AI calls you explicitly configure.'],
              ['Do I need a gym?', 'No. Choose bodyweight or home equipment and the same movement patterns are filled with push-ups, goblet squats, dumbbell RDLs and band work.'],
              ['Is this medical advice?', 'No. Baseline is an educational planning tool, not a diagnosis or treatment. If you have an injury, are pregnant, or have a medical condition, work with a qualified clinician.'],
              ['How is this different from Built With Science?', 'Baseline is an independent app in the same evidence-based category. It does not copy their branding, programs, videos or copy. The training principles are public science; the implementation here is original.'],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta">
        <div className="wrap">
          <div className="eyebrow" style={{ justifyContent: 'center' }}>Start where you are</div>
          <h2 style={{ marginTop: 16 }}>The best program is<br />the one you repeat.</h2>
          <p>Two minutes. No account. Keep the data.</p>
          <div className="cta-row">
            <button className="btn lime" onClick={start}>Build my plan <Icon name="right" size={16} /></button>
            <button className="btn ghost" onClick={() => go({ name: 'onboarding' })}>Just explore</button>
          </div>
          <p className="disclaimer" style={{ marginTop: 26, maxWidth: 520, marginInline: 'auto' }}>
            Educational use only. Not medical advice. Always consult a qualified professional before changing your training or diet.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap inner">
          <Logo />
          <small>Independent project · {new Date().getFullYear()} · Built with React, Capacitor and Tauri</small>
        </div>
      </footer>
    </div>
  )
}
