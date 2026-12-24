import { PRO_CONFIG, hostedAiReady } from '../lib'
import { useApp } from '../store'
import { Icon, Logo } from '../ui'

const GOALS = [
  {
    tag: 'Fat loss',
    title: 'Keep muscle, lose the noise',
    days: '3–4 days',
    sets: '14–18 sets',
    reps: '8–15 reps',
    body: 'Full-body strength with short rests, plus a step target. The deficit stays moderate so training quality survives.',
  },
  {
    tag: 'Build muscle',
    title: 'More volume where it counts',
    days: '4–5 days',
    sets: '18–22 sets',
    reps: '6–15 reps',
    body: 'Push / pull / legs with compound-led sessions, isolation volume and double progression on every lift.',
  },
  {
    tag: 'Recomposition',
    title: 'Leaner and stronger at once',
    days: '4 days',
    sets: '16–20 sets',
    reps: '8–12 reps',
    body: 'Upper / lower frequency, protein held high, and a small deficit or maintenance calories depending on your trend.',
  },
  {
    tag: 'Strength',
    title: 'Fewer sets. Heavier bar.',
    days: '3–4 days',
    sets: '12–16 sets',
    reps: '3–6 reps',
    body: 'Compound-first sessions with longer rests and lower rep ranges. Accessories support the lift, not the other way round.',
  },
]

const PERSONAS = [
  {
    icon: 'timer',
    title: 'The busy week',
    body: 'Three or four sessions that fit a real calendar. The plan shrinks before it disappears.',
  },
  {
    icon: 'train',
    title: 'The first year',
    body: 'Simple movements, clear progression and no 40-question quiz before your first rep.',
  },
  {
    icon: 'progress',
    title: 'The stalled lifter',
    body: 'A log that shows what actually changed, a coach that reads it, and one variable to adjust at a time.',
  },
]

export function Landing() {
  const { go, state, accounts, isPro, openUpgrade, guest, requestSignIn } = useApp()
  const start = () => go(state.onboarded ? { name: 'app', tab: 'today' } : { name: 'onboarding' })
  const signIn = () => (accounts.length > 0 && guest ? requestSignIn() : go({ name: 'app', tab: 'account' }))

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="wrap inner">
          <a href="#/" className="nav-logo" onClick={(e) => { e.preventDefault(); scrollTo(0, 0) }} aria-label="Baseline home">
            <Logo />
          </a>
          <nav className="links" aria-label="Primary">
            <a href="#method">Method</a>
            <a href="#programs">Programs</a>
            <a href="#food">Food &amp; health</a>
            <a href="#coach">Coach</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <span className="spacer" />
          {accounts.length > 0 && (
            <button className="btn sm ghost hide-sm" onClick={guest || !state.onboarded ? signIn : () => go({ name: 'app', tab: 'today' })}>
              {guest || !state.onboarded ? 'Sign in' : 'Open app'}
            </button>
          )}
          <button className="btn sm blue" onClick={start}>
            Start free <Icon name="right" size={15} />
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Personalized training · nutrition · coaching</div>
            <h1 style={{ marginTop: 22 }}>
              Stop training<br />
              <em><span className="hl">at random.</span></em>
            </h1>
            <p className="lede">
              Answer a few questions. Get a training split, calorie and protein targets, and a coach
              that reads your log before it answers. Built on the fundamentals that survive
              meta-analyses — not the trend of the month.
            </p>
            <div className="cta-row">
              <button className="btn blue" onClick={start}>
                Build my free plan <Icon name="right" size={16} />
              </button>
              <a className="btn ghost" href="#pricing">See what Pro adds</a>
            </div>
            <div className="hero-note">
              <Icon name="shield" size={14} /> Free plan forever · no card · your data stays on your device
            </div>
            <div className="hero-proof">
              <span><b>4</b> goals</span>
              <span><b>1–6</b> training days</span>
              <span><b>3</b> equipment setups</span>
              <span><b>0</b> required accounts</span>
            </div>
          </div>

          <div className="hero-side">
            <div className="protocol">
              <div className="ph"><span>Your plan preview</span><span className="badge blue">Live</span></div>
              <div className="big">4 <small>sessions / week</small></div>
              <div style={{ marginTop: 14 }}>
                <div className="prow"><span>Goal</span><b>Build muscle</b></div>
                <div className="prow"><span>Daily energy</span><b>2,640 kcal</b></div>
                <div className="prow"><span>Protein target</span><b>160 g · 2.0 g/kg</b></div>
                <div className="prow"><span>Split</span><b>Upper / Lower ×2</b></div>
                <div className="prow"><span>Progression</span><b className="pblue">Double progression</b></div>
                <div className="prow"><span>Next session</span><b>Lower A · 42 min</b></div>
              </div>
              <div style={{ marginTop: 14, fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>
                Generated in under two minutes
              </div>
            </div>
            <p className="hero-note" style={{ marginTop: 14 }}>
              <Icon name="zap" size={13} /> Works offline. Hosted AI is optional.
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

      <section className="section" id="problem">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Why plans fail</div>
            <h2>Most programmes are not bad. They are just not yours.</h2>
            <p>
              A PDF cannot see that you only have three days, two dumbbells and a bad shoulder.
              A generic app cannot tell whether the plan is working. Baseline closes both gaps.
            </p>
          </div>
          <div className="feature-grid three">
            <div className="feature tint">
              <div className="fi"><Icon name="user" size={19} /></div>
              <h3>Built around your constraints</h3>
              <p>Goal, experience, days, equipment and activity change the sessions — not just the calorie number.</p>
            </div>
            <div className="feature">
              <div className="fi"><Icon name="progress" size={19} /></div>
              <h3>Progression is the plan</h3>
              <p>Every lift has a rep range and a rule for adding load. You are never guessing what “better” means.</p>
            </div>
            <div className="feature dark">
              <div className="fi"><Icon name="coach" size={19} /></div>
              <h3>Feedback, not another dashboard</h3>
              <p>The coach reads your targets, split and recent sets, then gives one or two changes worth making.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="method" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">The method</div>
            <h2>Everything that moves the needle. Nothing that doesn’t.</h2>
          </div>
          <div className="steps">
            <div className="step">
              <h3>Tell us the constraints</h3>
              <p>Goal, experience, days per week, equipment and a few body measurements. Two minutes, no 40-question quiz.</p>
            </div>
            <div className="step">
              <h3>Get the numbers</h3>
              <p>Energy, protein, fibre and a split built from movement patterns — filled with the kit you actually have.</p>
            </div>
            <div className="step">
              <h3>Log, progress, adjust</h3>
              <p>Check sets as you train. Next time the app tells you what to add. Review the weekly trend and change one thing.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="food" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Food &amp; health</div>
            <h2>Log food fast. Bring your phone’s signals with you.</h2>
            <p>
              Nutrition and recovery are not separate apps. Baseline keeps your meals, movement and sleep
              in one place — local-first, with a usable free food log.
            </p>
          </div>
          <div className="feature-grid three">
            <div className="feature tint">
              <div className="fi"><Icon name="fork" size={19} /></div>
              <h3>Search, scale, scan</h3>
              <p>A built-in library of everyday foods with portions and fibre, custom foods you save once, and barcode lookup for packaged items.</p>
            </div>
            <div className="feature">
              <div className="fi"><Icon name="bookmark" size={19} /></div>
              <h3>Meals that repeat</h3>
              <p>Breakfast to snacks, favourites and recents, meal templates, copy yesterday and a weekly nutrition pattern so logging takes seconds.</p>
            </div>
            <div className="feature dark">
              <div className="fi"><Icon name="heart" size={19} /></div>
              <h3>Health apps on any phone</h3>
              <p>Sync Apple Health and Health Connect in the native apps, or import Apple Health XML, Health Connect, Samsung Health, Fitbit and Garmin files.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="programs" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Programs that actually differ</div>
            <h2>Your goal changes the work, not just the calories.</h2>
            <p>
              Fat loss is not “muscle building with fewer calories”. Each goal gets its own session
              slots, exercise order, set totals and rep ranges. These are example ranges; your plan
              is generated from your inputs.
            </p>
          </div>
          <div className="goal-grid">
            {GOALS.map((g) => (
              <div className="goal-card" key={g.tag}>
                <div className="goal-top">
                  <span className="badge line">{g.tag}</span>
                  <span className="tiny dim">{g.days}</span>
                </div>
                <h3>{g.title}</h3>
                <p>{g.body}</p>
                <div className="goal-meta">
                  <span><b>{g.sets}</b><small>weekly</small></span>
                  <span><b>{g.reps}</b><small>working range</small></span>
                </div>
              </div>
            ))}
          </div>
          <div className="callout info" style={{ marginTop: 18 }}>
            <Icon name="info" size={16} />
            <div>
              <b>Measurements set the targets, not the exercise choice.</b> Height, weight, age and activity
              change calories and protein. Goal, experience, days and equipment change the split and the movements.
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="coach" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="ai-panel">
            <div className="eyebrow" style={{ color: 'rgba(255,255,255,0.55)' }}>Three ways to think</div>
            <h2 style={{ marginTop: 14 }}>A coach that knows the difference between a bad week and a bad plan.</h2>
            <p>
              Baseline AI is included on a daily allowance and runs on a stronger hosted model with Pro.
              If you would rather keep everything local, the on-device coach and your own provider key still work.
            </p>
            <div className="ai-grid">
              <div className="ai-opt">
                <div className="t">Baseline AI <span className="badge blue">Included</span></div>
                <div className="d">Hosted model, full training context, {PRO_CONFIG.freeDailyMessages} free messages a day. Pro raises the limit and the model tier.</div>
              </div>
              <div className="ai-opt">
                <div className="t">On-device <span className="badge line" style={{ color: 'rgba(255,255,255,0.6)', borderColor: 'rgba(255,255,255,0.25)' }}>Private</span></div>
                <div className="d">A rules engine that uses your calories, macros and logs. Instant, offline and free forever.</div>
              </div>
              <div className="ai-opt">
                <div className="t">Your own key <span className="badge line" style={{ color: 'rgba(255,255,255,0.6)', borderColor: 'rgba(255,255,255,0.25)' }}>No cost</span></div>
                <div className="d">Gemini, Groq, OpenRouter or a local Ollama model. The request goes straight from your device.</div>
              </div>
            </div>
          </div>

          <div className="coach-demo">
            <div className="coach-demo-copy">
              <div className="eyebrow">What it sounds like</div>
              <h3>“My bench has been stuck at 80 kg for a month.”</h3>
              <p>
                The answer is not a generic article. It starts from your rep ranges, your weekly
                frequency and the sets you actually completed — then gives a change small enough to run.
              </p>
              <ul className="check-list">
                <li><Icon name="check" size={14} /> Reads your plan and recent logs</li>
                <li><Icon name="check" size={14} /> Stays inside your equipment and days</li>
                <li><Icon name="check" size={14} /> Flags pain and medical red flags</li>
                <li><Icon name="check" size={14} /> Never invents your numbers</li>
              </ul>
            </div>
            <div className="coach-bubble">
              <div className="cb-head"><span className="cb-avatar">B</span><b>Baseline Coach</b><span className="badge blue tiny">Pro model</span></div>
              <div className="cb-msg me">My bench has been stuck at 80 kg for a month. What should I change?</div>
              <div className="cb-msg">Your log shows 3 sets of 6–8 at 80 kg, twice a week, with the last set stopping at 6. That is a frequency and exposure problem, not a strength ceiling.<br /><br />For the next three weeks: keep one heavy day at 4–6 reps and add a second bench day at 6–10 with 2–3 reps in reserve. Add 1–2.5 kg only when every set hits the top of its range. If the bar stalls halfway, add a close-grip press for 2×6–8.</div>
              <div className="cb-foot">Grounded in 14 logged sessions · 4-week trend · your 4-day split</div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="pricing" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Pricing that pays for the AI</div>
            <h2>Free is a complete app. Pro is the coach on call.</h2>
            <p>No paywall on your own data. The free plan keeps the planner, logging, progress and on-device coach forever.</p>
          </div>
          <div className="price-grid">
            <div className="price-card">
              <div className="price-head">
                <div className="pro-plan">Free</div>
                <div className="pro-price"><b>$0</b><span>forever</span></div>
              </div>
              <p className="small dim">For starting and staying consistent.</p>
              <ul className="price-list">
                <li><Icon name="check" size={14} /> Goal-aware plan and full workout log</li>
                <li><Icon name="check" size={14} /> Calorie, macro and fibre targets</li>
                <li><Icon name="check" size={14} /> On-device coach, always available</li>
                <li><Icon name="check" size={14} /> Progress charts and JSON export</li>
                <li><Icon name="check" size={14} /> 1 local profile</li>
                <li><Icon name="check" size={14} /> {PRO_CONFIG.freeDailyMessages} hosted AI messages/day</li>
              </ul>
              <button className="btn ghost full" onClick={start}>Start free</button>
            </div>

            <div className="price-card featured">
              <div className="price-head">
                <div className="pro-plan">Pro</div>
                <span className="badge blue">Most popular</span>
              </div>
              <div className="pro-price"><b>{PRO_CONFIG.monthlyPrice}</b><span>/ month</span></div>
              <p className="small dim">{PRO_CONFIG.annualPrice}/year — {PRO_CONFIG.annualMonthly}/mo. Cancel anytime.</p>
              <ul className="price-list">
                <li><Icon name="check" size={14} /> Everything in Free</li>
                <li><Icon name="check" size={14} /> Stronger hosted model</li>
                <li><Icon name="check" size={14} /> {PRO_CONFIG.proDailyMessages} hosted messages/day</li>
                <li><Icon name="check" size={14} /> Unlimited local profiles</li>
                <li><Icon name="check" size={14} /> Advanced analytics and projections</li>
                <li><Icon name="check" size={14} /> Longer context and priority answers</li>
              </ul>
              {isPro ? (
                <button className="btn blue full" onClick={() => openUpgrade()}>Manage Pro</button>
              ) : (
                <button className="btn blue full" onClick={() => openUpgrade('Upgrade to Baseline Pro')}>
                  Go Pro <Icon name="right" size={15} />
                </button>
              )}
              <p className="tiny dim" style={{ marginTop: 10, textAlign: 'center' }}>
                Billing handled by Lemon Squeezy · license key activates on this device
              </p>
            </div>
          </div>
          {!hostedAiReady() && (
            <p className="tiny dim" style={{ marginTop: 12, textAlign: 'center' }}>
              Hosted AI is not connected in this build yet. The free planner, logs and on-device coach are fully functional.
            </p>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Built for real life</div>
            <h2>Not a six-week challenge. A system you can keep.</h2>
          </div>
          <div className="feature-grid three">
            {PERSONAS.map((p) => (
              <div className="feature" key={p.title}>
                <div className="fi"><Icon name={p.icon} size={19} /></div>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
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
              { icon: 'monitor', t: 'Web', d: 'Install as a PWA in Chrome, Edge or Safari. Works offline after the first load.' },
              { icon: 'android', t: 'Android', d: 'Signed APK for Android 8.0+ with Health Connect. No Play Store required.' },
              { icon: 'apple', t: 'iPhone / iPad', d: 'Apple Health sync in the native build; or add to Home Screen from Safari.' },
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
              ['Is Baseline really free?', 'Yes. The plan generator, workout log, nutrition targets, progress charts and on-device coach work without an account, a card or a server. Pro is optional.'],
              ['What does Pro include?', `The stronger hosted AI model, ${PRO_CONFIG.proDailyMessages} coach messages a day, unlimited local profiles and advanced analytics. Billing is handled by Lemon Squeezy and activates with a license key on your device.`],
              ['How does the AI work?', 'Baseline AI sends a compact training summary to a hosted proxy that calls the model. The free plan includes a daily allowance; Pro uses a stronger model and a higher limit. You can also switch to the on-device rules coach or use your own free API key.'],
              ['What do you do with my data?', 'Training and account data live in local storage on your device. A hosted AI request includes your profile, targets, split and recent logs so the answer is specific. There is no Baseline account, ad tracker or data sale.'],
              ['Do I need a gym?', 'No. Choose bodyweight or home equipment and the same movement patterns are filled with push-ups, goblet squats, dumbbell RDLs and band work.'],
              ['Does it connect to my watch or health app?', 'Yes. The iPhone and Android builds can read Apple Health and Health Connect with your permission. On any platform you can import Apple Health XML, Health Connect/Google Takeout, Samsung Health, Fitbit or Garmin exports, or enter signals manually. Everything is parsed on your device.'],
              ['Is this Built With Science?', 'No. Baseline is an independent app in the same evidence-based category. It does not copy their branding, programmes, videos or copy. The training principles are public science; this implementation is original.'],
              ['Is this medical advice?', 'No. Baseline is an educational planning tool, not a diagnosis or treatment. If you have an injury, are pregnant, or have a medical condition, work with a qualified clinician.'],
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
          <h2 style={{ marginTop: 16 }}>The best programme is<br />the one you repeat.</h2>
          <p>Two minutes. No card. Keep the data.</p>
          <div className="cta-row">
            <button className="btn blue" onClick={start}>Build my free plan <Icon name="right" size={16} /></button>
            <button className="btn ghost" onClick={() => openUpgrade('Upgrade to Baseline Pro')}>Compare Pro</button>
          </div>
          <p className="disclaimer" style={{ marginTop: 26, maxWidth: 520, marginInline: 'auto' }}>
            Educational use only. Not medical advice. Always consult a qualified professional before changing your training or diet.
          </p>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap inner">
          <Logo />
          <div className="footer-links">
            <a href="#method">Method</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
            <a href="./privacy.html">Privacy</a>
            <a href="https://github.com/mickeykera/baseline-fitness" target="_blank" rel="noreferrer">Source <Icon name="external" size={11} /></a>
          </div>
          <small>Independent project · {new Date().getFullYear()} · Built with React, Capacitor and Tauri</small>
        </div>
      </footer>
    </div>
  )
}
