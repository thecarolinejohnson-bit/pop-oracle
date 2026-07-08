# Pop Oracle Speaks ♡

A carnival fortune-teller machine that connects to your Spotify, reads your aura from your actual listening data, and prints you a downloadable fortune card sized for Instagram Stories (1080×1920).

**How it works:** you tap in → log in with Spotify → the app pulls your top artists, tracks, and genres → a serverless function asks Claude to write your personalized aura reading → the crystal ball reveals it → you save or share the card.

Nothing is stored. Your data lives only in your browser for the duration of the reading.

---

## Setup (about 10 minutes)

### 1. Create a Spotify developer app (free)

1. Go to https://developer.spotify.com/dashboard and log in with your normal Spotify account.
2. Click **Create app**. Name it anything (e.g. "Pop Oracle").
3. Under **Redirect URIs**, add BOTH of these (you'll add your real Vercel URL after deploying):
   - `http://localhost:5173/`
   - `https://YOUR-PROJECT.vercel.app/` (come back and add this after step 3)
4. Check **Web API**, save.
5. Copy the **Client ID** from the app's settings page.

> Note: while your Spotify app is in "Development mode," only users you manually add under **User Management** can log in (up to 25 people). That's you + friends. To open it to everyone, you'd request Extended Quota from Spotify later.

### 2. Get an Anthropic API key

1. Go to https://console.anthropic.com → API Keys → create one.
2. This powers the AI-written fortunes. Each reading costs a fraction of a cent.

### 3. Deploy to Vercel (free)

1. Push this folder to a GitHub repo (or drag-and-drop the folder at https://vercel.com/new).
2. In Vercel: **Add New Project** → import the repo. Framework preset: **Vite** (auto-detected).
3. Before deploying, add two Environment Variables:
   - `VITE_SPOTIFY_CLIENT_ID` = your Spotify Client ID
   - `ANTHROPIC_API_KEY` = your Anthropic key
4. Deploy. Copy your live URL (e.g. `https://pop-oracle.vercel.app`).
5. Go back to the Spotify dashboard and add `https://pop-oracle.vercel.app/` (with the trailing slash) as a Redirect URI.

Done. Open the URL, tap in, get read.

### Local development

```bash
npm install
cp .env.example .env   # fill in your values
npm run dev            # runs at http://localhost:5173
```

Heads up: the `/api/fortune` function only runs on Vercel's infrastructure. For local testing of the full flow, use `npx vercel dev` instead of `npm run dev` (it runs the serverless function locally too).

---

## About "share to Instagram"

Instagram doesn't allow websites to post directly to a user's account (their API only allows that for approved Business accounts). So the app does the next best thing, which is what most viral "share your results" sites do:

- **On phones:** the "share to story" button opens the native share sheet with the card image attached — the user taps Instagram → Story. Two taps.
- **On desktop:** it downloads the PNG (already sized 1080×1920 for Stories).

## Project structure

```
├── api/fortune.js        # Serverless function → Anthropic API (keeps your key secret)
├── src/
│   ├── App.jsx           # The machine: marquee, window, crystal ball, panel
│   ├── spotify.js        # Spotify PKCE login + top artists/tracks/genres
│   ├── fortuneCard.js    # Renders the 1080×1920 fortune card PNG
│   ├── styles.css        # The pink booth aesthetic
│   └── main.jsx
├── index.html
└── package.json
```

## Ideas for later

- A "time range" toggle (last month / 6 months / all time — Spotify supports all three)
- Tarot-style card pull before the reading
- Sound: a little chime when the fortune reveals
- OG image + meta tags so the link itself previews nicely when shared
