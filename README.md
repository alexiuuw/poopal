# 👑 PooPal — Colorful Poo Tracker & Year Wrapped

A colorful, intuitive web app where you and your friends can track your poos and get fun **Monthly & Yearly Wrapped Overviews** — zero build tools or dependencies required!

## Features
- **Cartoon Consistency Picker**: 7 custom, colorful cartoon characters representing the Bristol Stool Scale (*Pebble Party* through *Splash Zone*).
- **Quick Logging**: Pick date & time, rate 1–5 stars, add optional tags/notes, and tap **📍 Auto** to detect your location via GPS (with automatic reverse-geocoding + quick preset chips).
- **Friend Profiles & Squad Leaderboard**: Switch between friends, add new friends with custom avatars & colors, and compare stats across the whole squad.
- **Monthly & Yearly Overviews + ✨ Wrapped Story**: Top Month, Best Month, Worst Month, Top Day, Best Rated Day, Favorite Throne, Golden Ratio, Longest Streak, colorful charts, and a Spotify-Wrapped-style slide recap.
- **Flexible Storage**:
  1. **☁️ Supabase Cloud Sync** (recommended for GitHub Pages — 24/7 free cloud database + live friend sharing + mobile GPS!)
  2. **🟢 Local Python + SQLite** (`python3 server.py`)
  3. **💾 Browser `localStorage`** fallback + JSON Export/Import

---

## Free 24/7 Setup: GitHub Pages + Supabase

### Part 1: Set Up Supabase (Free Cloud Database)
1. Go to [supabase.com](https://supabase.com), click **Start your project**, and sign in (e.g. with GitHub).
2. Click **New project**, pick a name like `poopal`, set a database password, pick the region closest to you, and click **Create new project** (takes ~1–2 minutes).
3. In the left sidebar, open **SQL Editor** → **New query**.
4. Open [supabase-setup.sql](supabase-setup.sql), copy the entire file, paste it into the SQL Editor, and click **Run**. You should see `Success. No rows returned`.
5. In the left sidebar, go to **Project Settings** (gear icon) → **API** (or **Data API** / **API Keys**):
   - Copy your **Project URL** (looks like `https://abcdefghijkl.supabase.co`).
   - Copy your **Publishable key** (or `anon` `public` key).
6. Open `docs/config.js` and paste both values inside the quotes:
   ```js
   export const SUPABASE_URL = "https://YOUR-PROJECT-ID.supabase.co";
   export const SUPABASE_ANON_KEY = "YOUR-PUBLISHABLE-OR-ANON-KEY";
   ```

### Part 2: Host on GitHub Pages (Free 24/7 HTTPS Website)
1. Create a new repository on GitHub (e.g., `poopal`) and push this folder to it.
2. In your GitHub repo, go to **Settings** → **Pages**.
3. Under **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` and folder **`/docs`**
   - Click **Save**.
4. Wait ~1 minute and refresh the Pages settings — GitHub will show your live link:
   `https://<your-username>.github.io/<repo-name>/`
5. Open it on your phone! You should see **☁️ Supabase Cloud Sync** at the top right. Share the link with your friends and start tracking!

---

## Optional: Run Locally with Python
```bash
python3 server.py
```
Then open **http://localhost:8080** in your browser.
