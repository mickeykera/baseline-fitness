# Baseline AI worker

Small Cloudflare Worker that holds the model key, verifies Lemon Squeezy
licenses and applies a daily allowance. The app never sees the model key.

## What it does

- `GET /health` — readiness and model names.
- `POST /chat` — accepts `{ messages, system, deviceId, tier }`.
  - No `Authorization` header: free tier, `FREE_DAILY_LIMIT` requests/day.
  - `Authorization: Bearer <license-key>`: verifies the key with Lemon Squeezy,
    then uses the pro model and `PRO_DAILY_LIMIT`.
- Optional `AI_QUOTA` KV namespace stores only hashed counters per day.
- CORS is restricted with `ALLOWED_ORIGINS`.

## Deploy

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

Optional rate-limit counters:

```bash
npx wrangler kv namespace create AI_QUOTA
# paste the returned id into wrangler.toml
npx wrangler deploy
```

Then add the worker URL to the app build:

```bash
VITE_AI_PROXY_URL=https://baseline-ai.<subdomain>.workers.dev npm run build
```

For GitHub Pages, add repository variables `AI_PROXY_URL`,
`LEMON_CHECKOUT_MONTHLY` and `LEMON_CHECKOUT_ANNUAL` under
**Settings → Secrets and variables → Actions → Variables**. The workflow passes
them into the Vite build.

## Cost notes

- Gemini free tier has per-minute and per-day limits. With a paid key, Flash is
  inexpensive and Pro costs more; `PRO_DAILY_LIMIT` is the main cost control.
- KV writes are minimal (one per hosted message). Without KV, the client still
  limits free usage but the server cannot enforce it.
- Set `ALLOWED_ORIGINS` to your Pages origin and localhost before launch.

## Local test

```bash
cp .dev.vars.example .dev.vars
# add GEMINI_API_KEY
npm run dev
curl http://localhost:8787/health
```
