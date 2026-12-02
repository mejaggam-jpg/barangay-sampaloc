# Barangay Sampaloc I — Static HTML + Supabase Edition

Zero-PHP, static HTML/CSS/JS version of the Barangay Sampaloc I Information & Document Management System, ready for **GitHub + Supabase + Vercel**.

## Quick Deploy Guide

### 1. Set Up Supabase (Database)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of `database/supabase_schema.sql`, and click **Run**.
3. Go to **Project Settings → API** and copy your **Project URL** and **anon / public key**.
4. Open `assets/js/supabase-config.js` and paste them into `window.SUPABASE_URL` and `window.SUPABASE_ANON_KEY`.

> **Tip:** If you leave `supabase-config.js` blank, the site automatically runs in **Local Demo Mode** using browser `localStorage` pre-seeded with all Barangay Sampaloc I records.

### 2. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: Barangay Sampaloc I static HTML + Supabase"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/barangay-sampaloc.git
git push -u origin main
```

### 3. Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import your GitHub repository.
2. Leave **Framework Preset** as `Other`, **Build Command** empty, and **Output Directory** as `.`.
3. Click **Deploy**.

## Default Demo Accounts
- **Admin Portal:** Username `admin` | Password `1234`
- **Citizen Portal:** Resident ID `RS-00812` (or `maria.santos@email.com`) | PIN `1234`
