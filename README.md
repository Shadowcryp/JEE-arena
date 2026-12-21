# ⚡ JEE Arena

A JEE practice site for two people. Play solo (practice / mock tests) or **battle online — you on
your phone, your friend on theirs, invited by a link.**

229 questions across Physics, Chemistry and Maths, every one with 4 options and a worked explanation —
including 31 PYQ-style questions (JEE Main / Advanced, memory-based).

---

## 1. Play a live battle (two phones)

The battle needs the small Node server in this folder — no dependencies, no database, just Node.

```bash
cd jee-arena
node server.js            # → http://localhost:3000
```

Open `http://localhost:3000` in a browser and you're in. Battle flow:

1. Tap **⚔ Battle** in the sidebar → type your name → **Create battle & get invite link**.
2. Send the link (WhatsApp / anywhere) or share the 5-character code with your friend.
3. Your friend opens the link, types their name, taps **Join the battle**.
4. Both tap **I'm ready** → 3-2-1 countdown → same question on both phones at the same time.
5. **100 points** for a correct answer + up to **50 speed bonus** for answering fast. Wrong or no
   answer = 0. The correct answer and explanation are revealed, then the next question loads.
6. After the last question the winner is announced, with a question-by-question recap, and a
   **Rematch** button.

The host can change the rules in the lobby: **5 / 10 / 15 / 20 questions**, **15 / 25 / 45 / 60
seconds per question**, and **all questions vs PYQ only**.

### Playing from two different phones (different Wi-Fi or mobile data)

`localhost` only works on the computer running the server, so for two phones you need the server
reachable by both. Two easy ways:

**A. Same Wi-Fi (no setup).** Find your computer's local IP (`ipconfig` on Windows, `ifconfig` or
`ip addr` on Mac/Linux — looks like `192.168.1.7`), then open `http://192.168.1.7:3000` on both
phones. The invite link is generated from whatever address you opened, so it will just work.

**B. Deploy it free (works on any network).** The server is a plain Node app with zero dependencies,
so it runs as-is on Render / Railway / Fly.io / a VPS:

- Render → **New → Web Service** → upload this folder → Build command: *(none)* → Start command:
  `node server.js`. Render sets `PORT` automatically and the server respects it.
- Then share the public URL and battle from anywhere on mobile data.

> Note: rooms live in memory. If the server restarts, active battles end (start a new one).

---

## 2. Solo use (no server needed)

Open **`jee-arena.html`** — the whole app in one file, offline, no server, no internet.
Battle obviously needs the server, but everything else works from the file.

| File | What it is |
|---|---|
| `jee-arena.html` | Whole app bundled into one file (offline solo use) |
| `index.html` | App shell + styles — this is what the server serves at `/` |
| `data.js` | All 229 questions (shared by the browser and the server) |
| `app.js` | Practice, mock tests, XP, leaderboard, progress, question bank, battle client |
| `server.js` | Battle server: rooms, invite links, live question sync, scoring (zero deps) |
| `build.py` | `python3 build.py` → rebuilds `jee-arena.html` from `index.html` + `data.js` + `app.js` |

---

## What's inside (solo modes)

- **Practice** — instant feedback, explanation after every question, streak bonuses.
- **Mock test** — no feedback until the end, optional countdown, answer sheet, full score.
- **Two profiles** — hit **⇄** in the sidebar to switch between you and your friend.
- **Leaderboard** — head-to-head XP race + subject-wise accuracy.
- **My progress** — XP/level, weakest and strongest chapters, activity chart, session history.
- **Question bank** — browse/search all 229 questions, filter by subject or PYQ only.
- Filters everywhere: subject, difficulty (Warm-up / Main / Advanced), **PYQ only**, length.

Keyboard: `1`–`4` to answer, `Enter` for next, `←` `→` in a mock test.

## Question bank

229 questions: Physics 70, Chemistry 69, Maths 90. 31 are tagged **PYQ** with a year badge
(memory-based, representative of past JEE Main / Advanced patterns).

Add your own to `data.js`:

```js
{ s:"Physics", c:"Thermodynamics", lvl:2, pyq:true, yr:"2024",
  q:"Question text?",
  o:["Option A","Option B","Option C","Option D"],
  a:1,                       // index of the correct option
  e:"One-line explanation." },
```

Then `python3 build.py` (or just restart the server — it re-reads `data.js` on boot).

## How the battle server works (short version)

- `POST /api/create` → makes a room, returns a 5-char code + private player token.
- `POST /api/join` → adds the second player (third person gets "battle already full").
- `GET /api/events` → Server-Sent Events stream; every player gets a personalised state view that
  **never includes the correct answer until the reveal**.
- `POST /api/answer` → locks in a choice; when both have answered (or the timer runs out) the round
  is scored, revealed for 4.5 s, then the next question starts.
- `POST /api/ready`, `/api/settings`, `/api/rematch`, `/api/leave` → lobby + rematch control.
- Rooms are deleted after 2 hours, or 45 min after everyone leaves.
- Reloading mid-battle rejoins your seat automatically (your token is kept in `localStorage`).

## Notes

- Solo progress/XP is stored in the browser's `localStorage` (per device).
- Battle scores are not added to your solo XP — battles are their own thing.
- In the Arena in-app preview, storage is sandboxed, so solo progress won't persist between reloads.
