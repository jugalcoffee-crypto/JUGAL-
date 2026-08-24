# Jugal Coffee Estate — Order & Roast Floor

A web app for order ticketing + delivery tracking + green→roasted→packed
bean inventory, all shared live across your team, from any device.

This guide takes you from this folder to a real, working website — no
coding experience assumed. It takes about 15–20 minutes the first time.

---

## What you're setting up

- **Supabase** (free) — the database that stores your orders and inventory,
  shared across everyone who uses the app.
- **Vercel** (free) — hosts the website itself and gives you a URL. You can
  later point your own domain (e.g. `jugalcoffee.com`) at it.
- **GitHub** (free) — holds your code so Vercel can deploy it. (You can skip
  this and drag-and-drop deploy instead — see the alternative at the bottom.)

---

## Step 1 — Create the database (Supabase)

1. Go to [supabase.com](https://supabase.com) and sign up (free tier is fine).
2. Click **New project**. Pick any name (e.g. `jugal-coffee`), set a database
   password (save it somewhere), pick a region close to Nepal (e.g. Singapore),
   and click **Create new project**. Wait ~1 minute for it to spin up.
3. In the left sidebar, open **SQL Editor** → **New query**.
4. Open the file `supabase/schema.sql` from this project, copy all of it,
   paste it into the SQL editor, and click **Run**. This creates the one
   table the app needs.
5. In the left sidebar, open **Project Settings** → **API**. You'll see:
   - **Project URL** — looks like `https://xxxxxxxx.supabase.co`
   - **anon public** key — a long string under "Project API keys"
   Keep this tab open, you'll need both in the next step.

## Step 2 — Connect the app to your database

1. In this project folder, copy `.env.example` to a new file named `.env`.
2. Paste in your Project URL and anon public key from Step 1:
   ```
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
3. (Optional) Try it on your own computer first:
   ```
   npm install
   npm run dev
   ```
   Open the URL it prints (usually `http://localhost:5173`). Create a
   coffee type and a test order to confirm it saves properly.

## Step 3 — Put the code on GitHub

1. Create a free account at [github.com](https://github.com) if you don't
   have one.
2. Create a new **empty** repository, e.g. `jugal-coffee-order-floor`.
3. From this project folder, run:
   ```
   git init
   git add .
   git commit -m "Jugal Coffee order & roast floor"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/jugal-coffee-order-floor.git
   git push -u origin main
   ```
   (`.env` is excluded automatically via `.gitignore` — your Supabase key
   for this repo stays private; you'll re-enter it in Vercel next.)

## Step 4 — Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign up with your GitHub account.
2. Click **Add New… → Project**, and import the `jugal-coffee-order-floor`
   repo you just pushed.
3. Vercel auto-detects it's a Vite app — leave the build settings as-is.
4. Before deploying, open **Environment Variables** and add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
5. Click **Deploy**. In about a minute you'll get a live URL like
   `jugal-coffee-order-floor.vercel.app` — this already works from any
   phone, tablet, or computer, anywhere.

## Step 5 — Use your own domain (optional)

1. In your Vercel project, go to **Settings → Domains** and add
   `jugalcoffee.com` (or whichever domain you own).
2. Vercel will show you one or two DNS records to add (usually an `A`
   record and/or a `CNAME`).
3. Log in to wherever you bought the domain (e.g. your registrar), find
   **DNS settings**, and add the records exactly as Vercel shows them.
4. Wait 10 minutes–a few hours for DNS to update. Vercel will show a green
   checkmark once it's live — then `https://jugalcoffee.com` opens the app.

---

## Alternative: skip GitHub, deploy by drag-and-drop

If you'd rather not use GitHub:
```
npm install
npm run build
```
This creates a `dist` folder. Go to [vercel.com/new](https://vercel.com/new),
choose "deploy without Git," and drag the `dist` folder in. You'll still add
the two `VITE_SUPABASE_*` environment variables in the project settings, then
redeploy so the build picks them up.

---

## Day-to-day use

- Anyone opens the URL, enters their **name** and **station** (Order Desk,
  Roasting, Packing, Delivery, Admin) once — that's stored just in their own
  browser, not shared.
- Orders, coffee types, inventory, and notifications are shared live across
  everyone using the app (refreshes automatically every ~7 seconds, and
  whenever a tab regains focus).

## A note on access control

This app has no login system — anyone with the URL (or domain) can act as
any station and see all orders and stock. That matches how the app works
today, and is fine for an internal team tool on a private link. If you'd
like real staff accounts (so only logged-in employees can use it, and you
can see exactly who did what), that's a follow-up step using Supabase's
built-in authentication — ask and this can be added.

## Changing the app later

All the app's logic and design lives in `src/App.jsx` — one file. Anthropic's
Claude (this same assistant) can make further edits to it any time; just
describe what you'd like changed.
