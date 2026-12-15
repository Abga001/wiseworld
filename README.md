# WiseWorld

**W**ork experience · **I**nternships · **S**chemes · **E**mployment, for computing, engineering, science and healthcare students and graduates who are finding it hard to get work.

Anyone can search opportunities without an account. Members can save and track applications, post, comment, follow, join events and message each other.

Stack: MongoDB, Express, React (Vite) and Node. One login system (JWT in an httpOnly cookie), no Firebase.

## Run it locally

You need Node 22 or newer (Node 26 LTS recommended, the same as the live site) and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works, or a local MongoDB).

```bash
npm run setup                          # installs root, server and client packages
cp server/.env.example server/.env     # then set MONGO_URL and JWT_SECRET
npm run dev                            # API on :4000, web app on :5173
```

Open http://localhost:5173. In development, emails (confirm your email, reset password) print in the terminal running the API, so you can click the link from there.

## Tests

```bash
npm test             # auth flow against an in-memory stand-in (no database needed)
npm run test:mongo   # the same tests against a temporary real MongoDB
```

GitHub Actions runs both, plus a client build, on every push and pull request.

## What's built (week 1)

- Sign up with email confirmation; the link signs you in and lasts 24 hours
- Log in, log out, forgot password and reset password (resetting signs out other devices)
- Onboarding: field, specialism, degree, university, graduation year, city, right to work (kept private)
- Accounts are switched off on the live site for now: no Join or Log in links, and sign-up is refused unless `SIGNUP_OPEN=true`. The admin logs in at `/login` (not linked anywhere); create that account with `npm run make-admin -- you@example.com`, which needs no email.
- Invite-only switch for the closed beta (`INVITE_ONLY`, `INVITE_CODES`)
- Public home page with search form (results arrive in week 2)
- Security basics: hashed passwords and one-time tokens, rate limiting on auth routes, Helmet headers, no account enumeration on sign-up or password reset

## API so far

| Method | Route | Access |
| --- | --- | --- |
| GET | `/api/health` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/verify-email` | Public |
| POST | `/api/auth/resend-verification` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Public |
| POST | `/api/auth/forgot-password` | Public |
| POST | `/api/auth/reset-password` | Public |
| GET, PATCH | `/api/auth/me` | Member |
| GET | `/api/opportunities` | Public |
| GET | `/api/opportunities/:slug` | Public |
| GET | `/api/calendar?from=&to=&type=&field=&jobs=1` | Public |
| GET | `/api/calendar/feed.ics?type=&field=` | Public (calendar subscription) |
| GET | `/api/calendar/entries/:key.ics` | Public (one programme) |
| GET, POST | `/api/calendar/admin/entries` | Admin |
| PUT, DELETE | `/api/calendar/admin/entries/:id` | Admin |

## Project layout

```
server/
  src/config/      settings from environment variables (APP_NAME lives here)
  src/models/      Mongoose models
  src/routes/      API routes
  src/middleware/  auth, validation, errors
  src/services/    email
  tests/           Jest + Supertest
client/
  src/pages/       one file per screen
  src/components/  AppShell, Logo, FormField, ProtectedRoute
  src/context/     AuthContext
  src/config.js    APP_NAME and shared lists
```

## Domain: wiseworld.uk

The app is set up for **https://wiseworld.uk**. Once the domain is registered:

1. **Web app:** point `wiseworld.uk` (and `www.wiseworld.uk`, redirecting to it) at wherever the client is hosted, e.g. Azure Static Web Apps.
2. **API:** serve it on the same site (`wiseworld.uk/api`) so the login cookie stays first-party. If the API runs elsewhere, set `VITE_API_URL` when building the client and list the site in `CORS_ORIGINS`.
3. **Server settings (production):**
   ```
   NODE_ENV=production
   CLIENT_URL=https://wiseworld.uk
   CORS_ORIGINS=https://wiseworld.uk,https://www.wiseworld.uk
   EMAIL_FROM=WiseWorld <no-reply@wiseworld.uk>
   ```
4. **Email:** add the SPF, DKIM and DMARC DNS records your email provider (e.g. Resend) gives you for `wiseworld.uk`, or confirmation emails will land in spam.
5. **Inbox:** set up `hello@wiseworld.uk` (shown in the footer), for example with email forwarding from your registrar.

`wiseworld.co.uk` belongs to an unrelated personal site, and `wiseworld.com` is held by a domain seller, so always share the full `wiseworld.uk` link.

## Renaming the app

The name is set in two places: `APP_NAME` in `server/src/config/index.js` (or the `APP_NAME` environment variable) and `client/src/config.js`. Also update the `<title>` and meta tags in `client/index.html`.

## Job listings (week 2)

Listings are imported from three sources into the `opportunities` collection, in this order:

| Source | Covers | Key needed |
| --- | --- | --- |
| **NHS Jobs** public XML feed | Healthcare: nursing, pharmacy, allied health, junior posts | No |
| **Reed** Jobseeker API | All four fields: 18 searches for graduate jobs, internships, placements, trainee and assistant roles (list in `server/src/importers/reed.js`) | Free key from [reed.co.uk/developers/jobseeker](https://www.reed.co.uk/developers/jobseeker) |
| **Adzuna** job search API | All four fields (IT, engineering, science/QA, healthcare), each searched twice: early-career jobs, then internships and placements | Free App ID and key from [developer.adzuna.com](https://developer.adzuna.com) |

**Run an import:**

```bash
npm run import                                          # all three sources
npm --prefix server run import -- --source=reed         # just Reed
npm --prefix server run import -- --source=reed,adzuna  # several
npm --prefix server run import -- --sample              # also print one raw advert per feed
```

Add your keys to `server/.env`: `REED_API_KEY`, `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`. A feed without a key is skipped and the others still run. To import automatically while the API runs, set `IMPORT_EVERY_HOURS=6`.

**Staying inside the free limits.** A full Adzuna run makes up to 24 requests (4 fields × 2 searches × 3 pages), spaced 2.6 seconds apart, so it takes about a minute. Adzuna's free tier is limited per minute and per day, so import every 6 to 12 hours, not every hour. Reed makes up to 36 requests (18 searches × 2 pages).

**Only early-career roles are kept.** Keyword searches also return senior jobs that merely mention "graduate", so Reed and Adzuna adverts are kept only if they're an internship, placement, scheme, apprenticeship or work experience, or the title marks them as entry level. The import log says how many were left out.

**Only the four fields.** Reed's keyword search drifts (an internship search also finds marketing internships), so every Reed advert is checked against word lists for computing, engineering, science and healthcare (`FIELD_PATTERNS` in `server/src/importers/classify.js`). It's filed under the field it matches, or left out if it matches none. Each import also re-checks live Reed listings, so ones saved under older rules are refiled or removed (`tidied` in the log).

**Closing listings.** Each run reads only the newest pages of every search, so an advert missing from one run may still be open. Listings close when their closing date passes, or when no run has seen them for 21 days (14 for Adzuna, which gives no closing dates). Listings an earlier version closed too soon are reopened if they're still before their closing date (`reopened` in the log).

**No duplicates across feeds.** Adzuna collects adverts from other job boards, Reed included. When the same title and employer are already live from NHS Jobs or Reed, the Adzuna copy is skipped (counted as `duplicates` in the log). Reed likewise defers to NHS Jobs.

What the importer does:
- Saves each advert once per source (re-runs update, never duplicate)
- Works out the type (internship, placement, scheme, apprenticeship, job), entry level, remote or hybrid, and whether the advert mentions visa sponsorship
- Keeps only a short summary; the full advert and the Apply button link to the original site
- Closes listings past their closing date, and listings no run has seen for a while (never after an empty or failed run)

**Attribution (required):**
- Adzuna's terms require every Adzuna advert to be labelled "Jobs by Adzuna" with Adzuna's logo linking to adzuna.co.uk. The label is built in; download the logo from Adzuna's press page and save it as `client/public/adzuna-logo.png` (the word "Adzuna" shows until you do).
- NHS listings are labelled "Source: NHS Jobs".
- Reed listings are labelled "Source: reed.co.uk" with a link, and the Apply button goes to the advert on Reed. Check Reed's API terms when you sign up, in case they ask for anything more.

**Search API:** `GET /api/opportunities?q=&type=&field=&location=&visa=1&remote=1&entry=1&sort=newest|closing&page=` and `GET /api/opportunities/:slug`. Both are public.

**If NHS listings look wrong** (missing employer or dates), run the import with `--sample` and compare the printed advert with `server/src/importers/nhs.js`. The NHS feed's field names have changed between versions, so the importer reads several possible names for each field.

## Guides

Career guides live as Markdown files in `client/src/content/guides/`. They appear at `/guides`, on the home page and in the menu.

Current guides: interview presentations, CV writing, applications and NHS supporting statements, interview preparation, and visa sponsorship basics.

**To add or edit a guide**, create or change a `.md` file with this header, then write normal Markdown underneath (headings, lists, tables, `> quotes` for example wording, and `- [ ]` checklists):

```
---
title: My new guide
summary: One or two sentences shown on cards.
category: Applications
order: 6
featured: false
---
```

`featured: true` shows a guide in the black "Start here" block. Reading time is worked out automatically. Add new guides to `client/public/sitemap.xml` so Google finds them.

The visa guide deliberately avoids salary thresholds and dates because they change often; it links to GOV.UK instead. Review it when the rules change.

## Deadline calendar

`/calendar` shows when internships, spring weeks, placements, graduate schemes, NHS training posts and research placements open and close. It has a month view and a list view, with filters by type and field. Members of the public can:

- add any date to Google Calendar, Outlook or Apple Calendar (`.ics` download)
- subscribe to a live feed for their filters, with a reminder 3 days before each closing date
- switch on job closing dates from imported NHS and Adzuna listings

**Starter dates.** About 16 programmes, checked on 4 December 2026, are in `server/src/data/calendarSeed.js`. They're added the first time the server starts with an empty calendar. To add or update them later, run `npm --prefix server run seed:calendar`. Entries marked *Expected* are estimated from last year's timetable and show a dashed "Expected date" tag.

**Adding dates yourself.**
1. Sign up on the site with your own email.
2. Run `npm --prefix server run make-admin -- you@example.com`.
3. Go to `/admin/calendar` (it also shows in the menu). Add, edit, hide (draft) or delete programmes there.

Subscriptions from Google Calendar only work once the site is live on a public address such as wiseworld.uk, because Google fetches the feed from its own servers. Apple and Outlook downloads work locally.

## Going live (Azure App Service + Cloudflare)

In production one Node app serves both the API and the built website (`client/dist`), so Azure runs a single App Service.

- `npm run build` builds the website; `npm start` starts the server (Azure runs this).
- `.github/workflows/deploy-azure.yml` deploys automatically after CI passes on `main`, or by hand from the Actions tab. It needs the GitHub variable `AZURE_WEBAPP_NAME` and the secret `AZURE_WEBAPP_PUBLISH_PROFILE`; until the variable is set it skips itself.
- App Service settings: Linux, Node 26 LTS, Basic B1 or above (custom domains and Always On need it), Always On, HTTPS Only, health check `/api/health`, and `SCM_DO_BUILD_DURING_DEPLOYMENT=false` (the package arrives already built).
- Environment variables on Azure: `NODE_ENV=production`, `MONGO_URL`, `JWT_SECRET`, `CLIENT_URL=https://wiseworld.uk`, `CORS_ORIGINS=https://wiseworld.uk,https://www.wiseworld.uk`, `SMTP_URL`, `EMAIL_FROM`, `REED_API_KEY`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `IMPORT_EVERY_HOURS=12`.
- Domain: wiseworld.uk on Cloudflare, with the A, CNAME and TXT records Azure asks for set to **DNS only** (grey cloud) so Azure can issue its free certificate.
- Email: without `SMTP_URL` nobody can verify their account on the live site. Resend's SMTP works: `smtps://resend:<API key>@smtp.resend.com:465`, with wiseworld.uk verified in Resend.

## Next (week 3)

Saving roles and the application tracker (Saved, Applied, Interview, Offer), plus profiles. See the build plan doc for the full roadmap.
