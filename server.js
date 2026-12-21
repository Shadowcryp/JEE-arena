/* ============================================================
   JEE Arena — battle server
   Zero dependencies: Node's http module + Server-Sent Events.
   Run:  node server.js   (PORT env respected, default 3000)
   ============================================================ */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const { QUESTIONS } = require("./data.js");

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;

const ROUND_MS = 25000;        // time to answer one question
const REVEAL_MS = 4500;        // how long the answer screen stays
const COUNTDOWN_MS = 3200;     // 3-2-1 before the first question
const ROOM_TTL_MS = 2 * 3600 * 1000;
const ROOM_IDLE_MS = 45 * 60 * 1000;

/* ---------------- rooms ---------------- */
const rooms = new Map();

const uid = () => crypto.randomBytes(9).toString("hex");
const token = () => crypto.randomBytes(12).toString("hex");
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/O/0/1
function makeCode() {
  let c;
  do {
    c = "";
    for (let i = 0; i < 5; i++) c += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  } while (rooms.has(c));
  return c;
}

function newRoom(hostName, settings) {
  const code = makeCode();
  const hostId = uid();
  const room = {
    code,
    hostId,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    state: "lobby",                        // lobby | countdown | question | reveal | finished
    settings: sanitizeSettings(settings),
    players: {},
    streams: {},                           // pid -> Set<res>
    questions: [],                         // array of question objects for this battle
    round: 0,
    answers: {},                           // pid -> { choice, ms }
    roundResult: null,
    history: [],                           // resolved rounds
    endsAt: null,
    roundStartedAt: null,
    timers: []
  };
  addPlayer(room, hostName, hostId);
  rooms.set(code, room);
  return room;
}

function sanitizeSettings(s) {
  s = s || {};
  const subjects = Array.isArray(s.subjects) && s.subjects.length
    ? s.subjects.filter((x) => ["Physics", "Chemistry", "Maths"].includes(x))
    : ["Physics", "Chemistry", "Maths"];
  const levels = Array.isArray(s.levels) && s.levels.length
    ? s.levels.map(Number).filter((x) => [1, 2, 3].includes(x))
    : [1, 2, 3];
  const count = Math.max(3, Math.min(20, Number(s.count) || 10));
  const timer = Math.max(10, Math.min(90, Number(s.timer) || ROUND_MS / 1000));
  const pyqOnly = !!s.pyqOnly;
  return { subjects: subjects.length ? subjects : ["Physics", "Chemistry", "Maths"],
           levels: levels.length ? levels : [1, 2, 3], count, timer, pyqOnly };
}

function addPlayer(room, name, existingId) {
  const id = existingId || uid();
  room.players[id] = {
    id,
    name: (name || "Player").toString().slice(0, 20),
    token: token(),
    score: 0,
    connected: true,
    ready: false,
    lastSeen: Date.now()
  };
  return room.players[id];
}

function getRoom(code) {
  return rooms.get(String(code || "").toUpperCase().trim());
}

/* ---------------- question picking ---------------- */
function pickQuestions(room) {
  const s = room.settings;
  let pool = QUESTIONS.filter((q) =>
    s.subjects.includes(q.s) && s.levels.includes(q.lvl) && (!s.pyqOnly || q.pyq));
  if (pool.length < s.count) {
    // relax the pyq filter rather than run an impossible battle
    pool = QUESTIONS.filter((q) => s.subjects.includes(q.s) && s.levels.includes(q.lvl));
  }
  if (pool.length < s.count) {
    pool = QUESTIONS.slice();
  }
  const picked = shuffle(pool).slice(0, Math.min(s.count, pool.length));
  return picked.map((q) => ({
    id: q.id, s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: q.o, a: q.a, e: q.e, pyq: !!q.pyq, yr: q.yr || null
  }));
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
    isHost: p.id === room.hostId
  }));
  const q = room.questions[room.round];
  const showQ = room.state === "question" || room.state === "reveal";
  const mine = room.answers[pid];

  const view = {
    code: room.code,
    state: room.state,
    hostId: room.hostId,
    settings: room.settings,
    players,
    round: room.round,
    total: room.questions.length,
    endsAt: room.endsAt,
    serverNow: Date.now(),
    you: {
      id: pid,
      answered: !!mine,
      choice: mine ? mine.choice : null
    },
    question: null,
    roundResult: null,
    history: room.history,
    winner: null
  };

  if (showQ && q) {
    view.question = {
      s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: q.o, pyq: q.pyq, yr: q.yr,
      // never leak the answer while the round is live
      a: room.state === "reveal" ? q.a : null,
      e: room.state === "reveal" ? q.e : null
    };
  }
  if (room.state === "reveal") view.roundResult = room.roundResult;

  if (room.state === "finished") {
    const scores = Object.values(room.players).map((p) => ({ id: p.id, name: p.name, score: p.score }));
    const top = Math.max(...scores.map((s) => s.score));
    const winners = scores.filter((s) => s.score === top).map((s) => s.id);
    view.winner = { ids: winners, tie: winners.length > 1 };
  }
  return view;
}

function broadcast(room) {
  room.lastActivity = Date.now();
  for (const pid of Object.keys(room.streams)) {
    const payload = JSON.stringify(viewFor(room, pid));
    for (const res of room.streams[pid]) {
      try { res.write(`data: ${payload}\n\n`); } catch (e) { /* dropped stream */ }
    }
  }
}

function clearTimers(room) {
  room.timers.forEach(clearTimeout);
  room.timers = [];
}
function later(room, fn, ms) {
  const t = setTimeout(fn, ms);
  room.timers.push(t);
  return t;
}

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
  players.forEach((p) => { p.score = 0; });
  room.state = "countdown";
  room.endsAt = Date.now() + COUNTDOWN_MS;
  broadcast(room);
  later(room, () => startRound(room), COUNTDOWN_MS);
}

function startRound(room) {
  const q = room.questions[room.round];
  if (!q) return finish(room);
  room.answers = {};
  room.roundResult = null;
  room.state = "question";
  room.roundStartedAt = Date.now();
  room.endsAt = room.roundStartedAt + room.settings.timer * 1000;
  broadcast(room);
  later(room, () => endRound(room), room.settings.timer * 1000);
}

function endRound(room) {
  if (room.state !== "question") return;
  const q = room.questions[room.round];
  const duration = room.settings.timer * 1000;
  const per = {};

  Object.values(room.players).forEach((p) => {
    const a = room.answers[p.id];
    if (!a) {
      per[p.id] = { choice: null, correct: false, points: 0, ms: null };
      return;
    }
    const correct = a.choice === q.a;
    let points = 0;
    if (correct) {
      const remaining = Math.max(0, room.endsAt - a.at);
      const speedBonus = Math.round(50 * (remaining / duration));
      points = 100 + speedBonus;
      p.score += points;
    }
    per[p.id] = { choice: a.choice, correct, points, ms: a.ms };
  });

  room.roundResult = { correctIndex: q.a, explanation: q.e, per, round: room.round };
  room.history.push({
    round: room.round, question: { s: q.s, c: q.c, q: q.q, pyq: q.pyq }, correctIndex: q.a, per
  });
  room.state = "reveal";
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
  broadcast(room);
}

function submitAnswer(room, pid, choice) {
  if (room.state !== "question") return;
  if (!room.players[pid]) return;
  if (room.answers[pid]) return;
  choice = Number(choice);
  if (!(choice >= 0 && choice <= 3)) return;
  const now = Date.now();
  if (now > room.endsAt) return;
  room.answers[pid] = { choice, ms: now - room.roundStartedAt, at: now };
  broadcast(room);

  const everyone = Object.values(room.players).filter((p) => p.connected);
  const allAnswered = everyone.length >= 2 && everyone.every((p) => room.answers[p.id]);
  if (allAnswered) later(room, () => endRound(room), 500);
}

/* ---------------- cleanup ---------------- */
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    const someoneHere = Object.values(room.players).some((p) => p.connected);
    const tooOld = now - room.createdAt > ROOM_TTL_MS;
    const idle = !someoneHere && now - room.lastActivity > ROOM_IDLE_MS;
    if (tooOld || idle) {
      clearTimers(room);
      rooms.delete(code);
    }
  }
}, 60000).unref();

/* ---------------- HTTP helpers ---------------- */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); }
    });
    req.on("error", () => resolve({}));
  });
}

function auth(room, pid, t) {
  const p = room && room.players[pid];
  return !!(p && p.token === t);
}

/* ---------------- server ---------------- */
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  const pathname = decodeURIComponent(u.pathname);

  /* ---------- API ---------- */
  if (pathname === "/api/create" && req.method === "POST") {
    const b = await readBody(req);
    const room = newRoom(b.name, b.settings);
    const hostId = room.hostId;
    return sendJson(res, 200, {
      code: room.code,
      playerId: hostId,
      token: room.players[hostId].token,
      state: viewFor(room, hostId)
    });
  }

  if (pathname === "/api/join" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (!room) return sendJson(res, 404, { error: "No battle with that code. Check the link or create a new one." });
    if (Object.keys(room.players).length >= 2 && !room.players[b.playerId]) {
      return sendJson(res, 409, { error: "This battle already has two players." });
    }
    if (room.state !== "lobby" && !room.players[b.playerId]) {
      return sendJson(res, 409, { error: "That battle has already started." });
    }
    let p = room.players[b.playerId];
    if (p) {
      // reconnecting with an existing id (token check optional)
      p.connected = true;
      p.lastSeen = Date.now();
      if (b.name) p.name = String(b.name).slice(0, 20);
    } else {
      p = addPlayer(room, b.name);
    }
    broadcast(room);
    return sendJson(res, 200, {
      code: room.code, playerId: p.id, token: p.token, state: viewFor(room, p.id)
    });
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
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write("retry: 1500\n\n");
    res.write(`data: ${JSON.stringify(viewFor(room, pid))}\n\n`);

    room.streams[pid] = room.streams[pid] || new Set();
    room.streams[pid].add(res);
    room.players[pid].connected = true;
    room.players[pid].lastSeen = Date.now();
    broadcast(room);

    const ping = setInterval(() => {
      try { res.write(": ping\n\n"); } catch (e) {}
    }, 15000);

    req.on("close", () => {
      clearInterval(ping);
      if (room.streams[pid]) {
        room.streams[pid].delete(res);
        if (room.streams[pid].size === 0) {
          if (room.players[pid]) {
            room.players[pid].connected = false;
            room.players[pid].lastSeen = Date.now();
          }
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

    const p = room.players[b.playerId];
    p.ready = b.ready !== false;
    broadcast(room);

    const players = Object.values(room.players);
    if (players.length === 2 && players.every((x) => x.ready)) {
      setTimeout(() => { if (room.state === "lobby") startCountdown(room); }, 400);
    }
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
    room.questions = [];
    room.round = 0;
    room.answers = {};
    room.roundResult = null;
    room.history = [];
    Object.values(room.players).forEach((p) => { p.score = 0; p.ready = false; });
    broadcast(room);
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/leave" && req.method === "POST") {
    const b = await readBody(req);
    const room = getRoom(b.code);
    if (room && auth(room, b.playerId, b.token)) {
      const p = room.players[b.playerId];
      if (room.state === "lobby" && b.playerId !== room.hostId) {
        delete room.players[b.playerId];        // guest leaves lobby -> slot frees up
      } else {
        p.connected = false;
      }
      broadcast(room);
    }
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/peek") {
    const code = (u.searchParams.get("code") || "").toUpperCase().trim();
    const room = getRoom(code);
    if (!room) return sendJson(res, 404, { error: "No battle found for that code." });
    const host = room.players[room.hostId];
    return sendJson(res, 200, {
      code: room.code,
      host: host ? host.name : "Player",
      state: room.state,
      settings: room.settings,
      players: Object.keys(room.players).length,
      full: Object.keys(room.players).length >= 2 && room.state !== "lobby"
    });
  }

  if (pathname === "/api/health") return sendJson(res, 200, { ok: true, rooms: rooms.size, questions: QUESTIONS.length });

  /* ---------- static files ---------- */
  let file = pathname === "/" ? "/index.html" : pathname;
  const abs = path.join(ROOT, path.normalize(file).replace(/^(\.\.[\/\\])+/, ""));
  if (!abs.startsWith(ROOT)) { res.writeHead(403); return res.end("forbidden"); }

  fs.readFile(abs, (err, buf) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(abs)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(buf);
  });
});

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
  console.log("  ⚡ JEE Arena battle server is running");
  console.log("  ─────────────────────────────────────────────");
  console.log(`  On this computer      →  http://localhost:${PORT}`);
  lan.forEach((ip) => console.log(`  On your phones (Wi-Fi) →  http://${ip}:${PORT}`));
  if (!lan.length) console.log("  (No local network address found — are you connected to Wi-Fi?)");
  console.log("");
  console.log(`  ${QUESTIONS.length} questions loaded. Press Ctrl+C to stop.`);
  console.log("  Open the link on both phones, then tap ⚔ Battle → Create battle.");
  console.log("");
});
