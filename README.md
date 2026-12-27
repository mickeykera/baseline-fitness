# Baseline

**Live app:** <https://mickeykera.github.io/baseline-fitness/>
**Downloads:** <https://github.com/mickeykera/baseline-fitness/releases/latest>

An original, evidence-based fitness app — web, Android, iOS and desktop — with a hosted coach
on a free daily allowance, an **on-device coach that always works offline**, and optional
support for your own AI key.

> Baseline is an independent project in the “science-based training” category. It is **not**
> affiliated with Built With Science and does not copy their programs, branding, videos or
> copy. The training principles are public exercise science; this implementation is original.

---

## What it does

- **Onboarding** — goal, experience, days per week, equipment, activity, body measurements.
- **Plan generator** — every number is shown with its calculation and source (`src/science.ts`). Mifflin–St Jeor BMR, activity-adjusted TDEE, goal-aware calories,
  protein/fat/carb/fibre/water targets, and a split that adapts to 1–6 training days.
  Fat loss, muscle, recomposition and strength each get a different session template,
  exercise order and volume target — not the same list with different numbers.
- **Choose your workouts** — make any day lifting, a circuit, easy cardio, intervals, yoga or
  Pilates, stretching, or sport. Start from a ready-made week, then edit the exercises inside
  each workout. The app compares the week with WHO and ACSM guidance (`src/week.ts`).
- **Movement library** — 60+ lifts tagged by movement pattern and equipment, so a gym, a pair of
  dumbbells or a bodyweight-only setup all produce a real plan, plus 30+ activities and stretches.
- **Workout logger** — sets, reps, load, rest timer, exercise swaps, double-progression
  suggestions from your previous session, session history and volume. Each training day keeps
  its own draft until you finish or reset it.
- **Nutrition** — macro rings with fibre, meal-slot food log (breakfast, lunch, dinner, snacks),
  a searchable library of ~140 everyday foods with portion scaling, custom foods, favourites and
  recents, barcode lookup through Open Food Facts with optional camera scanning, meal ideas that
  fit your remaining calories, meal templates, copy-yesterday, weekly nutrition insights and a
  daily water tracker with 250 ml / 500 ml quick-adds and undo.
- **Food advice** — what to change first based on the last 7 days of logs, meals that fit what is
  left today, what to eat around each workout, food groups and swaps. Suggestions respect diet
  (vegan, vegetarian, pescatarian) and nine foods to avoid. Rules and sources are in
  `src/nutrition.ts`, and `npm run test:food` checks that nothing avoided is ever suggested.
- **Health integrations** — local-first sync with Apple Health (HealthKit) and Android Health
  Connect inside the native apps, plus universal file imports (Apple Health `export.xml`, Health
  Connect / Google Takeout, Samsung Health, Fitbit and Garmin CSV/JSON), manual day entry and
  sample data for web/desktop/testing. Steps, active energy, workouts, sleep, resting heart rate
  and weight feed cards on Today and Progress and are available to the coach.
- **Progress** — bodyweight trend chart, weekly average, weigh-ins, adherence chart, sessions and
  a recovery/output summary from connected health signals.
- **Coach** — Baseline AI on a hosted model (daily allowance), a deterministic on-device
  coach that works offline, plus optional Gemini / Groq / OpenRouter / local Ollama support.
- **Plans** — a genuinely usable free tier, with an optional Pro subscription for the stronger
  coach, unlimited profiles and advanced analytics.
- **Local accounts & guest mode** — continue without an account, or add people to one device,
  sign in with a password, change passwords, switch profiles and keep each person’s plan, logs
  and progress separate. Users is in the desktop rail and the mobile topbar avatar.
- **Local-first** — no backend for your training data, no analytics. Export/import JSON any time.

## Plans

| | Free | Pro |
| --- | --- | --- |
| Plan generator, workout log, nutrition, progress | ✅ | ✅ |
| On-device coach | ✅ always | ✅ always |
| Local profiles | 1 | Unlimited |
| Hosted Baseline AI | 15 messages/day | 300 messages/day |
| Hosted model | Standard | Stronger Pro model |
| Advanced analytics and projections | — | ✅ |
| Price | $0 forever | $6.99/month or $49/year ($4.08/mo) |

Billing is handled by **Lemon Squeezy** as merchant of record. Checkout happens on their hosted
page; the purchase email contains a license key that activates Pro on the device. The app
validates the key against Lemon Squeezy’s public API and keeps Pro active for a 14-day offline
grace period. The key is stored on the device — there is no Baseline account and no server-side
profile.

The free plan is deliberately complete: the planner, logging, progress charts and on-device
coach are never paywalled. Pro pays for the hosted model and the convenience features.

### Configuring checkout and licenses

Build-time variables live in `.env.example`:

```bash
VITE_LEMON_CHECKOUT_MONTHLY=  # hosted checkout URL for the monthly variant
VITE_LEMON_CHECKOUT_ANNUAL=   # hosted checkout URL for the annual variant
VITE_AI_PROXY_URL=            # deployed Baseline AI worker
VITE_LICENSE_API=             # optional override, defaults to Lemon Squeezy
```

Without checkout URLs the pricing modal still opens but shows a configuration notice instead of
a broken link. Without `VITE_AI_PROXY_URL` the app uses the on-device coach and tells you so.
For GitHub Pages, add `LEMON_CHECKOUT_MONTHLY`, `LEMON_CHECKOUT_ANNUAL` and `AI_PROXY_URL` as
repository **variables**; the workflow passes them to the Vite build.

## Download the builds

Every file below is produced by the GitHub Actions workflow in this repository.

| Platform | File | Notes |
| --- | --- | --- |
| Web / PWA | `baseline-web.zip` | Unzip and host the folder, or run locally. Installable from Chrome/Edge/Safari. |
| Android | `baseline-1.5.apk` | Signed release, Android 8.0+ (with Health Connect). Enable “install unknown apps”, then tap the file. |
| Android (debug) | `baseline-1.5-debug.apk` | Same app with developer logging. |
| iOS / iPadOS | `baseline-1.5-ios-unsigned.ipa` | Unsigned. Re-sign with AltStore/Sideloadly and a free Apple ID (7-day limit). |
| Windows x64 | `baseline-1.5.0-windows-x64-setup.exe` | NSIS installer. Also available as `.msi`. |
| macOS | `baseline-1.5.0-macos-universal.dmg` | Universal build for Apple silicon and Intel. |
| Linux x64 | `baseline-1.5.0-linux-amd64.AppImage` | Portable; `chmod +x` and run. Also `.deb` and `.rpm`. |

Windows and macOS builds are not code-signed, so the OS shows a warning on first launch
(SmartScreen: “More info → Run anyway”; macOS: right-click → Open). The web build and the
Android APK need no such workaround. iOS signing needs a paid Apple Developer account for
TestFlight/App Store, or the free 7-day sideload route above.

A `SHA256SUMS.txt` in `release/` lets you verify each download.

### Why are the APK and IPA so small?

They are thin native shells around the same static web bundle, not a second copy of the app:

| File | Download | Uncompressed | What is inside |
| --- | --- | --- | --- |
| Android APK | ~3.4 MB | ~8.6 MB | ~7.1 MB `classes.dex` (Capacitor/Android bridge), the web assets, icons and manifest |
| iOS IPA | ~924 KB | ~2.1 MB | ~860 KB Capacitor framework, ~110 KB Cordova shim, the web assets and a small executable |
| Web zip | ~429 KB | — | Minified JS (~367 KB), CSS (~34 KB) and icons |

The app has no video, no bundled exercise photos, no native database engine and **no local
language model**. The plan engine and offline coach are a few hundred kilobytes of JavaScript;
the optional AI modes send requests to a provider you own or to Ollama on your computer. That is
why the installers are smaller than typical fitness apps — and why they install and run offline
without downloading anything on first launch.

## Run the web app

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static build in dist/
npm run test:plan && npm run test:science   # plan and calculation checks
```

Host `dist/` on any static host. This repository deploys to GitHub Pages automatically on
every push to `main` (see the `deploy` job in the workflow), so the live site always matches
the latest source. Other zero-cost options:

| Host | Free tier | Notes |
| --- | --- | --- |
| GitHub Pages | Free for public repos | Already configured, but not allowed for running an online business |
| Cloudflare Pages | Unlimited static requests, 500 builds/mo | Best fit once Pro is on sale; see [`docs/LAUNCH.md`](docs/LAUNCH.md) |
| Netlify / Vercel | Generous hobby tier | Fine, no server needed |

The build is a PWA: open it in Chrome/Edge/Safari and “Install app” / “Add to Home Screen”.
Offline support comes from `public/sw.js` (web only — the native shells already bundle assets).

## Local accounts (sign-in)

The **Users** page (desktop rail and mobile topbar avatar) adds local accounts to a shared device:

- Start without an account in guest mode. The guest profile persists on the device, and creating
  a local account moves that plan and its logs into the new account.
- Create an account with a name, email and password. If other accounts already exist on the free
  plan, adding another profile is a Pro feature.
- Sign out, sign in, switch account, change your password or delete an account from the same
  page. A password is required to switch back to a protected account.
- Each account gets its own plan, workout history, weigh-ins, food log, custom foods, meal
  templates, water log, health data and AI settings. The data lives under a separate
  `localStorage` key per account.
- If you are locked out, **Forgot password? Reset this device** on the sign-in screen clears every
  local account and all device data. **Settings → Reset app** does the same from inside the app.
- Passwords are salted and hashed with PBKDF2-SHA-256 (120,000 iterations) before being stored.
  The plain password is never written to storage.

There is no Baseline server, so there is **no sync, email verification or remote password
reset** — a forgotten password can only be cleared by resetting the device. If the browser data
is cleared, the accounts are gone: export a JSON backup from **Settings → Export JSON** first. A
local password separates profiles; it does not encrypt the browser store, and anyone with
developer-tools access to the device can read the data.

---

## The AI problem (hosting without a server bill)

There are five ways to run the coach. **The on-device coach costs nothing and needs no internet.**
A longer walkthrough of the free-key options lives in [`docs/AI-FREE.md`](docs/AI-FREE.md).

| Mode | Cost | Setup | What it is |
| --- | --- | --- | --- |
| **Baseline AI** (default) | included / Pro | Configured at build time | Hosted model behind a small Cloudflare Worker. Free accounts get 15 messages/day on the standard model; Pro gets 300/day and the stronger model. |
| **On-device coach** | $0 forever | None | Deterministic rules engine using your calories, macros, split and recent logs. Answers plateau, protein, cardio, sleep, deload, meal and motivation questions. |
| **Gemini free tier** | $0 | Paste a key | Google AI Studio key. Flash models, generous daily limits, no card. |
| **Groq free tier** | $0 | Paste a key | Very fast open models, free daily rate limits, no card. |
| **OpenRouter free models** | $0 | Paste a key | Models whose id ends in `:free`. One key, many models. |
| **Ollama (local)** | $0 | Install Ollama | The model runs on your computer. No key, no cloud, fully private. |

Baseline AI keeps the model key on the server. If the worker is missing or unreachable, the app
falls back to the on-device coach instead of failing. Your own provider key still sends requests
**from your device straight to the provider**; there is no proxy in that path.

| Platform | Built-in coach | Free key | Ollama |
| --- | --- | --- | --- |
| Web / PWA | ✅ offline | ✅ | ✅ on the same computer |
| Android APK | ✅ offline | ✅ | ❌ localhost is the phone |
| iOS / iPad | ✅ offline | ✅ | ❌ localhost is the phone |
| Windows / macOS / Linux | ✅ offline | ✅ | ✅ |

The usual failure is a corporate VPN or firewall blocking the provider, not CORS. If a request
fails, switch network or provider; the built-in coach always remains available.

### Adding a free key

1. Open **Settings → AI coach**.
2. Pick Gemini, Groq or OpenRouter.
3. Follow the built-in steps to create a key, paste it, press **Save**, then **Test connection**.

Some providers block browser-origin requests. All three cloud providers used here
(Gemini, Groq, OpenRouter) allow them, so the same key works in every build. If a key works on
the provider's site but not here, check your network/VPN or try another provider. The built-in
coach always remains available as a fallback.

### Local model (Ollama)

```bash
# install from https://ollama.com/download, then
ollama pull llama3.2
# allow the app origin (restart Ollama with this environment variable)
OLLAMA_ORIGINS='*' ollama serve
```

Then choose **Ollama** in Settings with model `llama3.2`. Desktop only; nothing leaves the machine.

### Deploying Baseline AI (optional)

`worker/` is a Cloudflare Worker that holds the Gemini key, verifies Lemon Squeezy licenses and
applies daily limits. Cloudflare’s free plan covers normal usage; Gemini’s free tier or a paid key
covers the model calls.

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

Optional but recommended: create a KV namespace (`npx wrangler kv namespace create AI_QUOTA`),
paste its id into `worker/wrangler.toml`, and redeploy so the server can enforce the daily limits
instead of trusting the client. Set `ALLOWED_ORIGINS` to your site before launch. Then build the
app with `VITE_AI_PROXY_URL=https://baseline-ai.<subdomain>.workers.dev`.

Endpoints: `GET /health` reports readiness and model names; `POST /chat` accepts
`{ messages, system, deviceId }` and an optional `Authorization: Bearer <license-key>`;
`POST /license` forwards a key to Lemon Squeezy for activation. Full notes are in
[`worker/README.md`](worker/README.md).

---

## Android (APK)

A native project is already in `android/` (Capacitor 8). To rebuild:

```bash
npm run build
npx cap sync android
cd android
JAVA_HOME=/path/to/jdk-21 ./gradlew assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

Prerequisites: JDK 21, Android SDK platform 36 + build-tools 36.

A debug APK is installable immediately (enable “install unknown apps”). For a release build:

```bash
keytool -genkey -v -keystore android/keystore/baseline-release.jks -alias baseline \
  -keyalg RSA -keysize 2048 -validity 10000
```

`android/app/build.gradle` picks that keystore up automatically and signs the release APK.
The CI restores the same keystore from repository secrets. **If you plan to publish, generate
your own keystore and keep it private and backed up** — losing it prevents updates to an
installed app. Supply passwords at build time with
`-PBASELINE_STORE_PASSWORD=… -PBASELINE_KEY_PASSWORD=…`; never commit the keystore.

Ready-to-install builds are in `release/`:

| File | What it is |
| --- | --- |
| `baseline-1.5.apk` | Signed release build (smaller, recommended) |
| `baseline-1.5-debug.apk` | Debug build with dev logging |

Install with `adb install -r release/baseline-1.5.apk`, or copy the APK to the phone and tap it.

### Health Connect on Android

The Android manifest requests only the Health Connect permissions Baseline uses: `READ_STEPS`,
`READ_ACTIVE_CALORIES_BURNED`, `READ_EXERCISE`, `READ_WEIGHT` and `READ_NUTRITION`. Other
permissions declared by `capacitor-health` are removed with `tools:node="remove"`. The
`PermissionsRationaleActivity` and Android 14 `ViewPermissionUsageActivity` alias point to the
hosted privacy page (`https://mickeykera.github.io/baseline-fitness/privacy.html`); update
`privacy_policy_url` in `android/app/src/main/res/values/strings.xml` if you self-host.

Health Connect must be installed and available on the device. If it is missing, the app explains
that and still accepts export files or manual entries. Native `capacitor-health` sync covers
steps, active calories, workouts, weight and nutrition; **sleep and resting heart rate are not
exposed by the plugin** and come from file imports or manual entry.

## iOS (IPA)

The `ios/` project is already generated with Capacitor and must be built on macOS with Xcode.

```bash
npm run build
npx cap sync ios
npx cap open ios
```

Options, cheapest first:

1. **PWA** — Safari → Share → Add to Home Screen. Free, instant, works offline.
2. **Unsigned IPA + sideloading** — build on macOS (or the included GitHub Actions job), then
   install with AltStore/Sideloadly using a free Apple ID. Free, but must be re-signed every 7 days.
3. **Signed IPA** — requires an Apple Developer account ($99/year) and a distribution profile.
   Required for TestFlight/App Store and for installations that last longer than 7 days.

The included CI produces an **unsigned** `.ipa` with `CODE_SIGNING_ALLOWED=NO`; it will not
install on its own without a signing step (AltStore/Sideloadly handles that with your Apple ID).

### Apple Health on iOS

The Xcode project includes `ios/App/App/App.entitlements` with the HealthKit entitlement and
`NSHealthShareUsageDescription` / `NSHealthUpdateUsageDescription` in `Info.plist`. To distribute
through TestFlight or the App Store, enable HealthKit for the App ID in the Apple Developer portal
and use a provisioning profile with the HealthKit capability. The simulator can show the Health
UI, but real data needs a physical device plus the export-file path as a fallback.

### Importing health data from other phones

Open **Health → Import guide** or tap **Import export file**:

- **Apple Health:** Health app → profile → Export All Health Data → unzip → choose `export.xml`.
- **Health Connect / Google Takeout:** export CSV or JSON from Health Connect or Takeout.
- **Samsung Health:** Settings → Download personal data → choose the CSV or JSON file.
- **Fitbit / Garmin:** account data export → CSV or JSON with one row per day.

Files are parsed locally and never uploaded. Expected columns include a date/start time plus any
of steps, active calories, sleep minutes/hours, resting heart rate, workout/exercise minutes and
weight. Sleep and resting HR from files, manual entry, and the built-in sample data all work on
web, desktop and simulators.

## Windows / macOS / Linux (desktop)

Tauri v2 wraps the same build in a native window:

```bash
npm run build
npx tauri build
```

Outputs (on the OS you build on):

- Windows: `.exe` (NSIS) and `.msi`
- macOS: `.dmg` and `.app` (CI builds a universal binary)
- Linux: `.AppImage`, `.deb` and `.rpm`

Cross-compiling desktop bundles is not supported by Tauri; use the CI matrix or build on the
target OS. Unsigned Windows/macOS apps show an OS warning — code-signing certificates are
optional and cost money. macOS notarization requires the $99 Apple Developer account.

## One-command builds with free CI

`.github/workflows/build.yml` builds **all** of it on GitHub Actions:

- Web/PWA artifact
- Android debug APK + **signed release APK** (signing key restored from repository secrets)
- Windows `.exe`/`.msi`, universal macOS `.dmg`/`.app`, Linux `.AppImage`/`.deb`/`.rpm`
- iOS unsigned `.ipa`

Push to GitHub and open **Actions → build → Run workflow**. Public repositories get free
Actions minutes; private ones include 2,000 minutes/month (macOS minutes count 10×). No paid
hosting is involved.

To sign Android builds in CI, add these repository secrets (Settings → Secrets and variables →
Actions):

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `base64 -w0 android/keystore/baseline-release.jks` |
| `ANDROID_STORE_PASSWORD` | keystore password |
| `ANDROID_KEY_PASSWORD` | key password |

Without them the release APK is still built, but unsigned. The workflow uploads every bundle
as a downloadable artifact, and the same files are mirrored in `release/`.

---

## Project structure

```
src/
  App.tsx              route + app shell (rail, mobile tabs)
  store.tsx            React context
  lib.ts               types, plan generator, nutrition, health helpers, accounts, storage, AI providers
  data.ts              exercise library, splits, goal-aware slots and exercise order
  foods.ts             built-in food library, meal ideas, scaling and Open Food Facts lookup
  health.ts            native health bridge, file parsers, sample/manual data, merging
  ui.tsx               icons, rings, modal, toasts
  screens/
    Landing.tsx        marketing page
    Onboarding.tsx     3-step quiz + plan reveal
    Today.tsx          next session, targets, week consistency
    Train.tsx          workout logger, rest timer, swaps, progression
    Fuel.tsx           meals, food library/custom/barcode, templates, nutrition insights, water
    Health.tsx         Apple Health / Health Connect sync, file imports, charts, manual entry
    Progress.tsx       weight chart, adherence, session history, recovery summary
    Coach.tsx          chat UI + provider status
    Users.tsx          local accounts, add/switch/remove people
    SignIn.tsx         device sign-in screen
    Upgrade.tsx        pricing, checkout and license activation
    Settings.tsx       profile, AI setup, plan and billing, data, install guide
  styles.css           design system (white / navy / electric blue)
scripts/
  plan-check.mjs       asserts goals produce different plans and safe equipment picks
worker/                Cloudflare Worker for Baseline AI and license checks
public/
  manifest.webmanifest, sw.js, privacy.html, icons
android/               Capacitor Android project
ios/                   Capacitor iOS project (build on macOS)
src-tauri/             Tauri desktop shell
.github/workflows/     builds every platform
```

## Data & privacy

- Profile, sessions, weigh-ins, food, custom foods, meal templates, health data, chat and local
  accounts live in the device’s `localStorage`.
- Pro status is also device-local: a validated Lemon Squeezy license key is stored on that device.
- No backend for training data, no analytics, no third-party scripts. Account passwords are
  salted and hashed locally; they are never sent anywhere.
- Hosted AI requests include your profile, targets, split and recent logs so the answer is
  specific. The worker does not store prompts; with KV enabled it stores only daily counters
  keyed by a hash. Your own provider key sends requests from the device.
- Health data is read only when you sync or import, and is never uploaded by Baseline. The
  hosted AI request can include recent health averages so the coach can connect sleep and steps
  to training. Barcode lookups send only the barcode number to Open Food Facts.
- Back up from **Settings → Export JSON** before clearing browser data or switching phones.

## Customising

- **Exercises / splits** — `src/data.ts`. Goal-specific session templates live in `GOAL_DAY_SLOTS`;
  the goal-first exercise order lives in `GOAL_PICKS`.
- **Calorie & macro maths** — `generatePlan()` in `src/lib.ts`.
- **Plan regression check** — `npm run test:plan` (also runs in CI) asserts that fat loss, muscle,
  recomp and strength produce different exercises, volume and rep ranges at every split size.
- **Coach personality / rules** — `buildSystemPrompt()` and `offlineAnswer()` in `src/lib.ts`.
- **Design tokens** — the `:root` block in `src/styles.css`.
- **App id / name** — `capacitor.config.ts`, `src-tauri/tauri.conf.json`, `android/app/build.gradle`,
  `ios/App/App/Info.plist`.

## Limitations

- Calorie and macro numbers are estimates; the weekly trend is the feedback loop.
- Native health sync requires the Baseline Android/iOS build and a granted Health Connect or
  Apple Health permission. Sleep and resting heart rate are not available through the native
  plugin and need a file import or manual entry. Importers recognise common export layouts but
  cannot cover every regional or third-party export variant.
- Plans are generated templates, not a replacement for a coach who can see you move.
- The on-device coach is not a general-purpose LLM. Baseline AI or your own key gives
  open-ended chat.
- Hosted AI needs a deployed worker and a model key. Until those are configured, the build says
  so and uses the on-device coach.
- Checkout needs real Lemon Squeezy checkout URLs. License validation needs a network connection;
  Pro then remains active offline for 14 days.
- Pro status is device-local. It is not an account, so it does not sync across devices — activate
  the same license key on each one (within the license’s activation limit).
- Pro gating for local features (profiles, analytics) is enforced in the app. The hosted Pro
  model and its limits are enforced by the worker, so the paid value that costs money to serve
  is protected server-side.
- Local accounts have no server sync and no password reset. Clearing browser data removes them,
  so export a JSON backup first.
- iOS signed builds, App Store/Play Store distribution and desktop code-signing are outside
  what can be produced without paid accounts.
- Not medical advice. If you have an injury, are pregnant, or have a history of disordered
  eating, work with a qualified clinician.

## License / attribution

Original code and design. Exercise selection and programming principles draw on widely
published exercise-science literature (progressive overload, volume/frequency research,
Mifflin–St Jeor, protein intake meta-analyses). “Built With Science” is a trademark of its
owner and is referenced only to clarify that this is an independent project.
