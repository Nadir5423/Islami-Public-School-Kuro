# Deploy — Cloudflare free tier, step by step

## 0. What you need

- The project pushed to GitHub (see README).
- A free Cloudflare account.
- Wrangler installed locally (`npm install` in this project installs it).

## 1. Create the D1 database

```bash
npx wrangler d1 create ips-kuro-db
```

Copy the `database_id` from the output into `wrangler.jsonc` (replace `REPLACE_WITH_YOUR_D1_DATABASE_ID`), commit and push.

Apply migrations + seed locally first (already done in README), then remotely:

```bash
npm run db:migrate:remote
npm run db:seed:remote
```

If the seed fails because rows already exist, that means the database was already seeded — do not re-run it blindly; check with:

```bash
npx wrangler d1 execute ips-kuro-db --remote --command "SELECT count(*) FROM announcements;"
```

## 2. Create the R2 bucket

In the Cloudflare dashboard: R2 → Create bucket → name `ips-kuro-media` → Create.
Or with wrangler:

```bash
npx wrangler r2 bucket create ips-kuro-media
```

No public R2 URL is needed — photos are served through the app at `/api/media?key=…`, which checks the key and sets caching headers.

## 3. Create the Cloudflare Pages project

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Choose the GitHub repo (`fypaik2027/IPS` or your repo name) and the `main` branch.
3. Framework preset: **Astro**.
4. Build command: `npm run build`.
5. Build output directory: `dist`.
6. Deploy.

## 4. Bind D1 and R2, set env vars

In the Pages project → Settings → Functions (Bindings in newer dashboards):

- D1 database binding: variable name `DB`, database `ips-kuro-db`.
- R2 bucket binding: variable name `MEDIA`, bucket `ips-kuro-media`.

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
- [ ] Log in at `/admin` with your password; create and delete a test announcement; upload a test photo.
- [ ] Replace the placeholder domain `https://ips-kuro.pages.dev` in `public/sitemap.xml` and `public/robots.txt` with your real Pages domain (or custom domain), commit and push.
- [ ] Confirm with the school: founding year, official email, phone, principal, founders, vision/mission wording, photo consent. Update them in `/admin` (Settings / Principal), not in code.
- [ ] (Optional) Custom domain: Pages → Custom domains → Set up a custom domain. HTTPS is automatic.
- [ ] (Recommended) Cloudflare WAF rate limiting on `/api/admin/login` — 5 requests per minute per IP — as a second layer over the in-app limit (the in-app limit is per isolate, so WAF is the durable one).

## 6. Updating the site later

Push to `main` on GitHub — Cloudflare Pages rebuilds automatically (about 1 minute). D1 data is **not** reset by a redeploy. Run new migrations remotely when you add one:

```bash
npm run db:migrate:remote
```

## 7. If something breaks

- Build fails on Pages: check the build log — usually a missing `database_id` in `wrangler.jsonc` or a TypeScript error. `npm run build` locally reproduces it.
- "Database is not configured" on the contact form / admin: the D1 binding `DB` is missing in Pages settings — re-check step 4 and redeploy.
- "R2 bucket is not configured" on upload: the `MEDIA` binding is missing — same fix.
- Login fails: the `ADMIN_PASSWORD_HASH` value is wrong or was set for Preview only — regenerate it and set it for Production, then redeploy.
