# Islamia Public School Kuro — website

**SAMPLE DATA (Dec 2026):** the site is filled with sample/demo data (names, numbers, prices, dates) so it looks complete. Replace it with the school's real confirmed data in the admin dashboard before public launch. Do not present sample data as confirmed facts.

# Islamia Public School Kuro (Reg) — Website

A real, fully functional website — **not a prototype**. Astro 5 (TypeScript) with the Cloudflare adapter, **Cloudflare D1** (SQLite) via Drizzle ORM for all content, photos in the GitHub repo (`public/images/<folder>/`, referenced by folder + file name in the admin dashboard), and a password-protected admin dashboard. All free tier. It deploys as a **Cloudflare Worker** (not Pages) — see DEPLOY.md. **R2 is not enabled** and is not needed: the admin Upload button does not work until R2 is enabled and a bucket is bound; the working way is the repo-folder way above.

## What it is

- Public site: Home (photo Deck slideshow of 5 campus photos, changing every 3 seconds with arrows and dots, school name and tagline beside it; then Latest News banner, School in Numbers, Principal Welcome, Teachers, Founders, Alumni Association, Student achievements, Alumni stories, Students Abroad, Prestigious universities, Admissions band), About (history, vision/mission, principal, founders), Academics, Achievements (grouped by category, detail dialog on click), Alumni (full stories, detail dialog on click), News & Announcements (announcements + events, detail dialog on click), Gallery (campus photos + event albums + Facebook videos, links only), Contact, History Blog.
- Clicking a news/event, achievement, alumni or founder card opens a detail view: big photo with the title over it, then the full text.
- Contact form: **real** — saves to D1 `enquiries`, returns a reference number (e.g. `IPS-…`) and a confirmation. No mailto fake.
- Admin dashboard (`/admin`, login required) is **NOT public**: it is not linked anywhere on the public site (no header, footer or page link). Full CRUD for announcements, events, achievements, alumni, founders, faculty, gallery, history entries, books, Facebook links and alumni registrations (approve/reject), plus grouped settings forms (Principal Welcome / About / Contact / Homepage / Stats), and viewing enquiries. Real data added here appears on the Home page (principal, alumni, founders, announcements, events, achievements). No code changes for routine updates. Photos: put the file in `public/images/<folder>/`, push, then paste folder + file name into the item's Photo box — the Upload button needs R2, which is not enabled.
- The sign-up band at the bottom of every page stores nothing — there is no subscribers list. Its thank-you text says to check the News page or use the Contact page.
- Lightweight: PT Serif self-hosted (local woff2 files), no external requests on public pages, optimised images, lazy loading, responsive (360 / 768 / 1280 px).

## Stack (Cloudflare free tier)

| Piece | Service | Free tier |
|---|---|---|
| Framework | Astro 5, `@astrojs/cloudflare`, server output | — |
| Database | Cloudflare D1 (SQLite) + Drizzle ORM | 5 GB storage, 5M rows read/day, 100k rows written/day |
| Media | Photos in the GitHub repo, `public/images/<folder>/` (referenced by folder + file name) | Free, no card. R2 (`ips-kuro-media`) is **not enabled** — do not rely on it. |
| Hosting | Cloudflare Worker (`islami-public-school-kuro`, `*.workers.dev`) | Free tier, unlimited bandwidth* |
| Auth | Password hash in env var, HMAC-signed httpOnly session cookie, CSRF, login rate limit (5 tries / 15 min) | — |

*Cloudflare's published free-tier limits change — check the Cloudflare dashboard when you deploy.

## Run locally

```bash
npm install
cp .dev.vars.example .dev.vars
# set ADMIN_PASSWORD_HASH in .dev.vars — generate it:
npm run admin:hash -- 'YourStrongPasswordHere'
# copy the hex output into .dev.vars, plus a SESSION_SECRET (any long random string)
# the local D1 database already exists (database_id is in wrangler.jsonc) —
# do NOT run `wrangler d1 create` again.
npm run db:migrate:local
npm run db:seed:local   # first time only — if it fails with UNIQUE constraint, the data is already there, skip it
npm run build
npx wrangler pages dev dist --ip 0.0.0.0 --port 8788
# PC: http://localhost:8788 — phone on the same Wi-Fi: http://<PC-IP>:8788
# admin: http://localhost:8788/admin  (login with the password above)
# (Plain `npm run dev` also works on http://localhost:4321 for a quick look;
# it uses the same local D1 through the Cloudflare adapter.)
```

Local D1 lives in `.wrangler/state/` (gitignored). To reset local data, delete that folder and re-run migrate + seed.

`npm run build` produces `dist/` + `_worker.js`. Serve the built site locally with `npx wrangler pages dev dist --port 8788`.

## Push manually to GitHub

The repo already exists — do NOT create a new one. Copy the new files into your local repo folder (the folder that already has `.git` in it), then:

```bash
git add -A
git commit -m "Restyled green design: Deck slideshow, PT Serif, sample data"
git push origin main
```

Repo: **https://github.com/Nadir5423/Islami-Public-School-Kuro.git** (account **Nadir5423**, branch `main`). Never commit `.dev.vars`, `.wrangler/` or `node_modules/` — they are gitignored. After pushing, run `npm run db:migrate:remote` for any new migration — do NOT re-seed the remote database (it already holds the live data; re-seeding fails).

## Deploy (summary — full steps in DEPLOY.md)

1. The D1 database `ips-kuro-db` already exists (database_id is in `wrangler.jsonc`). Do NOT create it again. R2 is **not enabled** — skip the bucket; photos live in the repo.
2. The Worker project `islami-public-school-kuro` already exists and deploys from GitHub on every push to `main` (deploy command `npx wrangler deploy`). Do NOT connect it as a Pages project.
3. Bind D1 (`DB`) in the Worker settings, and set secrets `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` (Worker → Settings → Variables and Secrets).
4. Run remote migrations only when a new migration was added: `npm run db:migrate:remote`. Run `npm run db:seed:remote` ONLY on a fresh, empty database — never on the live database (it already has data; re-seeding fails with UNIQUE constraint and must not wipe it).
5. The live domain `https://islami-public-school-kuro.nadirahmad5423.workers.dev` is already set in `public/sitemap.xml` and `public/robots.txt`.

## Admin

- Login: `/admin/login`. Password is the one whose SHA-256 hash is in `ADMIN_PASSWORD_HASH`.
- Change the password: generate a new hash (`npm run admin:hash -- 'NewPassword'`) and update the secret in Cloudflare Worker → Settings → Variables and Secrets, then redeploy.
- Add an item: dashboard → table → Add form → Save. Remove: Delete. Hide without deleting: Published off (where shown).
- Add a photo: put the file in `public/images/<folder>/` in the repo, push, then paste folder + file name (e.g. `people/arif-hussain.jpg`) into the item's Photo box. The dashboard Upload button needs R2, which is not enabled — it will fail until R2 is enabled and the `ips-kuro-media` bucket is bound.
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

CSP + security headers in `public/_headers`. All output is escaped by Astro; all DB writes go through Drizzle prepared statements; uploads are type/size checked; sessions are httpOnly + Secure + SameSite=Lax, and expire after 7 days. No secrets in the repo.
