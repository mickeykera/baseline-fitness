# Baseline

**Live app:** <https://mickeykera.github.io/baseline-fitness/>
**Downloads:** <https://github.com/mickeykera/baseline-fitness/releases/tag/v1.1.0>

An original, evidence-based fitness app — web, Android, iOS and desktop — with a coach that
runs **on your device** or on a **free AI key you own**, so there is no server bill.

> Baseline is an independent project in the “science-based training” category. It is **not**
> affiliated with Built With Science and does not copy their programs, branding, videos or
> copy. The training principles are public exercise science; this implementation is original.

---

## What it does

- **Onboarding** — goal, experience, days per week, equipment, activity, body measurements.
- **Plan generator** — Mifflin–St Jeor BMR, activity-adjusted TDEE, goal-aware calories,
  protein/fat/carb/fibre/water targets, and a split that adapts to 1–6 training days.
  Fat loss, muscle, recomposition and strength each get a different session template,
  exercise order and volume target — not the same list with different numbers.
- **Movement library** — 60+ exercises tagged by movement pattern and equipment, so a gym,
  a pair of dumbbells or a bodyweight-only setup all produce a real plan.
- **Workout logger** — sets, reps, load, rest timer, exercise swaps, double-progression
  suggestions from your previous session, session history and volume.
- **Nutrition** — macro rings, food log, quick-add presets, remaining-protein meal ideas.
- **Progress** — bodyweight trend chart, weekly average, weigh-ins, adherence chart, sessions.
- **Coach** — a rules engine that reads your targets and logs, plus optional Gemini / Groq /
  OpenRouter / local Ollama support.
- **Local accounts** — add people to one device, sign in with a password, switch profiles and
  keep each person’s plan, logs and progress separate.
- **Local-first** — no backend, no analytics. Export/import JSON any time.

## Download the builds

Every file below is produced by the GitHub Actions workflow in this repository.

| Platform | File | Notes |
| --- | --- | --- |
| Web / PWA | `baseline-web.zip` | Unzip and host the folder, or run locally. Installable from Chrome/Edge/Safari. |
| Android | `baseline-1.1.apk` | Signed release, Android 7.0+. Enable “install unknown apps”, then tap the file. |
| Android (debug) | `baseline-1.1-debug.apk` | Same app with developer logging. |
| iOS / iPadOS | `baseline-1.1-ios-unsigned.ipa` | Unsigned. Re-sign with AltStore/Sideloadly and a free Apple ID (7-day limit). |
| Windows x64 | `baseline-1.1.0-windows-x64-setup.exe` | NSIS installer. Also available as `.msi`. |
| macOS | `baseline-1.1.0-macos-universal.dmg` | Universal build for Apple silicon and Intel. |
| Linux x64 | `baseline-1.1.0-linux-amd64.AppImage` | Portable; `chmod +x` and run. Also `.deb` and `.rpm`. |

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
```

Host `dist/` on any static host. This repository deploys to GitHub Pages automatically on
every push to `main` (see the `deploy` job in the workflow), so the live site always matches
the latest source. Other zero-cost options:

| Host | Free tier | Notes |
| --- | --- | --- |
| GitHub Pages | Free for public repos | Already configured; push to `main` to deploy |
| Cloudflare Pages | Unlimited requests, 500 builds/mo | Best fit for a custom domain; drag-and-drop `dist/` |
| Netlify / Vercel | Generous hobby tier | Fine, no server needed |

The build is a PWA: open it in Chrome/Edge/Safari and “Install app” / “Add to Home Screen”.
Offline support comes from `public/sw.js` (web only — the native shells already bundle assets).

## Local accounts (sign-in)

The **Users** tab adds local accounts to a shared device:

- Create an account with a name, email and password. The first account adopts whatever profile
  and logs already exist; later accounts start blank and run their own onboarding.
- Sign out, sign in, switch account or remove an account from the same page. A password is
  required to switch back to a protected account.
- Each account gets its own plan, workout history, weigh-ins, food log and AI settings. The data
  lives under a separate `localStorage` key per account.
- Passwords are salted and hashed with PBKDF2-SHA-256 (120,000 iterations) before being stored.
  The plain password is never written to storage.

There is no Baseline server, so there is **no sync, email verification or password reset**. If
the browser data is cleared, the accounts are gone — export a JSON backup from
**Settings → Export JSON** first. A local password separates profiles; it does not encrypt the
browser store, and anyone with developer-tools access to the device can read the data.

---

## The AI problem (no hosting, no money)

There are four ways to run the coach. **The default costs nothing and needs no internet.**
A longer walkthrough, including failure modes, lives in [`docs/AI-FREE.md`](docs/AI-FREE.md).

| Mode | Cost | Setup | What it is |
| --- | --- | --- | --- |
| **Built-in coach** (default) | $0 forever | None | Deterministic rules engine using your calories, macros, split and recent logs. Answers plateau, protein, cardio, sleep, deload, meal and motivation questions. |
| **Gemini free tier** | $0 | Paste a key | Google AI Studio key. Flash models, generous daily limits, no card. |
| **Groq free tier** | $0 | Paste a key | Very fast Llama hosting, free daily rate limits, no card. |
| **OpenRouter free models** | $0 | Paste a key | Models whose id ends in `:free`. One key, many models. |
| **Ollama (local)** | $0 | Install Ollama | The model runs on your computer. No key, no cloud, fully private. |

**Why this works without a backend:** the app is static. When you add a key, the request goes
**from your device straight to the provider**. There is no Baseline server in the middle to pay
for, and no shared key to protect. Your key is stored in local storage on your device.

Gemini, Groq and OpenRouter all allow browser-origin requests, so the same key works in every
build — web, Android, iOS and desktop. There is no native bridge, proxy or per-platform key.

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
| `baseline-1.1.apk` | Signed release build (smaller, recommended) |
| `baseline-1.1-debug.apk` | Debug build with dev logging |

Install with `adb install -r release/baseline-1.1.apk`, or copy the APK to the phone and tap it.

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
  lib.ts               types, plan generator, nutrition, accounts, storage, AI providers
  data.ts              exercise library, splits, goal-aware slots and exercise order
  ui.tsx               icons, rings, modal, toasts
  screens/
    Landing.tsx        marketing page
    Onboarding.tsx     3-step quiz + plan reveal
    Today.tsx          next session, targets, week consistency
    Train.tsx          workout logger, rest timer, swaps, progression
    Fuel.tsx           macro tracking and food log
    Progress.tsx       weight chart, adherence, session history
    Coach.tsx          chat UI + provider status
    Users.tsx          local accounts, add/switch/remove people
    SignIn.tsx         device sign-in screen
    Settings.tsx       profile, free-AI setup, data, install guide
  styles.css           design system (white / navy / electric blue)
scripts/
  plan-check.mjs       asserts goals produce different plans and safe equipment picks
public/
  manifest.webmanifest, sw.js, icons
android/               Capacitor Android project
ios/                   Capacitor iOS project (build on macOS)
src-tauri/             Tauri desktop shell
.github/workflows/     builds every platform
```

## Data & privacy

- Profile, sessions, weigh-ins, food, chat and local accounts live in the device’s `localStorage`.
- No backend, no analytics, no third-party scripts. Account passwords are salted and hashed
  locally; they are never sent anywhere.
- AI requests only happen when you configure a provider and send a message.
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
- Plans are generated templates, not a replacement for a coach who can see you move.
- The offline coach is not a general-purpose LLM. Connect a free key for open-ended chat.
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
