# Deploying Bogcha for FREE — Render + Neon

- **Neon** — free, always-available PostgreSQL (no card).
- **Render** — free web service that builds the SPA and runs the Express API.

> Free-tier note: the Render service sleeps after ~15 min idle, so the first
> request after idling takes ~30–50s to wake. Open the URL a minute before your
> viva/demo and it stays warm. This is acceptable for the coursework.

Everything is driven by `render.yaml` at the repo root — Render reads it automatically.

## 1. Database — Neon
1. Sign up at https://neon.tech (free) and create a project (region near you).
2. In **SQL Editor**, paste the contents of `db/schema.sql` and run it (creates all 17 tables). No `psql` needed.
3. Copy the **connection string** (starts `postgresql://...`). Make sure it ends with `?sslmode=require`.

## 2. Push your code to GitHub (required by the brief anyway)
```bash
cd "C:\Users\user\Documents\Codex\bogcha-coursework"
gh repo create bogcha-coursework --private --source . --remote origin
git push -u origin main
```
(Or create the repo on github.com and `git remote add origin <url>` then push.)

## 3. Deploy on Render
1. Sign up at https://render.com (free) and connect your GitHub.
2. **New → Blueprint**, pick your `bogcha-coursework` repo. Render detects `render.yaml`.
3. When prompted, set the two secret env vars (the blueprint marks them `sync:false`):
   - `DATABASE_URL` = your Neon connection string (with `?sslmode=require`).
   - `IDENTITY_KEY` = run `openssl rand -base64 32` locally and paste the output.
   `JWT_SECRET` is generated automatically.
4. Click **Apply**. Render builds (`npm ci` + Vite build) and starts the API.

## 4. Seed demo data (once)
Easiest: in Neon's SQL Editor run `db/schema.sql` (done in step 1), then from your
machine point the seed at Neon and run it:
```bash
cd server
# PowerShell: set env just for this command
$env:DATABASE_URL="<neon-url>"; $env:PGSSLMODE="require"; npm run seed
```
(Then unset them / they only applied to that shell.)

## 5. Verify
- `https://bogcha.onrender.com/api/health` → `{"status":"ok","db":"ok"}`
- `https://bogcha.onrender.com/` → login page over **HTTPS** (padlock).
- Log in with the seeded admin and check the dashboard loads from Neon.

## Report evidence (section 3)
Render **Environment** tab (secrets kept out of git), the build/deploy logs, the
Neon dashboard showing SSL required, and the HTTPS padlock. In §3, note that TLS
termination + routing are handled by Render's platform, and contrast with a
self-managed Nginx + PM2 + Let's Encrypt setup.

---
Prefer Azure instead? See `docs/deploy-azure.md`. The app code is identical —
only the hosting steps differ.
