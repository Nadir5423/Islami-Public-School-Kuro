# Islamia Public School Kuro (Reg) — Website

A real, fully functional website — **not a prototype**. Astro 5 (TypeScript) with the Cloudflare adapter, **Cloudflare D1** (SQLite) via Drizzle ORM for all content, **Cloudflare R2** for uploaded photos, and a password-protected admin dashboard. All free tier.

## What it is

- Public site: Home (hero slideshow of 5 campus photos swapping every 2 seconds, text over the photo; then Principal Welcome, Alumni Stories, Founders, highlights, learning stages, campus photos, news & events, achievements, admission call-to-action), About (history, vision/mission, principal, founders), Academics, Achievements (grouped by event category, poster detail on click), Alumni (full stories, poster detail on click), News & Announcements (announcements + events, poster detail on click), Gallery (campus photos + event albums + Facebook videos), Contact, History Blog.
- Clicking a news/event, achievement, alumni or founder card opens a poster-style detail view: big photo with the title over it, then the full text.
- Contact form: **real** — saves to D1 `enquiries`, returns a reference number (e.g. `IPS-…`) and a confirmation. No mailto fake.
- Admin dashboard (`/admin`, login required) is **NOT public**: it is not linked anywhere on the public site (no header, footer or page link). Full CRUD for announcements, events, achievements, alumni, founders, gallery, history entries, plus grouped settings forms (Principal Welcome / About / Contact / Homepage), image upload to R2 and viewing enquiries. Real data added here appears on the Home page (principal, alumni, founders, announcements, events, achievements). No code changes for routine updates.
- Lightweight: system fonts, no web fonts, no external requests on public pages, optimised images, lazy loading, responsive (360 / 768 / 1280 px).

## Stack (Cloudflare free tier)

| Piece | Service | Free tier |
|---|---|---|
| Framework | Astro 5, `@astrojs/cloudflare`, server output | — |
| Database | Cloudflare D1 (SQLite) + Drizzle ORM | 5 GB storage, 5M rows read/day, 100k rows written/day |
| Media | Cloudflare R2, bucket `ips-kuro-media` | 10 GB storage, 1M Class A / 10M Class B ops/month |
| Hosting | Cloudflare Pages | 500 builds/month, unlimited bandwidth* |
| Auth | Password hash in env var, HMAC-signed httpOnly session cookie, CSRF, login rate limit (5 tries / 15 min) | — |

*Cloudflare's published free-tier limits change — check the Cloudflare dashboard when you deploy.

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars
# set ADMIN_PASSWORD_HASH in .dev.vars — generate it:
npm run admin:hash -- 'YourStrongPasswordHere'
npm run admin:hash   # copy the hex output into .dev.vars
# create the local D1 database and apply migrations + seed:
npx wrangler d1 create ips-kuro-db
# copy the database_id it prints into wrangler.jsonc
npm run db:migrate:local
npm run db:seed:local
npm run dev
# open http://localhost:4321
# admin: http://localhost:4321/admin  (login with the password above)
```

Local D1 lives in `.wrangler/state/` (gitignored). To reset local data, delete that folder and re-run migrate + seed.

`npm run build` produces `dist/` + `_worker.js`. Serve it locally with `npm run preview` (`wrangler pages dev dist`).

## Push manually to GitHub

```bash
cd ips-website-cloudflare
git init && git add . && git commit -m "IPS Kuro website v1 — Astro + D1 + R2"
git branch -M main
git remote add origin https://github.com/fypaik2027/IPS.git
git push -u origin main
```

Use your own repo URL if it differs from `fypaik2027/IPS` — check it on GitHub first. To replace a repo that already has the old site in it, see the replace-in-place steps in the chat history: empty the old folder except `.git`, copy the new files in, then `git add -A && git commit -m "Replace with Astro + D1 + R2 version" && git push origin main`.

Create the empty repo on GitHub first (no README / .gitignore / licence). If `origin` already exists, use `git remote set-url origin <url>` instead of `add`. Never commit `.dev.vars`, `.wrangler/` or `node_modules/` — they are gitignored.

## Deploy (summary — full steps in DEPLOY.md)

1. Create D1 `ips-kuro-db` and R2 bucket `ips-kuro-media` (see DEPLOY.md for exact commands).
2. Connect the GitHub repo to Cloudflare Pages: framework preset **Astro**, build command `npm run build`, output directory `dist`.
3. Bind D1 (`DB`) and R2 (`MEDIA`) in the Pages project settings, and set env vars `ADMIN_PASSWORD_HASH` and `SESSION_SECRET`.
4. Run remote migrations + seed: `npm run db:migrate:remote` and `npm run db:seed:remote` (after setting the D1 `database_id` in `wrangler.jsonc`).
5. Replace the placeholder domain `https://ips-kuro.pages.dev` in `public/sitemap.xml` and `public/robots.txt` with your real domain.

## Admin

- Login: `/admin/login`. Password is the one whose SHA-256 hash is in `ADMIN_PASSWORD_HASH`.
- Change the password: generate a new hash (`npm run admin:hash -- 'NewPassword'`) and update the env var in Cloudflare Pages → Settings → Environment variables. No code change, no redeploy of the password itself — just update the variable and redeploy.
- Add an item: dashboard → table → Add form → Save. Remove: Delete. Hide without deleting: Published off (where shown).
- Upload a photo: dashboard → Upload a photo (R2). Only JPEG/PNG/WebP/GIF, max 5 MB, type checked server-side. Use the returned key as `photo_key` / file in the item form.
- Enquiries: dashboard lists them with reference number, name, phone, grade, message and status. Change status via the CRUD API (`enquiries`, field `status`).

## Content — what is real vs placeholder

Real: official logo (user upload, motto "EDUCATION FOR LIFE"), 4 real campus photos from the prototype site, Facebook page `ipskghancheGB` (705 followers, created 21 Aug 2014), Annual Function 6 Dec 2026, quiz Oct 2026, alumni Muhammad Irfan / Advocate Muhammad Nawaz / Muhammad Ali Asif, Principal Arif Hussain named 7 Dec 2025.

**TO CONFIRM (labelled in the site and in D1):** founding year (1998 vs 21 Aug 2014), official email (aliasif.kurovi@gmail.com vs ipskuro@gmail.com), phone, principal name/message/photo, founders, exact vision/mission wording, former name Tameer-e-Millat. Hiring-poster contacts (0347-3395027, irfanqasmi956@gmail.com) are **not** official contacts and are not on the Contact page.

## Photo consent

Only publish photos the school has approved, with written parent consent for identifiable children. Strip EXIF/GPS before uploading. Do not put a child's full name + class + photo together without written consent.

## Adding a new page / table later

1. Add the table to `db/schema.ts` + a migration in `db/migrations/` (`wrangler d1 migrations create ips-kuro-db <name>`), apply locally and remotely.
2. Add a page in `src/pages/` reading it via `src/lib/db.ts`.
3. Add the table to the `TABLES` / `TEXT_FIELDS` maps in `src/pages/api/admin/crud.ts` and a section in `src/pages/admin/index.astro`.

## Security

CSP + security headers in `public/_headers` (public pages: `default-src 'self'`; `/admin/*` allows `unpkg.com` only if a CMS script is added — none is used by default). All output is escaped by Astro; all DB writes go through Drizzle prepared statements; uploads are type/size checked; sessions are httpOnly + Secure + SameSite=Lax. No secrets in the repo.
