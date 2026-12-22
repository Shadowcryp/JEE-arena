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

const { QUESTIONS, pickFresh } = require("./data.js");

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;

const LEVEL_TIME_SEC = { 1: 45, 2: 90, 3: 150 }; // Wise JEE timer by difficulty
const REVEAL_MS = 5000;        // how long the answer + explanation screen stays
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
    roundDurationMs: 0,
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
    : [2, 3];
  const count = Math.max(3, Math.min(30, Number(s.count) || 10));
  const rawTimer = s.timer === 0 || s.timer === "0" ? 0 : Number(s.timer);
  const timer = rawTimer === 0 ? 0 : Math.max(15, Math.min(300, rawTimer || 0));
  const pyqOnly = !!s.pyqOnly;
  const chapter = typeof s.chapter === "string" && s.chapter.trim() ? s.chapter.trim().slice(0, 60) : "all";
  return { subjects: subjects.length ? subjects : ["Physics", "Chemistry", "Maths"],
           levels: levels.length ? levels : [2, 3], count, timer, pyqOnly, chapter };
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
  const recent = room.recent || [];
  const s = room.settings;
  let pool = QUESTIONS.filter((q) =>
    s.subjects.includes(q.s) && s.levels.includes(q.lvl) &&
    (!s.pyqOnly || q.pyq) &&
    (s.chapter === "all" || q.c === s.chapter));
  if (pool.length < s.count && s.chapter !== "all") {
    pool = QUESTIONS.filter((q) => q.c === s.chapter);
  }
  if (pool.length < s.count) {
    pool = QUESTIONS.filter((q) => s.subjects.includes(q.s) && s.levels.includes(q.lvl));
  }
  if (pool.length < s.count) {
    pool = QUESTIONS.slice();
  }

  let picked = [];
  if (s.levels.length === 3 && s.count >= 5) {
    // Wise JEE balanced mix: ~25% Warm-up, ~55% JEE Main, ~20% JEE Advanced (escalating smoothly)
    const n1 = Math.max(1, Math.round(s.count * 0.25));
    const n3 = Math.max(1, Math.round(s.count * 0.20));
    const n2 = Math.max(1, s.count - n1 - n3);
    const p1 = pickFresh(shuffle(pool.filter((q) => q.lvl === 1)), n1, recent);
    const p2 = pickFresh(shuffle(pool.filter((q) => q.lvl === 2)), n2, recent);
    const p3 = pickFresh(shuffle(pool.filter((q) => q.lvl === 3)), n3, recent);
    picked = [...p1, ...p2, ...p3];
    if (picked.length < s.count) {
      const used = new Set(picked.map((q) => q.id));
      const extra = pickFresh(shuffle(pool.filter((q) => !used.has(q.id))), s.count - picked.length, recent.concat(picked.map((q) => q.tplId)));
      picked = picked.concat(extra);
    }
  } else {
    picked = pickFresh(shuffle(pool), s.count, recent);
  }

  room.recent = recent.concat(picked.map((q) => q.tplId)).slice(-150);

  return picked.map((q) => {
    if (q.type === "num") {
      return {
        id: q.id, type: "num", s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: [], a: null, ans: q.ans, e: q.e, pyq: !!q.pyq, yr: q.yr || null
      };
    }
    const order = shuffle([0, 1, 2, 3].slice(0, q.o.length));
    const shuffledOpts = order.map((idx) => q.o[idx]);
    const newAnswer = order.indexOf(q.a);
    return {
      id: q.id, type: "mcq", s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: shuffledOpts, a: newAnswer, ans: null, e: q.e, pyq: !!q.pyq, yr: q.yr || null
    };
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
    roundDurationMs: room.roundDurationMs || 0,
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
      id: q.id, type: q.type || "mcq", s: q.s, c: q.c, lvl: q.lvl, q: q.q, o: q.o || [], pyq: q.pyq, yr: q.yr,
      a: room.state === "reveal" ? q.a : null,
      ans: room.state === "reveal" ? q.ans : null,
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
    if (!a) {
      per[p.id] = { choice: null, correct: false, points: 0, ms: null };
      return;
    }
    const correct = q.type === "num"
      ? (Number.isFinite(Number(a.choice)) && Math.abs(Number(a.choice) - Number(q.ans)) <= 0.05)
      : (a.choice === q.a);
    let points = 0;
    if (correct) {
      const remaining = Math.max(0, room.endsAt - a.at);
      const speedBonus = Math.round(50 * (remaining / duration));
      points = 100 + speedBonus;
      p.score += points;
    }
    per[p.id] = { choice: a.choice, correct, points, ms: a.ms };
  });

  room.roundResult = { correctIndex: q.a, correctAns: q.ans, type: q.type || "mcq", qid: q.id, explanation: q.e, per, round: room.round };
  room.history.push({
    round: room.round, question: { id: q.id, type: q.type || "mcq", s: q.s, c: q.c, q: q.q, pyq: q.pyq }, correctIndex: q.a, correctAns: q.ans, per
  });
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
  broadcast(room);
}

function submitAnswer(room, pid, choice) {
  if (room.state !== "question") return;
  if (!room.players[pid]) return;
  if (room.answers[pid]) return;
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
  const allAnswered = everyone.length >= 2 && everyone.every((p) => room.answers[p.id]);
  if (allAnswered) {
    clearTimers(room);
    later(room, () => endRound(room), 500);
  }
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
