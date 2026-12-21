/* ============================================================
   JEE Arena v2 — battle + accounts + leaderboard server
   - HTTP API (auth, sync, leaderboard, battles)
   - WebSocket live battles (/ws) with matchmaking + typing
   - SSE fallback (/api/events) for old clients / restrictive nets
   - SQLite persistence via node:sqlite (zero native deps),
     with automatic in-memory fallback if the DB is unavailable.
   Run:  npm start   (PORT env respected, default 3000)
   ============================================================ */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const { QUESTIONS } = require("./data.js");

let WebSocketServer = null;
try {
  ({ WebSocketServer } = require("ws"));
} catch (e) {
  console.warn("[arena] 'ws' package not found — WebSocket disabled, SSE fallback only. Run: npm install");
}

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;
const DB_PATH = process.env.JEE_DB_PATH || path.join(__dirname, "jee-arena.db");
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();

const LEVEL_TIME_SEC = { 1: 45, 2: 90, 3: 150 };
const REVEAL_MS = 5000;
const COUNTDOWN_MS = 3200;
const ROOM_TTL_MS = 2 * 3600 * 1000;
const ROOM_IDLE_MS = 45 * 60 * 1000;
const SESSION_DAYS = 30;
const QUEUE_MAX_WAIT_MS = 120000;

/* ============================================================
   Rank tiers (shared logic with client)
   ============================================================ */
function tierForElo(elo) {
  elo = Number(elo) || 1000;
  if (elo >= 1600) return { name: "AIR 1", icon: "👑", min: 1600, next: null };
  if (elo >= 1400) return { name: "Ranker", icon: "💎", min: 1400, next: 1600 };
  if (elo >= 1200) return { name: "Topper", icon: "🔥", min: 1200, next: 1400 };
  if (elo >= 1000) return { name: "Aspirant", icon: "⚔", min: 1000, next: 1200 };
  return { name: "Rookie", icon: "🌱", min: 0, next: 1000 };
}
function eloDelta(playerElo, oppElo, score) {
  const K = 32;
  const expected = 1 / (1 + Math.pow(10, (oppElo - playerElo) / 400));
  return Math.round(K * (score - expected));
}

/* ============================================================
   Database — node:sqlite with in-memory fallback
   ============================================================ */
const mem = {
  users: new Map(),       // id -> user
  usersByName: new Map(), // lower(username) -> id
  usersByGoogle: new Map(),
  sessions: new Map(),    // token -> {userId, expires}
  progress: new Map(),    // userId -> json string
  battles: [],
  seq: 1
};

let db = null;
let dbMode = "memory";
try {
  const { DatabaseSync } = require("node:sqlite");
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      pass_salt TEXT, pass_hash TEXT,
      google_sub TEXT UNIQUE,
      xp INTEGER DEFAULT 0, elo INTEGER DEFAULT 1000,
      wins INTEGER DEFAULT 0, losses INTEGER DEFAULT 0, draws INTEGER DEFAULT 0,
      streak INTEGER DEFAULT 0, best_streak INTEGER DEFAULT 0,
      last_active TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user_id INTEGER NOT NULL,
      expires_at TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS progress (
      user_id INTEGER PRIMARY KEY, data TEXT, updated_at TEXT
    );
    CREATE TABLE IF NOT EXISTS battles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT, p1 TEXT, p2 TEXT, winner TEXT,
      p1_score INTEGER, p2_score INTEGER, elo_delta INTEGER, created_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_users_elo ON users(elo DESC);
    CREATE INDEX IF NOT EXISTS idx_users_xp ON users(xp DESC);
  `);
  dbMode = "sqlite:" + DB_PATH;
} catch (e) {
  console.warn("[arena] SQLite unavailable (" + (e && e.message) + ") — using in-memory store.");
  db = null;
}

const nowISO = () => new Date().toISOString();
const todayKey = () => new Date().toISOString().slice(0, 10);

function dbCreateUser({ username, salt, hash, googleSub }) {
  const created = nowISO();
  if (db) {
    const r = db.prepare(
      "INSERT INTO users (username, pass_salt, pass_hash, google_sub, created_at, last_active) VALUES (?,?,?,?,?,?)"
    ).run(username, salt || null, hash || null, googleSub || null, created, created);
    return dbGetUserById(Number(r.lastInsertRowid));
  }
  const id = mem.seq++;
  const u = { id, username, pass_salt: salt || null, pass_hash: hash || null, google_sub: googleSub || null,
    xp: 0, elo: 1000, wins: 0, losses: 0, draws: 0, streak: 0, best_streak: 0, last_active: created, created_at: created };
  mem.users.set(id, u);
  mem.usersByName.set(username.toLowerCase(), id);
  if (googleSub) mem.usersByGoogle.set(googleSub, id);
  return { ...u };
}
function dbGetUserById(id) {
  if (db) {
    const r = db.prepare("SELECT * FROM users WHERE id=?").get(Number(id));
    return r || null;
  }
  return mem.users.get(Number(id)) || null;
}
function dbGetUserByName(name) {
  if (db) {
    return db.prepare("SELECT * FROM users WHERE lower(username)=lower(?)").get(name) || null;
  }
  const id = mem.usersByName.get(String(name).toLowerCase());
  return id ? mem.users.get(id) : null;
}
function dbGetUserByGoogle(sub) {
  if (db) return db.prepare("SELECT * FROM users WHERE google_sub=?").get(sub) || null;
  const id = mem.usersByGoogle.get(sub);
  return id ? mem.users.get(id) : null;
}
function dbUpdateUser(id, fields) {
  const keys = Object.keys(fields);
  if (!keys.length) return dbGetUserById(id);
  if (db) {
    const set = keys.map((k) => k + "=?").join(",");
    db.prepare("UPDATE users SET " + set + " WHERE id=?").run(...keys.map((k) => fields[k]), Number(id));
    return dbGetUserById(id);
  }
  const u = mem.users.get(Number(id));
  if (u) Object.assign(u, fields);
  return u;
}
function dbCreateSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const exp = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  if (db) db.prepare("INSERT INTO sessions (token,user_id,expires_at,created_at) VALUES (?,?,?,?)").run(token, userId, exp, nowISO());
  else mem.sessions.set(token, { userId, expires: exp });
  return { token, expires: exp };
}
function dbGetSessionUser(token) {
  if (!token) return null;
  if (db) {
    const s = db.prepare("SELECT * FROM sessions WHERE token=?").get(token);
    if (!s || s.expires_at < nowISO()) return null;
    return dbGetUserById(s.user_id);
  }
  const s = mem.sessions.get(token);
  if (!s || s.expires < nowISO()) return null;
  return mem.users.get(s.userId) || null;
}
function dbDeleteSession(token) {
  if (db) { try { db.prepare("DELETE FROM sessions WHERE token=?").run(token); } catch (e) {} }
  else mem.sessions.delete(token);
}
function dbGetProgress(userId) {
  if (db) {
    const r = db.prepare("SELECT data FROM progress WHERE user_id=?").get(Number(userId));
    return r ? r.data : null;
  }
  return mem.progress.get(Number(userId)) || null;
}
function dbSaveProgress(userId, json) {
  if (db) {
    db.prepare("INSERT INTO progress (user_id,data,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at")
      .run(Number(userId), json, nowISO());
  } else mem.progress.set(Number(userId), json);
}
function dbRecordBattle(row) {
  if (db) db.prepare("INSERT INTO battles (code,p1,p2,winner,p1_score,p2_score,elo_delta,created_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(row.code, row.p1, row.p2, row.winner, row.p1Score, row.p2Score, row.eloDelta, nowISO());
  else { mem.battles.unshift({ ...row, created_at: nowISO() }); mem.battles = mem.battles.slice(0, 500); }
}
function dbLeaderboard(sort, limit) {
  const col = sort === "xp" ? "xp" : "elo";
  if (db) {
    return db.prepare(`SELECT username,xp,elo,wins,losses,draws,streak,best_streak,last_active FROM users ORDER BY ${col} DESC, xp DESC LIMIT ?`).all(Math.min(100, limit || 50));
  }
  return [...mem.users.values()]
    .sort((a, b) => (b[col] - a[col]) || (b.xp - a.xp))
    .slice(0, Math.min(100, limit || 50))
    .map((u) => ({ username: u.username, xp: u.xp, elo: u.elo, wins: u.wins, losses: u.losses, draws: u.draws, streak: u.streak, best_streak: u.best_streak, last_active: u.last_active }));
}
function dbUserRank(userId, sort) {
  const col = sort === "xp" ? "xp" : "elo";
  const meU = dbGetUserById(userId);
  if (!meU) return null;
  if (db) {
    const r = db.prepare(`SELECT COUNT(*)+1 AS rank FROM users WHERE ${col} > ?`).get(meU[col]);
    return r ? r.rank : null;
  }
  return [...mem.users.values()].filter((u) => u[col] > meU[col]).length + 1;
}
function dbCounts() {
  if (db) {
    try {
      const u = db.prepare("SELECT COUNT(*) c FROM users").get();
      const b = db.prepare("SELECT COUNT(*) c FROM battles").get();
      return { users: u.c, battles: b.c };
    } catch (e) { return { users: 0, battles: 0 }; }
  }
  return { users: mem.users.size, battles: mem.battles.length };
}

function publicUser(u) {
  if (!u) return null;
  const tier = tierForElo(u.elo);
  return { id: u.id, username: u.username, xp: u.xp, elo: u.elo, tier: tier.name, tierIcon: tier.icon,
    wins: u.wins, losses: u.losses, draws: u.draws, streak: u.streak, bestStreak: u.best_streak };
}
function touchActivity(u) {
  // daily streak: consecutive-day activity increments streak
  const today = todayKey();
  const last = (u.last_active || "").slice(0, 10);
  let streak = u.streak || 0;
  if (last !== today) {
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    streak = (last === y) ? streak + 1 : 1;
    return dbUpdateUser(u.id, { last_active: nowISO(), streak, best_streak: Math.max(u.best_streak || 0, streak) });
  }
  if (!streak) return dbUpdateUser(u.id, { streak: 1, best_streak: Math.max(u.best_streak || 0, 1) });
  return u;
}

/* password hashing (scrypt, stdlib only) */
function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 32).toString("hex");
  return { salt, hash };
}
function verifyPassword(password, salt, hash) {
  if (!salt || !hash) return false;
  try {
    const h = crypto.scryptSync(String(password), salt, 32).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(h, "hex"), Buffer.from(hash, "hex"));
  } catch (e) { return false; }
}

/* ============================================================
   Rooms (battle state machine)
   ============================================================ */
const rooms = new Map();

const uid = () => crypto.randomBytes(9).toString("hex");
const token = () => crypto.randomBytes(12).toString("hex");
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode() {
  let c;
  do {
    c = "";
    for (let i = 0; i < 5; i++) c += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  } while (rooms.has(c));
  return c;
}

function sanitizeSettings(s) {
  s = s || {};
  const subjects = Array.isArray(s.subjects) && s.subjects.length
    ? s.subjects.filter((x) => ["Physics", "Chemistry", "Maths"].includes(x))
    : ["Physics", "Chemistry", "Maths"];
  const levels = Array.isArray(s.levels) && s.levels.length
    ? s.levels.map(Number).filter((x) => [1, 2, 3].includes(x))
    : [1, 2, 3];
  const count = Math.max(3, Math.min(30, Number(s.count) || 10));
  const rawTimer = s.timer === 0 || s.timer === "0" ? 0 : Number(s.timer);
  const timer = rawTimer === 0 ? 0 : (Number.isFinite(rawTimer) && rawTimer > 0 ? Math.max(15, Math.min(300, rawTimer)) : 0);
  const pyqOnly = !!s.pyqOnly;
  const chapter = typeof s.chapter === "string" && s.chapter.trim() ? s.chapter.trim().slice(0, 60) : "all";
  return { subjects: subjects.length ? subjects : ["Physics", "Chemistry", "Maths"],
    levels: levels.length ? levels : [1, 2, 3], count, timer, pyqOnly, chapter };
}

function newRoom(hostName, settings, hostUserId) {
  const code = makeCode();
  const hostId = uid();
  const room = {
    code, hostId,
    createdAt: Date.now(), lastActivity: Date.now(),
    state: "lobby",
    settings: sanitizeSettings(settings),
    players: {},
    streams: {},       // pid -> Set<SSE res>
    sockets: {},       // pid -> Set<ws>
    typing: {},        // pid -> timestamp of last typing pulse
    questions: [],
    round: 0,
    answers: {},
    roundResult: null,
    history: [],
    endsAt: null,
    roundStartedAt: null,
    roundDurationMs: 0,
    rated: false,
    eloInfo: null,
    timers: []
  };
  addPlayer(room, hostName, hostId, hostUserId);
  rooms.set(code, room);
  return room;
}
function addPlayer(room, name, existingId, userId) {
  const id = existingId || uid();
  room.players[id] = {
    id,
    name: (name || "Player").toString().slice(0, 20),
    token: token(),
    userId: userId || null,
    elo: null,
    score: 0,
    connected: true,
    ready: false,
    lastSeen: Date.now()
  };
  return room.players[id];
}
function getRoom(code) { return rooms.get(String(code || "").toUpperCase().trim()); }

function pickQuestions(room) {
  const s = room.settings;
  let pool = QUESTIONS.filter((q) =>
    s.subjects.includes(q.s) && s.levels.includes(q.lvl) &&
    (!s.pyqOnly || q.pyq) &&
    (s.chapter === "all" || q.c === s.chapter));
  if (pool.length < s.count && s.chapter !== "all") pool = QUESTIONS.filter((q) => q.c === s.chapter);
  if (pool.length < s.count) pool = QUESTIONS.filter((q) => s.subjects.includes(q.s) && s.levels.includes(q.lvl));
  if (pool.length < s.count) pool = QUESTIONS.slice();

  let picked = [];
  if (s.levels.length === 3 && s.count >= 5) {
    const n1 = Math.max(1, Math.round(s.count * 0.25));
    const n3 = Math.max(1, Math.round(s.count * 0.20));
    const n2 = Math.max(1, s.count - n1 - n3);
    const p1 = shuffle(pool.filter((q) => q.lvl === 1)).slice(0, n1);
    const p2 = shuffle(pool.filter((q) => q.lvl === 2)).slice(0, n2);
    const p3 = shuffle(pool.filter((q) => q.lvl === 3)).slice(0, n3);
    picked = [...p1, ...p2, ...p3];
    if (picked.length < s.count) {
      const used = new Set(picked.map((q) => q.id));
      picked = picked.concat(shuffle(pool.filter((q) => !used.has(q.id))).slice(0, s.count - picked.length));
    }
  } else {
    picked = shuffle(pool).slice(0, Math.min(s.count, pool.length));
  }
  return picked.map((q) => {
    if (q.type === "num") {
      return { id: q.id, type: "num", s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: [], a: null, ans: q.ans, e: q.e, pyq: !!q.pyq, yr: q.yr || null };
    }
    const order = shuffle([0, 1, 2, 3].slice(0, q.o.length));
    return { id: q.id, type: "mcq", s: q.s, c: q.c, lvl: q.lvl, q: q.q,
      o: order.map((idx) => q.o[idx]), a: order.indexOf(q.a), ans: null, e: q.e, pyq: !!q.pyq, yr: q.yr || null };
  });
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- state views ---------------- */
function viewFor(room, pid) {
  const players = Object.values(room.players).map((p) => ({
    id: p.id, name: p.name, score: p.score, connected: p.connected, ready: p.ready,
    answered: !!room.answers[p.id],
    typing: !!(room.typing[p.id] && Date.now() - room.typing[p.id] < 4000),
    elo: p.elo, isHost: p.id === room.hostId
  }));
  const q = room.questions[room.round];
  const showQ = room.state === "question" || room.state === "reveal";
  const mine = room.answers[pid];
  const view = {
    code: room.code, state: room.state, hostId: room.hostId,
    settings: room.settings, players,
    round: room.round, total: room.questions.length,
    endsAt: room.endsAt, roundDurationMs: room.roundDurationMs || 0,
    serverNow: Date.now(),
    you: { id: pid, answered: !!mine, choice: mine ? mine.choice : null },
    question: null, roundResult: null, history: room.history, winner: null,
    eloInfo: room.state === "finished" ? room.eloInfo : null
  };
  if (showQ && q) {
    view.question = {
      id: q.id, type: q.type || "mcq", s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: q.o || [], pyq: q.pyq, yr: q.yr,
      a: room.state === "reveal" ? q.a : null,
      ans: room.state === "reveal" ? q.ans : null,
      e: room.state === "reveal" ? q.e : null
    };
  }
  if (room.state === "reveal" && room.roundResult) view.roundResult = room.roundResult;
  if (room.state === "finished") {
    const ps = Object.values(room.players);
    const top = Math.max(...ps.map((p) => p.score));
    const winners = ps.filter((p) => p.score === top);
    view.winner = { ids: winners.map((p) => p.id), names: winners.map((p) => p.name), draw: winners.length > 1, top };
    view.history = room.history;
  }
  return view;
}

function wsSend(ws, obj) {
  try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); } catch (e) {}
}
function broadcast(room) {
  room.lastActivity = Date.now();
  for (const pid of Object.keys(room.players)) {
    const payload = JSON.stringify(viewFor(room, pid));
    const sseSet = room.streams[pid];
    if (sseSet) for (const res of sseSet) { try { res.write(`data: ${payload}\n\n`); } catch (e) {} }
    const wsSet = room.sockets[pid];
    if (wsSet) for (const ws of wsSet) wsSend(ws, { t: "state", state: JSON.parse(payload) });
  }
}
function broadcastTyping(room, fromPid) {
  const msg = JSON.stringify({ t: "typing", playerId: fromPid, at: Date.now() });
  for (const pid of Object.keys(room.players)) {
    if (pid === fromPid) continue;
    const wsSet = room.sockets[pid];
    if (wsSet) for (const ws of wsSet) { try { if (ws.readyState === 1) ws.send(msg); } catch (e) {} }
  }
}

function clearTimers(room) { room.timers.forEach(clearTimeout); room.timers = []; }
function later(room, fn, ms) { const t = setTimeout(fn, ms); room.timers.push(t); return t; }

/* ---------------- game flow ---------------- */
function startCountdown(room) {
  clearTimers(room);
  const players = Object.values(room.players);
  if (players.length < 2) return;
  room.questions = pickQuestions(room);
  room.round = 0;
  room.answers = {};
  room.roundResult = null;
  room.history = [];
  room.eloInfo = null;
  room.rated = false;
  players.forEach((p) => { p.score = 0; });
  room.state = "countdown";
  room.roundDurationMs = COUNTDOWN_MS;
  room.endsAt = Date.now() + COUNTDOWN_MS;
  broadcast(room);
  later(room, () => startRound(room), COUNTDOWN_MS);
}
function startRound(room) {
  clearTimers(room);
  const q = room.questions[room.round];
  if (!q) return finish(room);
  room.answers = {};
  room.roundResult = null;
  room.typing = {};
  room.state = "question";
  const sec = room.settings.timer > 0 ? room.settings.timer : (LEVEL_TIME_SEC[q.lvl] || 90);
  room.roundDurationMs = sec * 1000;
  room.roundStartedAt = Date.now();
  room.endsAt = room.roundStartedAt + room.roundDurationMs;
  broadcast(room);
  later(room, () => endRound(room), room.roundDurationMs);
}
function endRound(room) {
  if (room.state !== "question") return;
  clearTimers(room);
  const q = room.questions[room.round];
  const duration = room.roundDurationMs || 90000;
  const per = {};
  Object.values(room.players).forEach((p) => {
    const a = room.answers[p.id];
    if (!a) { per[p.id] = { choice: null, correct: false, points: 0, ms: null }; return; }
    const correct = q.type === "num"
      ? (Number.isFinite(Number(a.choice)) && Math.abs(Number(a.choice) - Number(q.ans)) <= 0.05)
      : (a.choice === q.a);
    let points = 0;
    if (correct) {
      const remaining = Math.max(0, room.endsAt - a.at);
      points = 100 + Math.round(50 * (remaining / duration));
      p.score += points;
    }
    per[p.id] = { choice: a.choice, correct, points, ms: a.ms };
  });
  room.roundResult = { correctIndex: q.a, correctAns: q.ans, type: q.type || "mcq", qid: q.id, explanation: q.e, per, round: room.round };
  room.history.push({ round: room.round,
    question: { id: q.id, type: q.type || "mcq", s: q.s, c: q.c, q: q.q, pyq: q.pyq },
    correctIndex: q.a, correctAns: q.ans, per });
  room.state = "reveal";
  room.roundDurationMs = REVEAL_MS;
  room.endsAt = Date.now() + REVEAL_MS;
  broadcast(room);
  later(room, () => {
    if (room.round >= room.questions.length - 1) finish(room);
    else { room.round++; startRound(room); }
  }, REVEAL_MS);
}
function finish(room) {
  clearTimers(room);
  room.state = "finished";
  room.endsAt = Date.now();
  applyRating(room);
  broadcast(room);
}
function applyRating(room) {
  if (room.rated) return;
  room.rated = true;
  try {
    const ps = Object.values(room.players);
    if (ps.length < 2) return;
    const [p1, p2] = ps;
    const u1 = p1.userId ? dbGetUserById(p1.userId) : null;
    const u2 = p2.userId ? dbGetUserById(p2.userId) : null;
    const s1 = p1.score, s2 = p2.score;
    const winner = s1 === s2 ? null : (s1 > s2 ? p1.id : p2.id);
    let d1 = 0, d2 = 0;
    if (u1 && u2) {
      const score1 = s1 === s2 ? 0.5 : (s1 > s2 ? 1 : 0);
      d1 = eloDelta(u1.elo, u2.elo, score1);
      d2 = eloDelta(u2.elo, u1.elo, 1 - score1);
      const xp1 = (score1 === 1 ? 60 : score1 === 0.5 ? 30 : 15) + Math.round(s1 / 40);
      const xp2 = (score1 === 0 ? 60 : score1 === 0.5 ? 30 : 15) + Math.round(s2 / 40);
      touchActivity(u1); touchActivity(u2);
      dbUpdateUser(u1.id, { elo: u1.elo + d1, xp: u1.xp + xp1,
        wins: u1.wins + (score1 === 1 ? 1 : 0), losses: u1.losses + (score1 === 0 ? 1 : 0), draws: u1.draws + (score1 === 0.5 ? 1 : 0) });
      dbUpdateUser(u2.id, { elo: u2.elo + d2, xp: u2.xp + xp2,
        wins: u2.wins + (score1 === 0 ? 1 : 0), losses: u2.losses + (score1 === 1 ? 1 : 0), draws: u2.draws + (score1 === 0.5 ? 1 : 0) });
      p1.elo = u1.elo + d1; p2.elo = u2.elo + d2;
    } else {
      // guests still earn local glory; linked player gets XP consolation
      if (u1) dbUpdateUser(u1.id, { xp: u1.xp + 15 + Math.round(s1 / 40) });
      if (u2) dbUpdateUser(u2.id, { xp: u2.xp + 15 + Math.round(s2 / 40) });
    }
    room.eloInfo = { rated: !!(u1 && u2),
      [p1.id]: { delta: d1, elo: u1 ? u1.elo + d1 : null },
      [p2.id]: { delta: d2, elo: u2 ? u2.elo + d2 : null } };
    dbRecordBattle({ code: room.code, p1: p1.name, p2: p2.name,
      winner: winner ? room.players[winner].name : "draw",
      p1Score: s1, p2Score: s2, eloDelta: d1 });
  } catch (e) { console.warn("[arena] rating failed:", e.message); }
}
function submitAnswer(room, pid, choice) {
  if (room.state !== "question") return;
  if (!room.players[pid] || room.answers[pid]) return;
  const q = room.questions[room.round];
  if (q && q.type === "num") {
    const numVal = Number(choice);
    if (!Number.isFinite(numVal)) return;
    choice = numVal;
  } else {
    choice = Number(choice);
    if (!(choice >= 0 && choice <= 3)) return;
  }
  const now = Date.now();
  if (now > room.endsAt) return;
  room.answers[pid] = { choice, ms: now - room.roundStartedAt, at: now };
  broadcast(room);
  const everyone = Object.values(room.players).filter((p) => p.connected);
  if (everyone.length >= 2 && everyone.every((p) => room.answers[p.id])) {
    clearTimers(room);
    later(room, () => endRound(room), 500);
  }
}

/* ---------------- quick-match queue ---------------- */
const queue = []; // {ticket, name, userId, settings, ws?, enqueuedAt}
function queueJoin(name, settings, userId, ws) {
  const ticket = crypto.randomBytes(8).toString("hex");
  const entry = { ticket, name: (name || "Player").toString().slice(0, 20),
    settings: sanitizeSettings(settings), userId: userId || null, ws: ws || null, enqueuedAt: Date.now() };
  // try to pair with the oldest compatible waiter
  const idx = queue.findIndex((q) => q.ticket !== ticket);
  if (idx >= 0) {
    const mate = queue.splice(idx, 1)[0];
    const room = newRoom(mate.name, mate.settings, mate.userId);
    const guest = addPlayer(room, entry.name, null, entry.userId);
    // notify the waiting mate
    const payloadMate = { t: "matched", code: room.code, playerId: room.hostId,
      token: room.players[room.hostId].token, state: viewFor(room, room.hostId) };
    if (mate.ws) wsSend(mate.ws, payloadMate);
    mate.matched = { code: room.code, playerId: room.hostId, token: room.players[room.hostId].token };
    queue.matchedCache = queue.matchedCache || new Map();
    queue.matchedCache.set(mate.ticket, payloadMate);
    setTimeout(() => queue.matchedCache.delete(mate.ticket), 60000);
    broadcast(room);
    return { matched: true, code: room.code, playerId: guest.id, token: guest.token, state: viewFor(room, guest.id) };
  }
  queue.push(entry);
  return { matched: false, ticket, position: queue.length };
}
function queueLeave(ticket) {
  const i = queue.findIndex((q) => q.ticket === ticket);
  if (i >= 0) queue.splice(i, 1);
}
function queueStatus(ticket) {
  if (queue.matchedCache && queue.matchedCache.has(ticket)) {
    const m = queue.matchedCache.get(ticket);
    queue.matchedCache.delete(ticket);
    return { matched: true, ...m };
  }
  const i = queue.findIndex((q) => q.ticket === ticket);
  if (i < 0) return { waiting: false, expired: true };
  return { waiting: true, position: i + 1 };
}
setInterval(() => {
  const now = Date.now();
  for (let i = queue.length - 1; i >= 0; i--) {
    if (now - queue[i].enqueuedAt > QUEUE_MAX_WAIT_MS) {
      const q = queue.splice(i, 1)[0];
      if (q.ws) wsSend(q.ws, { t: "queue_timeout" });
    }
  }
}, 10000).unref();

/* ---------------- cleanup ---------------- */
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    const someoneHere = Object.values(room.players).some((p) => p.connected);
    if (now - room.createdAt > ROOM_TTL_MS || (!someoneHere && now - room.lastActivity > ROOM_IDLE_MS)) {
      clearTimers(room);
      rooms.delete(code);
    }
  }
}, 60000).unref();

/* ============================================================
   HTTP helpers
   ============================================================ */
const STATIC_OK = new Set(["/index.html", "/app.js", "/data.js", "/splash.js"]);
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json"
};
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body), "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff" });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => { data += c; if (data.length > 2e6) req.destroy(); });
    req.on("end", () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); } });
    req.on("error", () => resolve({}));
  });
}
function auth(room, pid, t) {
  const p = room && room.players[pid];
  return !!(p && p.token === t);
}
function bearerUser(req, body) {
  const h = req.headers["authorization"] || "";
  const m = /^Bearer\s+(.+)$/.exec(h);
  const tok = m ? m[1].trim() : (body && body.authToken) || null;
  return tok ? dbGetSessionUser(tok) : null;
}
function validUsername(name) {
  return typeof name === "string" && /^[A-Za-z0-9_]{3,20}$/.test(name.trim());
}

/* simple per-IP rate limiting for auth endpoints (brute-force protection) */
const rateBuckets = new Map();
function rateLimited(req, key, max, windowMs) {
  const ip = (req.socket && req.socket.remoteAddress) || "?";
  const k = key + "|" + ip;
  const now = Date.now();
  let b = rateBuckets.get(k);
  if (!b || now - b.start > windowMs) { b = { start: now, n: 0 }; rateBuckets.set(k, b); }
  b.n++;
  if (rateBuckets.size > 5000) {
    for (const [kk, vv] of rateBuckets) if (now - vv.start > windowMs) rateBuckets.delete(kk);
  }
  return b.n > max;
}

/* progress merge: union of answered, mistakes, sessions, days */
function mergeProgress(serverRaw, client) {
  let server = {};
  try { server = serverRaw ? JSON.parse(serverRaw) : {}; } catch (e) { server = {}; }
  client = client || {};
  const out = {};
  // answered: qid -> {tries, correct, timeMs} (take max tries/correct, sum time)
  out.answered = { ...(server.answered || {}) };
  for (const [qid, a] of Object.entries(client.answered || {})) {
    const s = out.answered[qid] || { tries: 0, correct: 0, timeMs: 0 };
    out.answered[qid] = {
      tries: Math.max(s.tries || 0, a.tries || 0),
      correct: Math.max(s.correct || 0, a.correct || 0),
      timeMs: Math.max(s.timeMs || 0, a.timeMs || 0)
    };
  }
  // mistakes: SM-2 map qid -> entry (keep latest by updatedAt)
  const sm = { ...(server.mistakes || {}) };
  for (const [qid, m] of Object.entries(client.mistakes || {})) {
    const s = sm[qid];
    if (!s || (m.updatedAt || 0) >= (s.updatedAt || 0)) sm[qid] = m;
  }
  // legacy array support
  for (const arr of [server.mistakeList, client.mistakeList]) {
    if (Array.isArray(arr)) for (const qid of arr) {
      if (!sm[qid]) sm[qid] = { qid: Number(qid), ef: 2.5, reps: 0, interval: 1, nextDue: Date.now(), updatedAt: Date.now() };
    }
  }
  out.mistakes = sm;
  // sessions: merge by `at`, keep 60 newest
  const seen = new Set();
  out.sessions = [...(client.sessions || []), ...(server.sessions || [])]
    .filter((s) => { const k = (s && s.at) + "|" + (s && s.total) + "|" + (s && s.correct); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.at - a.at).slice(0, 60);
  // days: max per day
  out.days = { ...(server.days || {}) };
  for (const [d, n] of Object.entries(client.days || {})) out.days[d] = Math.max(out.days[d] || 0, n || 0);
  // battles: merge, keep 30
  const bseen = new Set();
  out.battles = [...(client.battles || []), ...(server.battles || [])]
    .filter((b) => { const k = (b && b.at) + "|" + (b && b.code); if (bseen.has(k)) return false; bseen.add(k); return true; })
    .sort((a, b) => b.at - a.at).slice(0, 30);
  out.updatedAt = Date.now();
  return out;
}

/* ============================================================
   HTTP server
   ============================================================ */
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  const pathname = decodeURIComponent(u.pathname);

  /* ---------- AUTH ---------- */
  if (pathname === "/api/auth/register" && req.method === "POST") {
    if (rateLimited(req, "auth", 30, 60000)) return sendJson(res, 429, { error: "Too many attempts — wait a minute and retry." });
    const b = await readBody(req);
    const username = (b.username || "").trim();
    if (!validUsername(username)) return sendJson(res, 400, { error: "Username must be 3–20 chars (letters, numbers, _)." });
    if (typeof b.password !== "string" || b.password.length < 4) return sendJson(res, 400, { error: "Password must be at least 4 characters." });
    if (dbGetUserByName(username)) return sendJson(res, 409, { error: "That username is taken." });
    const { salt, hash } = hashPassword(b.password);
    let user = dbCreateUser({ username, salt, hash });
    user = touchActivity(user);
    const sess = dbCreateSession(user.id);
    // merge any guest progress the client sends
    if (b.progress) { const merged = mergeProgress(dbGetProgress(user.id), b.progress); dbSaveProgress(user.id, JSON.stringify(merged)); }
    return sendJson(res, 200, { token: sess.token, user: publicUser(user) });
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    if (rateLimited(req, "auth", 30, 60000)) return sendJson(res, 429, { error: "Too many attempts — wait a minute and retry." });
    const b = await readBody(req);
    const user = dbGetUserByName((b.username || "").trim());
    if (!user || !verifyPassword(b.password || "", user.pass_salt, user.pass_hash))
      return sendJson(res, 401, { error: "Wrong username or password." });
    const touched = touchActivity(user);
    const sess = dbCreateSession(user.id);
    return sendJson(res, 200, { token: sess.token, user: publicUser(touched) });
  }

  if (pathname === "/api/auth/google" && req.method === "POST") {
    if (rateLimited(req, "auth", 30, 60000)) return sendJson(res, 429, { error: "Too many attempts — wait a minute and retry." });
    const b = await readBody(req);
    if (!b.idToken) return sendJson(res, 400, { error: "Missing Google credential." });
    try {
      const verifyUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(b.idToken);
      const r = await fetch(verifyUrl);
      const info = await r.json();
      if (!r.ok || !info.sub) return sendJson(res, 401, { error: "Google verification failed." });
      if (GOOGLE_CLIENT_ID && info.aud !== GOOGLE_CLIENT_ID)
        return sendJson(res, 401, { error: "Google client mismatch." });
      let user = dbGetUserByGoogle(info.sub);
      if (!user) {
        let base = (info.name || info.email || "aspirant").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 14) || "aspirant";
        let uname = base, i = 0;
        while (dbGetUserByName(uname)) { i++; uname = (base + i).slice(0, 20); if (i > 50) { uname = "user" + crypto.randomInt(1e6); break; } }
        user = dbCreateUser({ username: uname, googleSub: info.sub });
      }
      user = touchActivity(user);
      const sess = dbCreateSession(user.id);
      if (b.progress) { const merged = mergeProgress(dbGetProgress(user.id), b.progress); dbSaveProgress(user.id, JSON.stringify(merged)); }
      return sendJson(res, 200, { token: sess.token, user: publicUser(user) });
    } catch (e) {
      return sendJson(res, 502, { error: "Could not reach Google. Try username login instead." });
    }
  }

  if (pathname === "/api/auth/me") {
    const b = req.method === "POST" ? await readBody(req) : {};
    const user = bearerUser(req, b) || (u.searchParams.get("token") ? dbGetSessionUser(u.searchParams.get("token")) : null);
    if (!user) return sendJson(res, 401, { error: "Not signed in." });
    const rank = dbUserRank(user.id, "elo");
    const xpRank = dbUserRank(user.id, "xp");
    return sendJson(res, 200, { user: publicUser(user), rank, xpRank, googleEnabled: !!GOOGLE_CLIENT_ID });
  }

  if (pathname === "/api/auth/logout" && req.method === "POST") {
    const b = await readBody(req);
    const h = req.headers["authorization"] || "";
    const m = /^Bearer\s+(.+)$/.exec(h);
    if (m) dbDeleteSession(m[1].trim());
    else if (b.token) dbDeleteSession(b.token);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/config") {
    return sendJson(res, 200, { googleClientId: GOOGLE_CLIENT_ID || null, ws: !!WebSocketServer, db: dbMode.split(":")[0] });
  }

  /* ---------- SYNC ---------- */
  if (pathname === "/api/sync" && (req.method === "GET" || req.method === "POST")) {
    const b = req.method === "POST" ? await readBody(req) : {};
    const user = bearerUser(req, b) || (u.searchParams.get("token") ? dbGetSessionUser(u.searchParams.get("token")) : null);
    if (!user) return sendJson(res, 401, { error: "Sign in to sync." });
    if (req.method === "GET") {
      let data = {};
      try { data = JSON.parse(dbGetProgress(user.id) || "{}"); } catch (e) { data = {}; }
      return sendJson(res, 200, { progress: data, user: publicUser(user) });
    }
    const merged = mergeProgress(dbGetProgress(user.id), b.progress || {});
    dbSaveProgress(user.id, JSON.stringify(merged));
    // xp: server keeps the max (client may have earned offline)
    if (typeof b.xp === "number" && b.xp > user.xp) dbUpdateUser(user.id, { xp: Math.floor(b.xp) });
    touchActivity(dbGetUserById(user.id));
    return sendJson(res, 200, { progress: merged, user: publicUser(dbGetUserById(user.id)) });
  }

  /* ---------- LEADERBOARD ---------- */
  if (pathname === "/api/leaderboard") {
    const sort = u.searchParams.get("sort") === "xp" ? "xp" : "elo";
    const limit = Math.max(5, Math.min(100, Number(u.searchParams.get("limit")) || 50));
    const rows = dbLeaderboard(sort, limit).map((r, i) => {
      const t = tierForElo(r.elo);
      return { rank: i + 1, username: r.username, xp: r.xp, elo: r.elo,
        tier: t.name, tierIcon: t.icon, wins: r.wins, losses: r.losses, draws: r.draws,
        streak: r.streak, bestStreak: r.best_streak, active: (r.last_active || "").slice(0, 10) };
    });
    return sendJson(res, 200, { rows, sort, at: nowISO() });
  }

  /* ---------- QUICK MATCH ---------- */
  if (pathname === "/api/queue/join" && req.method === "POST") {
    const b = await readBody(req);
    const user = bearerUser(req, b);
    const r = queueJoin(b.name || (user && user.username) || "Player", b.settings, user && user.id, null);
    return sendJson(res, 200, r);
  }
  if (pathname === "/api/queue/leave" && req.method === "POST") {
    const b = await readBody(req);
    if (b.ticket) queueLeave(b.ticket);
    return sendJson(res, 200, { ok: true });
  }
  if (pathname === "/api/queue/status") {
    return sendJson(res, 200, queueStatus(u.searchParams.get("ticket")));
  }

  /* ---------- BATTLE (REST) ---------- */
  if (pathname === "/api/create" && req.method === "POST") {
    const b = await readBody(req);
    const user = bearerUser(req, b);
    const room = newRoom(b.name || (user && user.username), b.settings, user && user.id);
    const hostId = room.hostId;
    const hp = room.players[hostId];
    if (user) hp.elo = user.elo;
    return sendJson(res, 200, { code: room.code, playerId: hostId, token: hp.token, state: viewFor(room, hostId) });
  }

  if (pathname === "/api/join" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (!room) return sendJson(res, 404, { error: "No battle with that code. Check the link or create a new one." });
    if (Object.keys(room.players).length >= 2 && !room.players[b.playerId])
      return sendJson(res, 409, { error: "This battle already has two players." });
    if (room.state !== "lobby" && !room.players[b.playerId])
      return sendJson(res, 409, { error: "That battle has already started." });
    const user = bearerUser(req, b);
    let p = room.players[b.playerId];
    if (p) {
      p.connected = true; p.lastSeen = Date.now();
      if (b.name) p.name = String(b.name).slice(0, 20);
      if (user && !p.userId) { p.userId = user.id; p.elo = user.elo; }
    } else {
      p = addPlayer(room, b.name || (user && user.username), null, user && user.id);
      if (user) p.elo = user.elo;
    }
    broadcast(room);
    return sendJson(res, 200, { code: room.code, playerId: p.id, token: p.token, state: viewFor(room, p.id) });
  }

  if (pathname === "/api/events") {
    const code = u.searchParams.get("code");
    const pid = u.searchParams.get("pid");
    const t = u.searchParams.get("token");
    const room = getRoom(code);
    if (!room || !auth(room, pid, t)) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("no such room");
    }
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    res.write("retry: 1500\n\n");
    res.write(`data: ${JSON.stringify(viewFor(room, pid))}\n\n`);
    room.streams[pid] = room.streams[pid] || new Set();
    room.streams[pid].add(res);
    room.players[pid].connected = true;
    room.players[pid].lastSeen = Date.now();
    broadcast(room);
    const ping = setInterval(() => { try { res.write(": ping\n\n"); } catch (e) {} }, 15000);
    req.on("close", () => {
      clearInterval(ping);
      if (room.streams[pid]) {
        room.streams[pid].delete(res);
        if (room.streams[pid].size === 0 && !(room.sockets[pid] && room.sockets[pid].size)) {
          if (room.players[pid]) { room.players[pid].connected = false; room.players[pid].lastSeen = Date.now(); }
          broadcast(room);
        }
      }
    });
    return;
  }

  if (pathname === "/api/answer" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (!room || !auth(room, b.playerId, b.token)) return sendJson(res, 403, { error: "Not in this battle." });
    submitAnswer(room, b.playerId, b.choice);
    room.players[b.playerId].connected = true;
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/ready" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (!room || !auth(room, b.playerId, b.token)) return sendJson(res, 403, { error: "Not in this battle." });
    if (room.state !== "lobby") return sendJson(res, 409, { error: "Battle already running." });
    room.players[b.playerId].ready = b.ready !== false;
    broadcast(room);
    const players = Object.values(room.players);
    if (players.length === 2 && players.every((x) => x.ready))
      setTimeout(() => { if (room.state === "lobby") startCountdown(room); }, 400);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/settings" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (!room || !auth(room, b.playerId, b.token)) return sendJson(res, 403, { error: "Not in this battle." });
    if (b.playerId !== room.hostId) return sendJson(res, 403, { error: "Only the host can change settings." });
    if (room.state !== "lobby") return sendJson(res, 409, { error: "Battle already running." });
    room.settings = sanitizeSettings(b.settings);
    Object.values(room.players).forEach((p) => { p.ready = false; });
    broadcast(room);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/rematch" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (!room || !auth(room, b.playerId, b.token)) return sendJson(res, 403, { error: "Not in this battle." });
    clearTimers(room);
    room.state = "lobby";
    room.questions = []; room.round = 0; room.answers = {};
    room.roundResult = null; room.history = []; room.eloInfo = null;
    Object.values(room.players).forEach((p) => { p.score = 0; p.ready = false; });
    broadcast(room);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/leave" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (room && auth(room, b.playerId, b.token)) {
      const p = room.players[b.playerId];
      if (room.state === "lobby" && b.playerId !== room.hostId) delete room.players[b.playerId];
      else p.connected = false;
      broadcast(room);
    }
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/peek") {
    const room = getRoom(u.searchParams.get("code"));
    if (!room) return sendJson(res, 404, { error: "No battle found for that code." });
    const host = room.players[room.hostId];
    return sendJson(res, 200, { code: room.code, host: host ? host.name : "Player",
      state: room.state, settings: room.settings,
      players: Object.keys(room.players).length,
      full: Object.keys(room.players).length >= 2 && room.state !== "lobby" });
  }

  if (pathname === "/api/health")
    return sendJson(res, 200, { ok: true, v: 2, rooms: rooms.size, queued: queue.length,
      questions: QUESTIONS.length, db: dbMode.split(":")[0], ws: !!WebSocketServer,
      ...dbCounts(), google: !!GOOGLE_CLIENT_ID });

  /* ---------- static files (whitelisted — never serve .db/.env/server source) ---------- */
  let file = pathname === "/" ? "/index.html" : pathname;
  const isGoogleVerify = /^\/google[a-z0-9]+\.html$/i.test(file);
  if (!STATIC_OK.has(file) && !isGoogleVerify) {
    res.writeHead(404, { "Content-Type": "text/plain", "X-Content-Type-Options": "nosniff" });
    return res.end("Not found");
  }
  const abs = path.join(ROOT, file);
  fs.readFile(abs, (err, buf) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain", "X-Content-Type-Options": "nosniff" }); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(abs)] || "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(buf);
  });
});

/* ============================================================
   WebSocket server (/ws)
   ============================================================ */
if (WebSocketServer) {
  const wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (ws) => {
    ws.arena = { code: null, pid: null, authed: false, queueTicket: null, alive: true, userId: null };
    ws.on("pong", () => { ws.arena.alive = true; });
    ws.on("message", (raw) => {
      let m;
      try { m = JSON.parse(raw.toString().slice(0, 100000)); } catch (e) { return; }
      const A = ws.arena;

      if (m.t === "ping") return wsSend(ws, { t: "pong", now: Date.now() });

      if (m.t === "hello") {
        // auth token (account) is optional; battle token required for rooms
        if (m.authToken) {
          const u = dbGetSessionUser(m.authToken);
          if (u) A.userId = u.id;
        }
        const room = getRoom(m.code);
        if (!room || !auth(room, m.playerId, m.token)) {
          wsSend(ws, { t: "error", message: "Battle not found. It may have ended." });
          return;
        }
        A.code = room.code; A.pid = m.playerId; A.authed = true;
        room.sockets[m.playerId] = room.sockets[m.playerId] || new Set();
        room.sockets[m.playerId].add(ws);
        room.players[m.playerId].connected = true;
        room.players[m.playerId].lastSeen = Date.now();
        if (A.userId && !room.players[m.playerId].userId) {
          const u = dbGetUserById(A.userId);
          room.players[m.playerId].userId = A.userId;
          if (u) room.players[m.playerId].elo = u.elo;
        }
        wsSend(ws, { t: "welcome", state: viewFor(room, m.playerId) });
        broadcast(room);
        return;
      }

      if (m.t === "queue_join") {
        let userId = A.userId;
        if (m.authToken) { const u = dbGetSessionUser(m.authToken); if (u) { userId = u.id; A.userId = u.id; } }
        const r = queueJoin(m.name, m.settings, userId, ws);
        if (r.matched) {
          // attach this socket to the new room as guest
          const room = getRoom(r.code);
          A.code = r.code; A.pid = r.playerId; A.authed = true;
          room.sockets[r.playerId] = room.sockets[r.playerId] || new Set();
          room.sockets[r.playerId].add(ws);
          wsSend(ws, { t: "matched", code: r.code, playerId: r.playerId, token: r.token, state: r.state });
        } else {
          A.queueTicket = r.ticket;
          // stash ws on the queue entry for instant match push
          const entry = queue.find((q) => q.ticket === r.ticket);
          if (entry) entry.ws = ws;
          wsSend(ws, { t: "queue_waiting", ticket: r.ticket, position: r.position });
        }
        return;
      }
      if (m.t === "queue_leave") {
        if (m.ticket) queueLeave(m.ticket);
        if (A.queueTicket) { queueLeave(A.queueTicket); A.queueTicket = null; }
        wsSend(ws, { t: "queue_left" });
        return;
      }

      // --- room-scoped messages ---
      const room = A.authed ? getRoom(A.code) : null;
      if (!room || !room.players[A.pid]) {
        if (m.t !== "hello") wsSend(ws, { t: "error", message: "Not in a battle." });
        return;
      }
      room.players[A.pid].lastSeen = Date.now();

      if (m.t === "answer") { submitAnswer(room, A.pid, m.choice); }
      else if (m.t === "typing") {
        room.typing[A.pid] = Date.now();
        broadcastTyping(room, A.pid);
      } else if (m.t === "ready") {
        if (room.state !== "lobby") return;
        room.players[A.pid].ready = m.ready !== false;
        broadcast(room);
        const players = Object.values(room.players);
        if (players.length === 2 && players.every((x) => x.ready))
          setTimeout(() => { if (room.state === "lobby") startCountdown(room); }, 400);
      } else if (m.t === "settings") {
        if (A.pid !== room.hostId || room.state !== "lobby") return;
        room.settings = sanitizeSettings(m.settings);
        Object.values(room.players).forEach((p) => { p.ready = false; });
        broadcast(room);
      } else if (m.t === "rematch") {
        clearTimers(room);
        room.state = "lobby"; room.questions = []; room.round = 0;
        room.answers = {}; room.roundResult = null; room.history = []; room.eloInfo = null;
        Object.values(room.players).forEach((p) => { p.score = 0; p.ready = false; });
        broadcast(room);
      } else if (m.t === "leave") {
        const p = room.players[A.pid];
        if (room.state === "lobby" && A.pid !== room.hostId) delete room.players[A.pid];
        else if (p) p.connected = false;
        broadcast(room);
      }
    });
    ws.on("close", () => {
      const A = ws.arena || {};
      if (A.queueTicket) queueLeave(A.queueTicket);
      // detach from room socket set; mark offline only if no other transports
      if (A.authed && A.code && A.pid) {
        const room = getRoom(A.code);
        if (room) {
          if (room.sockets[A.pid]) room.sockets[A.pid].delete(ws);
          const sseLeft = room.streams[A.pid] && room.streams[A.pid].size;
          const wsLeft = room.sockets[A.pid] && room.sockets[A.pid].size;
          if (!sseLeft && !wsLeft && room.players[A.pid]) {
            room.players[A.pid].connected = false;
            room.players[A.pid].lastSeen = Date.now();
          }
          try { broadcast(room); } catch (e) {}
        }
      }
    });
    ws.on("error", () => {});
  });
  // heartbeat: drop dead sockets so "connected" stays truthful
  const beat = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (!ws.arena) return;
      if (!ws.arena.alive) { try { ws.terminate(); } catch (e) {} return; }
      ws.arena.alive = false;
      try { ws.ping(); } catch (e) {}
    });
  }, 25000);
  if (beat.unref) beat.unref();
}

function lanAddresses() {
  const out = [];
  const nets = require("os").networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) out.push(net.address);
    }
  }
  return out;
}

server.listen(PORT, HOST, () => {
  const lan = lanAddresses();
  console.log("");
  console.log("  ⚡ JEE Arena v2 is running");
  console.log("  ─────────────────────────────────────────────");
  console.log(`  On this computer      →  http://localhost:${PORT}`);
  lan.forEach((ip) => console.log(`  On your phones (Wi-Fi) →  http://${ip}:${PORT}`));
  console.log("");
  console.log(`  ${QUESTIONS.length} questions · db=${dbMode} · ws=${WebSocketServer ? "on" : "off"} · google=${GOOGLE_CLIENT_ID ? "on" : "off"}`);
  console.log("");
});
