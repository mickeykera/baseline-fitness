# Running the coach for free

Baseline ships with a hosted coach on a free daily allowance **and** an on-device coach that
always works offline. There is no server bill for your training data, and the free-key options
below still run entirely from your device.

| Platform | Baseline AI (free allowance) | On-device coach | Free key (Gemini/Groq/OpenRouter) | Ollama |
| --- | --- | --- | --- | --- |
| Web / PWA | ✅ | ✅ offline | ✅ | ✅ on the same computer |
| Android APK | ✅ | ✅ offline | ✅ | ❌ localhost is the phone |
| iOS / iPad | ✅ | ✅ offline | ✅ | ❌ localhost is the phone |
| Windows / macOS / Linux | ✅ | ✅ offline | ✅ | ✅ |

Baseline AI is proxied through a small Cloudflare Worker that holds the model key. Free
accounts get a daily message allowance on the standard model; Pro gets 300 messages a day on a
stronger model. If the proxy is not configured or cannot be reached, the app silently falls
back to the on-device coach.

Cloud requests from a free key go from the device straight to the provider. Gemini reflects the
app origin and Groq/OpenRouter allow any origin, so the same key works in every build. No proxy
or native bridge is involved.

## 1. On-device coach — $0, forever, offline

The fallback and the privacy option. It is a rules engine that reads:

- your calorie and macro targets
- your split and equipment
- your recent sessions and today's food log

It answers the common, high-value questions (plateaus, protein, cardio, sleep, deloads,
meals, motivation, exercise swaps) with your actual numbers.

**Best for:** everyday use, privacy, flights, bad Wi-Fi, and anyone who does not want another
API key in their life.

## 2. Free API key — $0, no card, no server

The request goes **from your device directly to the provider**. Nothing passes through
Baseline (there is nothing to pass through). Your key is stored only in the app's local
storage.

| Provider | Where to get a key | Why use it | Watch out for |
| --- | --- | --- | --- |
| **Google Gemini** | <https://aistudio.google.com/apikey> | Free tier, no billing account, good general answers | Adults only; some regions unsupported; Google may use and review free-tier messages |
| **Groq** | <https://console.groq.com/keys> | Very fast open models, free daily limits | Aggressive rate limits at peak times |
| **OpenRouter** | <https://openrouter.ai/keys> | One key for many models; some are `:free` | Free models are shared capacity and can be slow |

Steps:

1. Create the key at the provider.
2. In Baseline: **Settings → AI coach → choose provider**.
3. Paste the key, keep or edit the suggested model.
4. **Save coach settings → Test connection**.

If the provider blocks the request, first check your network/VPN. Gemini, Groq and OpenRouter
all accept requests from the app's origins (web, Android, iOS, desktop), so no proxy is needed.
The built-in coach always remains available.

## 3. Ollama — $0, private, local

The model runs on your own computer. No key, no cloud, no quota.

```bash
# 1. install from https://ollama.com/download
# 2. pull a small, capable model
ollama pull llama3.2

# 3. allow the app's origin (once; restart Ollama with this set)
OLLAMA_ORIGINS='*' ollama serve
```

In Baseline: **Settings → AI coach → Ollama**, model `llama3.2`.

Notes:

- Desktop is the target. Phones cannot reach your computer's `localhost`.
- On Android, the app allows cleartext local traffic so a LAN address can work if you expose
  Ollama deliberately.
- For a larger model use `qwen2.5:7b` (needs ~8 GB RAM) or `mistral`.

## 4. Optional hosting if you ever want a shared key

Not needed for personal use. If you later ship the app to other people with **your** key,
do not put the key in the client. Put a tiny proxy in front:

- **Cloudflare Workers free tier** — 100,000 requests/day, no card.
- The worker stores the key as a secret, checks a simple token, and forwards the request.
- Point `askCoach()` at the worker URL instead of the provider URL.

That is the only scenario where any “AI hosting” exists, and it can still be $0.

## What about hosting the app itself?

The app is a static bundle. Free options:

- **Cloudflare Pages** — unlimited requests, 500 builds/month, easiest.
- **GitHub Pages** — free for public repositories, works with the relative build.
- **Netlify / Vercel** — hobby tiers are more than enough.

No database, no functions, no containers. Data lives in the user's browser/app storage.

## What about the app stores?

They are not required to use this:

- **Web** — install as a PWA.
- **Android** — sideload the APK (free; Play Store is optional).
- **iOS** — Add to Home Screen, or sideload an unsigned IPA with AltStore/Sideloadly using a
  free Apple ID (re-sign every 7 days). A permanent signed IPA/TestFlight build needs the
  $99/year Apple Developer account.
- **Windows/macOS** — unsigned installers from the CI build. Code signing is optional; macOS
  notarization needs the same $99 Apple account.

## Failure modes and fixes

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `Failed to fetch` | Network, VPN or firewall | Try another network/provider; the built-in coach still works |
| `401/403` | Bad or missing key | Regenerate the key, paste again |
| `429` | Free-tier limit | Wait, or switch model/provider |
| Ollama unreachable | Not running, or CORS | Start Ollama; set `OLLAMA_ORIGINS=*` |
| Empty reply | Model id wrong | Copy the exact model id from the provider |
