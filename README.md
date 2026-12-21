# ⚡ JEE Arena v2

A production-grade JEE Main & Advanced prep platform: Bento home dashboard, **20,829 questions**
(20,000 parametric PYQ-pattern + 600 Section-B numericals + 229 hand-written), NTA-style +4/−1 mock
tests, SM-2 spaced-repetition mistake notebook, chapter mastery heatmap, real accounts with cloud sync,
global ELO leaderboard, and live **1v1 WebSocket battles** with quick matchmaking.

## Quick start

```bash
npm install
npm start            # → http://localhost:3000
```

Open the printed link on both phones (same Wi-Fi) or deploy it (any network) and battle over mobile data.

| File | What it is |
|---|---|
| `index.html` | App shell + full dark UI (Bento home, NTA mock, palette, bottom nav, auth modal) |
| `data.js` | 229 curated questions + 20,000 parametric PYQ-pattern engine + 600 numericals |
| `app.js` | All client logic: dashboard, practice, mocks, SM-2, heatmap, auth/sync, WS battles |
| `server.js` | HTTP API + WebSocket server: auth, sync, leaderboard, rooms, matchmaking, ELO |
| `splash.js` | 18-second 3D motivational short film (offline, zero deps) + Settings → Replay intro |

## Features

- **🏠 Bento dashboard** — greeting, XP/level bar, streak, today's goal, quick actions, due reviews,
  weakest chapters, global top-5, question of the day.
- **∑ KaTeX math (v3 engine)** — chunk-based Unicode→LaTeX renderer: formulas, integrals,
  vectors, units and chemical equations render as crisp LaTeX (CDN, graceful
  plain-text fallback offline). Verified 0 errors / ~8.9k strings against strict KaTeX.
- **📋 NTA CBT mocks** — Physics/Chemistry/Maths tabs, Section A (MCQ) + B (numerical),
  color-coded question palette (answered / not answered / marked / answered & marked),
  Save & Next / Mark for Review / Clear, live +4/−1 score, section-wise report card.
- **📕 SM-2 mistake notebook** — misses resurface at 1d → 3d → 7d → mastered; due/scheduled/
  mastered tabs, review sessions, practice-anything-early.
- **🗺 Mastery heatmap** — per-chapter accuracy × volume × avg time/question + activity chart.
- **👤 Accounts & sync** — username/password (scrypt) + optional Google OAuth; XP, answers,
  SM-2 state, sessions and battles merge across devices (SQLite, `JEE_DB_PATH`).
- **🏆 Global leaderboard** — ELO (K=32) for rated 1v1s, XP ladder, tiers
  🌱 Rookie → ⚔ Aspirant → 🔥 Topper → 💎 Ranker → 👑 AIR 1, streaks, W/L/D.
- **⚔ Live battles** — WebSocket sync (<100 ms), typing/thinking indicators, auto-reconnect with
  backoff (SSE fallback), private invite-link rooms + **quick matchmaking**, post-match
  **Speed vs Accuracy** SVG graph + round recap, ELO + XP on rated games.
- **📱 Mobile app feel** — bottom nav, More sheet, slide-over palette, safe-area padding,
  zero horizontal overflow.
- **Kept from v1** — hints, rough scratchpad, sounds, confetti, motivation lines, 3D intro,
  guest profiles A/B with full offline mode.

## Battle flow

1. **Battle → Quick match** (anyone online) or **Create private battle** → share link/code.
2. Both tap **I'm ready** → 3-2-1 → same question, same timer, both phones.
3. **100 pts + up to 50 speed bonus** per correct answer. Reveal + explanation, next round.
4. Result screen: winner, ELO swing, Speed-vs-Accuracy graph, recap, **Rematch**.

Reloading mid-battle rejoins automatically; dropped sockets reconnect without losing rounds.

## Environment

See [`.env.example`](.env.example). Key vars:

| Var | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP + WebSocket port (Render sets it) |
| `JEE_DB_PATH` | `./jee-arena.db` | SQLite file. On Render, attach a Disk at `/data` and set `/data/jee-arena.db`. Falls back to memory if unwritable (clients keep local copies). |
| `GOOGLE_CLIENT_ID` | _(unset)_ | Web OAuth client ID → enables "Continue with Google". |

## Deploy (Render)

`render.yaml` is included: build `npm install`, start `node server.js` (Node 20).
For persistent accounts/leaderboard, add a **Disk** mounted at `/data`.
Docker: `docker build -t jee-arena . && docker run -p 7860:7860 jee-arena`.

## API sketch

- Auth: `POST /api/auth/{register,login,google,logout}`, `GET /api/auth/me`, `GET /api/config`
- Sync: `GET|POST /api/sync` (Bearer token; deep-merges answered/mistakes/sessions/days/battles)
- Board: `GET /api/leaderboard?sort=elo|xp&limit=50`
- Battle REST: `/api/{create,join,answer,ready,settings,rematch,leave,peek,events,health}`
- Queue: `/api/queue/{join,leave,status}`
- WS `/ws`: `hello` → `welcome|state`; `answer|ready|settings|rematch|leave|typing|queue_join|queue_leave|ping`

## Notes

- Solo + guest mode work fully offline as `file://`; server features need `npm start`.
- Battles are rated only when **both** players are signed in; guests still earn local XP/history.
- KaTeX + Google scripts are CDN with offline fallbacks — the app never hard-depends on them.
- Hardened server: whitelisted static files (DB/source never served), per-IP auth
  rate limiting (30/min), scrypt password hashing, `nosniff` headers.
