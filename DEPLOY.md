# Deploy — Cloudflare free tier, step by step

## 0. What you need

- The project pushed to GitHub (see README).
- A free Cloudflare account.
- Wrangler installed locally (`npm install` in this project installs it).

## 1. The D1 database — already exists

Do NOT create the database again. `ips-kuro-db` already exists (database_id is in `wrangler.jsonc`).

Apply migrations locally first (already done in README), then remotely only when a new migration was added:

```bash
npm run db:migrate:remote
```

**Do NOT run `npm run db:seed:remote` on the live database** — it already holds data, and re-seeding fails with a UNIQUE constraint. Seed remotely ONLY on a fresh, empty database. If you need to check what is in the live database:

```bash
npx wrangler d1 execute ips-kuro-db --remote --command "SELECT count(*) FROM announcements;"
```

## 2. R2 — not enabled, not needed

Photos live in the GitHub repo (`public/images/<folder>/`), not in R2. The admin Upload button will fail until R2 is enabled and a bucket is bound — use the repo-folder way instead. If R2 is ever wanted: in the Cloudflare dashboard, R2 → enable R2 (it may ask for a payment method, $0 due) → Create bucket → name `ips-kuro-media`. No public R2 URL is needed — photos are served through the app at `/api/media?key=…`, which checks the key and sets caching headers.

## 3. Create the Cloudflare Worker project (this site is a Worker, not Pages)

1. Cloudflare dashboard → Workers & Pages → Create application → From Git repository.
2. Choose the GitHub repo (`Nadir5423/Islami-Public-School-Kuro`) and the `main` branch, account **Nadir5423**.
3. Project name: `islami-public-school-kuro`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`. Preview command: `npx wrangler preview`.
4. Set the secrets `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` (Worker → Settings → Variables and Secrets).
5. Deploy. Live URL: `https://islami-public-school-kuro.nadirahmad5423.workers.dev`.
6. After every new migration, run `npm run db:migrate:remote` (and `npm run db:seed:remote` only on a fresh database — never on the live database).

## 4. Bind D1 and R2, set env vars

In the Worker → Settings → Variables and Secrets (D1 binding is under Settings → Bindings in newer dashboards):

- D1 database binding: variable name `DB`, database `ips-kuro-db`.
- R2 bucket binding (only if R2 is ever enabled): variable name `MEDIA`, bucket `ips-kuro-media`. R2 is not enabled now — the binding in `wrangler.jsonc` does nothing until the bucket exists.

In Settings → Environment variables (set for **Production** and **Preview**):

- `ADMIN_PASSWORD_HASH` — SHA-256 hex of your admin password. Generate locally:
  ```bash
  npm run admin:hash -- 'YourStrongPasswordHere'
  ```
  Paste only the hex output. Never put the plain password in the repo or in a variable value that is the password itself.
- `SESSION_SECRET` — a long random string:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

Then **Redeploy** (Deployments → Retry deployment, or push a small commit).

## 5. Post-deploy checklist

- [ ] Open the site — Home, About, Academics, Achievements, Alumni, News, Gallery, Contact, History all load.
- [ ] Submit a test enquiry on `/contact` — you should get a reference number (e.g. `IPS-…`).
- [ ] Log in at `/admin` with your password; create and delete a test announcement. (Photo upload needs R2 — use the repo-folder way instead: add the file to `public/images/<folder>/`, push, paste folder + file name in the admin Photo box.)
- [ ] The live domain is `https://islami-public-school-kuro.nadirahmad5423.workers.dev` — already set in `public/sitemap.xml` and `public/robots.txt`.
- [ ] Confirm with the school: founding year, official email, phone, principal, founders, vision/mission wording, photo consent. Update them in `/admin` (Settings / Principal), not in code.
- [ ] (Optional) Custom domain: Worker → Settings → Domains → Set up a custom domain. HTTPS is automatic.
- [ ] (Recommended) Cloudflare WAF rate limiting on `/api/admin/login` — 5 requests per minute per IP — as a second layer over the in-app limit (the in-app limit is per isolate, so WAF is the durable one).

## 6. Updating the site later

Push to `main` on GitHub — the Worker rebuilds automatically from the repo (about 1 minute). D1 data is **not** reset by a redeploy. Run new migrations remotely when you add one:

```bash
npm run db:migrate:remote
```

## 7. If something breaks

- Build fails on the Worker: check the build log — usually a missing `database_id` in `wrangler.jsonc` or a TypeScript error. `npm run build` locally reproduces it.
- "Database is not configured" on the contact form / admin: the D1 binding `DB` is missing in the Worker settings — re-check step 4 and redeploy.
- "R2 bucket is not configured" on upload: R2 is not enabled — use the repo-folder way for photos instead (see step 2).
- Login fails: the `ADMIN_PASSWORD_HASH` value is wrong or was set for Preview only — regenerate it and set it for Production, then redeploy.
