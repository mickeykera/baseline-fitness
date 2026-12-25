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

- Use a paid Gemini key. Google's terms say not to send personal information to
  the free tier, and require the paid tier for users in the EEA, Switzerland and
  the UK. The app sends body data, so the free tier is not suitable.
- `PRO_DAILY_LIMIT` is the main cost control. See `docs/LAUNCH.md` for figures.
- Set up KV before launch. Without it the server cannot enforce any limit, so
  anyone who finds the URL can spend your Gemini credit.
- Set `ALLOWED_ORIGINS` to your Pages origin and localhost before launch.

## Local test

```bash
cp .dev.vars.example .dev.vars
# add GEMINI_API_KEY
npm run dev
curl http://localhost:8787/health
```
