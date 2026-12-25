# Launching cheaply

Prices checked in December 2026. Confirm them before you pay for anything.

## The short version

Launch as a website people add to their home screen. It costs nothing, covers
iPhone, Android and computers, and works offline after the first visit.

| Step | Cost | What it gives you |
| --- | --- | --- |
| 1. Host on Cloudflare Pages | $0 | The app, for any number of visitors |
| 2. Your own domain | about $10 to $15 a year | A name people can remember |
| 3. Google Play | $25 once | Android store listing |
| 4. Apple App Store | $99 a year | iPhone store listing. Leave this until people ask |

## 1. Move off GitHub Pages before selling Pro

GitHub says Pages may not be used to run an online business or a commercial
service: <https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits>.
Cloudflare serves static files free with no request limit:
<https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/>.

In the Cloudflare dashboard, create a Pages project from this repository. Build
command `npm run build`, output folder `dist`. Add the `VITE_` variables from
`.env.example`.

People's logs are stored per web address, so they do not follow a move. Move
before you promote the app, and tell existing users to use
**Settings, Export JSON** first and import it at the new address.

## 2. Google Play

Registration is US$25 once:
<https://support.google.com/googleplay/android-developer/answer/6112435>.
New personal accounts must first run a closed test with 12 people for 14 days in
a row: <https://support.google.com/googleplay/android-developer/answer/14151465>.
Play may also require its own billing for subscriptions sold in the app, so check
the payments policy before listing a version that sells Pro.

## 3. The online AI coach

The built-in coach is free, private and works offline, so you can launch without
the online one. If you switch it on:

- Use a paid Gemini key. The [terms](https://ai.google.dev/gemini-api/terms) say
  not to send personal information to the free tier, and require the paid tier
  for users in the EEA, Switzerland and the UK.
- The same terms ban apps directed at, or likely to be used by, under-18s. The
  app keeps under-18s on the built-in coach, but it does accept them as users.
  Ask Google or a lawyer whether that is enough, or set the minimum age to 18.
- They also ban giving medical advice. Keep the limits in the coach prompt.
- Set up the `AI_QUOTA` store first, or the daily limits are not enforced.
- Set a budget alert in Google Cloud.

Rough estimate per message, assuming about 3,000 tokens in and 700 out:

| | Model | Per message | At the daily limit, per month |
| --- | --- | --- | --- |
| Free | Gemini 3.5 Flash-Lite | $0.003 | about $1.20 (15 a day) |
| Pro | Gemini 3.8 Flash, from January 2027 | $0.01 | about $90 (300 a day) |

Pro sells for $6.99 a month, so a very heavy Pro user would lose you money. A
limit of about 20 messages a day keeps the worst case near $6. Change
`PRO_DAILY_LIMIT` in `worker/wrangler.toml`, `proDailyMessages` in `src/lib.ts`
and the wording in the README together.

## Accuracy

`src/science.ts` holds the rules and links to the studies. `npm run test:science`
checks them on every push. Have a registered dietitian or qualified coach review
the rules before you promote the app widely. Automated checks show that the app
follows its sources, not that the advice suits a particular person.
