/* ============================================================
   JEE Arena v2 — app logic (vanilla JS, zero build step)
   Home bento · KaTeX math · NTA mocks · SM-2 mistakes ·
   heatmap · accounts+sync · WS battles · global leaderboard
   ============================================================ */
(function () {
  "use strict";

  const STORE_KEY = "jee_arena_v2";
  const LEGACY_KEY = "jee_arena_v1";
  const SESSION_KEY = "jee_arena_session";
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const served = location.protocol.startsWith("http");

  /* ---------- safe storage ---------- */
  const memStore = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete memStore[k]; } }
  };

  /* ---------- helpers ---------- */
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const fmtTime = (s) => {
    s = Math.max(0, Math.round(s));
    const m = Math.floor(s / 60), r = s % 60;
    return m + ":" + String(r).padStart(2, "0");
  };
  const todayKey = () => {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  const timeAgo = (ts) => {
    const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (s < 60) return s + "s ago";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    return Math.floor(s / 86400) + "d ago";
  };
  const debounce = (fn, ms) => {
    let t = null;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };

  /* ============================================================
     Rich math rendering v3 (KaTeX + Unicode → LaTeX + chem subscripts)
     Chunk-based engine: verified 0 strict errors / 8895 strings,
     0 prose leaks on the 20k-question bank. Degrades to styled text.
     ============================================================ */
  const UNI_LATEX = [
    [/−/g, "-"], [/…/g, "\\ldots "],
    [/√\(([^)]*)\)/g, "\\sqrt{$1}"], [/√([A-Za-z0-9]+)/g, "\\sqrt{$1}"], [/√/g, "\\sqrt"],
    [/∫/g, "\\int "], [/∑/g, "\\sum "], [/Σ/g, "\\Sigma "],
    [/π/g, "\\pi "], [/θ/g, "\\theta "], [/α/g, "\\alpha "], [/β/g, "\\beta "],
    [/γ/g, "\\gamma "], [/δ/g, "\\delta "], [/Δ/g, "\\Delta "], [/λ/g, "\\lambda "],
    [/μ/g, "\\mu "], [/σ/g, "\\sigma "], [/φ/g, "\\phi "], [/ω/g, "\\omega "],
    [/ν/g, "\\nu "], [/ρ/g, "\\rho "], [/η/g, "\\eta "], [/Φ/g, "\\Phi "],
    [/Ω/g, "\\Omega "], [/ε/g, "\\varepsilon "], [/∞/g, "\\infty "],
    [/î/g, "\\hat{\\imath} "], [/ĵ/g, "\\hat{\\jmath} "], [/Å/g, "\\text{Å}"],
    [/×/g, "\\times "], [/÷/g, "\\div "], [/·/g, "\\cdot "], [/±/g, "\\pm "],
    [/≤/g, "\\leq "], [/≥/g, "\\geq "], [/≠/g, "\\neq "], [/≈/g, "\\approx "],
    [/≡/g, "\\equiv "], [/∝/g, "\\propto "], [/⇒/g, "\\Rightarrow "], [/→/g, "\\to "],
    [/⇌/g, "\\rightleftharpoons "], [/←/g, "\\leftarrow "], [/↑/g, "\\uparrow "], [/↓/g, "\\downarrow "],
    [/∈/g, "\\in "], [/∪/g, "\\cup "], [/∩/g, "\\cap "], [/⊂/g, "\\subset "],
    [/°/g, "^{\\circ}"], [/½/g, "\\frac{1}{2}"], [/¼/g, "\\frac{1}{4}"], [/¾/g, "\\frac{3}{4}"],
    [/′/g, "'"], [/″/g, "''"],
    [/₀/g, "_{0}"], [/₁/g, "_{1}"], [/₂/g, "_{2}"], [/₃/g, "_{3}"], [/₄/g, "_{4}"],
    [/₅/g, "_{5}"], [/₆/g, "_{6}"], [/₇/g, "_{7}"], [/₈/g, "_{8}"], [/₉/g, "_{9}"],
    [/ₑ/g, "_{e}"], [/ₙ/g, "_{n}"],
    [/⁰/g, "^{0}"], [/¹/g, "^{1}"], [/²/g, "^{2}"], [/³/g, "^{3}"], [/⁴/g, "^{4}"],
    [/⁵/g, "^{5}"], [/⁶/g, "^{6}"], [/⁷/g, "^{7}"], [/⁸/g, "^{8}"], [/⁹/g, "^{9}"],
    [/⁻/g, "^{-}"], [/⁺/g, "^{+}"], [/ⁿ/g, "^{n}"], [/ˣ/g, "^{x}"]
  ];
  function uniToLatex(s) {
    let out = s.replace(/([A-Za-z])̂/g, "\\hat{$1}");
    for (const [re, rep] of UNI_LATEX) out = out.replace(re, rep);
    out = out.replace(/_\(([^)]*)\)/g, "_{$1}");
    out = out.replace(/\^(\d+|[a-zA-Z])/g, "^{$1}");
    out = out.replace(/\^\(([^)]+)\)/g, "^{$1}");
    out = out.replace(/\bdy\/dx\b/g, "\\frac{dy}{dx}");
    out = out.replace(/(\d+)\s*\/\s*(\d+)/g, "\\frac{$1}{$2}");
    out = out.replace(/([A-Za-z][a-z]?)(\d+)/g, "$1_{$2}");
    out = out.replace(/\b(sin|cos|tan|cot|sec|cosec|csc|log|ln|exp|lim|max)(?![a-z])/g, "\\$1");
    out = out.replace(/\b(kg|cm|mm|km|ms|mol|eV|min|atm|rad|Hz|kJ|kW|mL|MHz|GHz|nm|pm|cal|amu|ppm|kWh|kPa|MPa|GPa|litre|liter|metre|meter)\b/g, "\\mathrm{$1}");
    for (let k = 0; k < 3; k++) {
      const before = out;
      out = out.replace(/\^\{([^{}]*)\}\^\{([^{}]*)\}/g, "^{$1$2}");
      out = out.replace(/_\{([^{}]*)\}_\{([^{}]*)\}/g, "_{$1$2}");
      if (out === before) break;
    }
    out = out.replace(/%/g, "\\%").replace(/&/g, "\\&").replace(/#/g, "\\#");
    return out;
  }
  const EDGE_TRIM = /^(is|at|of|to|in|on|an|as|if|or|be|by|so|up|no|do|go|us|we|he|it|its|vs|via|per|a|i)$/i;
  const MATH_FUNC = /^(sin|cos|tan|cot|sec|cosec|csc|log|ln|exp|lim|max)([^a-z]|$)/;
  const MATH_UNIT = /^(kg|cm|mm|km|ms|mol|ev|min|atm|rad|hz|kj|kw|ml|mhz|ghz|nm|pm|cal|amu|ppm|kwh|kpa|mpa|gpa|litre|liter|metre|meter)$/i;
  const CLS_PUNCT = /^[.,;:?!'"“”‘’()[\]{}]+|[.,;:?!'"“”‘’()[\]{}]+$/g;
  const OP_NEIGHBOR = /[=+*\/%^_\/\-−×÷·±≤≥≠≈∝⇒→⇌<>|\\]/;
  const CHUNK_SIGNAL = /[=^_{}()[\]|\\]|[+\-*/×÷·±≤≥≠≈∝⇒→⇌<>]|\d|[α-ωΑ-Ω²³¹°√∫∑∞]/;
  function stripCls(t) { return t.replace(CLS_PUNCT, ""); }
  function tokenKind(t) {
    const core = stripCls(t);
    if (!core) return "punc";
    if (/[–—]/.test(core)) return "word";
    if (/^\[.*\]$/.test(t)) return "word";
    if (MATH_FUNC.test(core)) return "strong";
    if (MATH_UNIT.test(core)) return "strong";
    if (/[^A-Za-z]/.test(core)) {
      if (/^[A-Za-z]+-[A-Za-z0-9]+$/.test(core)) return "word";
      return "strong";
    }
    if (core.length <= 2) return "var";
    return "word";
  }
  function chemSubs(htmlEscaped) {
    // H2SO4, CO2, CH4, Fe2O3 style formulas -> subscripts (on already-escaped text)
    return htmlEscaped.replace(/\b([A-Z][a-z]?)(\d+)([A-Z][a-z]?)?(\d+)?([A-Z][a-z]?)?(\d+)?/g,
      (m, e1, n1, e2, n2, e3, n3) => {
        if (!e2 && !e3 && Number(n1) > 20) return m; // probably not chemistry
        let out = e1 + "<sub>" + n1 + "</sub>";
        if (e2) out += e2 + (n2 ? "<sub>" + n2 + "</sub>" : "");
        if (e3) out += e3 + (n3 ? "<sub>" + n3 + "</sub>" : "");
        return out;
      });
  }
  function texInline(latex) {
    try {
      if (window.katex) return katex.renderToString(latex, { throwOnError: false, strict: false, trust: false });
    } catch (e) {}
    return null;
  }
  function rich(raw) {
    raw = String(raw == null ? "" : raw);
    if (!raw) return "";
    // 1) explicit $...$ author LaTeX
    if (raw.indexOf("$") >= 0) {
      return raw.split(/(\$[^$]{1,400}\$)/g).map((seg) => {
        if (/^\$[^$]+\$$/.test(seg)) {
          const inner = seg.slice(1, -1);
          return texInline(inner) || ("<code>" + esc(inner) + "</code>");
        }
        return chemSubs(esc(seg));
      }).join("");
    }
    // 2) chunk-based: grow runs of math/var tokens, render as one KaTeX span
    if (!CHUNK_SIGNAL.test(raw)) return chemSubs(esc(raw));
    const toks = raw.split(/(\s+)/g);
    const nextText = (j) => { for (let k = j; k < toks.length; k++) { if (!/^\s*$/.test(toks[k])) return toks[k]; } return ""; };
    let html = "";
    let i = 0;
    while (i < toks.length) {
      const t = toks[i];
      if (/^\s*$/.test(t)) { html += t; i++; continue; }
      if (t.length > 90) { html += chemSubs(esc(t)); i++; continue; }
      const firstKind = tokenKind(t);
      if (firstKind !== "strong" && firstKind !== "var") { html += chemSubs(esc(t)); i++; continue; }
      if (firstKind === "var" && EDGE_TRIM.test(stripCls(t))) {
        const prevT = i >= 2 ? toks[i - 2] : "";
        if (!OP_NEIGHBOR.test(prevT) && !OP_NEIGHBOR.test(nextText(i + 1))) { html += chemSubs(esc(t)); i++; continue; }
      }
      const words = [];
      let j = i, trailingSpace = false;
      while (j < toks.length) {
        const u = toks[j];
        if (/^\s*$/.test(u)) { trailingSpace = true; j++; continue; }
        const ku = tokenKind(u);
        if (ku !== "strong" && ku !== "var") break;
        if (ku === "var" && EDGE_TRIM.test(stripCls(u))) {
          const prevRaw = words.length ? words[words.length - 1] : (i >= 2 ? toks[i - 2] : "");
          if (!OP_NEIGHBOR.test(prevRaw) && !OP_NEIGHBOR.test(nextText(j + 1))) break;
        }
        words.push(u); trailingSpace = false; j++;
      }
      const chunkRaw = words.join(" ");
      const renderable = CHUNK_SIGNAL.test(chunkRaw) && words.some((u) => tokenKind(u) === "strong") && !/^[\d.,]+$/.test(chunkRaw.replace(/\s+/g, ""));
      if (renderable) {
        let pre = "", core = chunkRaw, post = "";
        const m1 = core.match(/^([.,;:?!'"“”‘’]+)/);
        if (m1) { pre = m1[1]; core = core.slice(pre.length); }
        const m2 = core.match(/([.,;:?!'"“”‘’]+)$/);
        if (m2) { post = m2[1]; core = core.slice(0, -post.length); }
        const rendered = texInline(uniToLatex(core));
        html += esc(pre) + (rendered || chemSubs(esc(core))) + esc(post);
      } else {
        html += words.map((u) => chemSubs(esc(u))).join(" ");
      }
      if (trailingSpace) html += " ";
      i = j;
    }
    return html;
  }

  /* ---------- sound effects ---------- */
  let soundOn = store.get("jee_arena_sound") !== "0";
  let audioCtx = null;
  function tone(freq, dur, type, vol, delay) {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t0 = audioCtx.currentTime + (delay || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol || 0.08, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t0); osc.stop(t0 + dur);
    } catch (e) {}
  }
  const sfx = {
    correct() { tone(587.3, 0.11, "triangle", 0.08, 0); tone(880, 0.16, "triangle", 0.09, 0.07); },
    wrong()   { tone(220, 0.14, "sawtooth", 0.05, 0); tone(165, 0.18, "sawtooth", 0.05, 0.08); },
    win()     { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, "triangle", 0.09, i * 0.09)); },
    click()   { tone(440, 0.04, "sine", 0.03, 0); }
  };

  /* ---------- confetti ---------- */
  function launchConfetti() {
    const canvas = $("#fxCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const colors = ["#7c5cff", "#22d3ee", "#34d399", "#fbbf24", "#fb7185", "#ffffff"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6), y: canvas.height * 0.28,
      vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 10 - 4,
      r: 4 + Math.random() * 5, c: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.25, life: 1
    }));
    let frames = 0;
    (function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      pieces.forEach((p) => {
        if (p.life <= 0) return;
        alive = true;
        p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.rot += p.vr; p.life -= 0.012;
        ctx.save(); ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
        ctx.restore();
      });
      if (alive && ++frames < 140) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    })();
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg, kind) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    clearTimeout(toastTimer);
    el.className = "show" + (kind ? " " + kind : "");
    toastTimer = setTimeout(() => { el.className = kind || ""; }, 2300);
  }

  /* ---------- motivation ---------- */
  const MOTIVATION_LINES = [
    ["Motivation gets you to open the book. Obsession keeps you solving at 2 AM.", "Lock in. One more question."],
    ["Every question you skip today is a rank you hand to someone else tomorrow.", "Don't skip. Solve it."],
    ["Talent stops at the first wall it can't break. Discipline keeps swinging until it shatters.", "Stay at the desk."],
    ["Nobody cares how tired you feel. The NTA paper only reads what you solved.", "Execute anyway."],
    ["Your competition is scrolling reels right now. Every problem you finish widens the gap.", "Win this hour."],
    ["You don't need a new strategy. You need 50 honest questions without touching your phone.", "Start the timer."],
    ["Getting a question wrong in practice is free. Getting it wrong in the exam costs a seat.", "Read the explanation."],
    ["Comfort is quiet poison. Discomfort is the sound of your brain actually growing.", "Embrace the grind."],
    ["1% better every single day for 365 days is 37.8x stronger. Never break the chain.", "Protect your streak."],
    ["Ego wants easy questions to feel smart. Rankers hunt their weakest chapters.", "Turn on Smart Mode."],
    ["The pain of studying lasts a few months. The pride of cracking JEE lasts a lifetime.", "Keep pushing."],
    ["Stop waiting to 'feel ready.' Start solving and the momentum will catch up to you.", "Hit Start Practice."]
  ];
  let motIdx = Math.floor(Math.random() * MOTIVATION_LINES.length);
  function openMotivation() {
    const ov = $("#motOverlay");
    if (!ov) return;
    const [q, sub] = MOTIVATION_LINES[motIdx % MOTIVATION_LINES.length];
    $("#motQuote").textContent = "\u201C" + q + "\u201D";
    $("#motSub").textContent = sub;
    ov.classList.add("open");
    sfx.click();
  }

  /* ============================================================
     STATE + PROFILES (guests A/B + cloud account)
     ============================================================ */
  const defaultProfile = (name) => ({
    name, xp: 0,
    answered: {},   // qid -> {tries, correct, timeMs}
    mistakes: {},   // qid -> SM-2 {qid, ef, reps, interval, nextDue, updatedAt, mastered}
    sessions: [], battles: [], days: {}
  });
  function migrateProfile(p, name) {
    p = p && typeof p === "object" ? p : defaultProfile(name);
    if (typeof p.xp !== "number") p.xp = 0;
    if (!p.answered || typeof p.answered !== "object") p.answered = {};
    if (!p.sessions) p.sessions = [];
    if (!p.battles) p.battles = [];
    if (!p.days) p.days = {};
    // legacy: mistakes as array of qids -> SM-2 map
    if (Array.isArray(p.mistakes)) {
      const map = {};
      p.mistakes.forEach((qid) => {
        map[qid] = { qid: Number(qid), ef: 2.5, reps: 0, interval: 1, nextDue: Date.now(), updatedAt: Date.now(), mastered: false };
      });
      p.mistakes = map;
    }
    if (!p.mistakes || typeof p.mistakes !== "object") p.mistakes = {};
    return p;
  }

  let state = { profiles: { A: defaultProfile("Player 1"), B: defaultProfile("Player 2") }, current: "A", view: "home", cloudProfile: null };
  let setup = { subjects: ["Physics", "Chemistry", "Maths"], levels: [1, 2, 3], count: 10, smart: false, timed: true, pyqOnly: false, chapter: "all" };
  let quiz = null;
  let session = { token: null, user: null };   // cloud account
  let serverConfig = { googleClientId: null, ws: true, db: "memory" };
  let syncState = "local"; // local | syncing | synced | offline

  function load() {
    // v2 store
    try {
      const raw = store.get(STORE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.profiles) {
          state.profiles.A = migrateProfile(data.profiles.A, "Player 1");
          state.profiles.B = migrateProfile(data.profiles.B, "Player 2");
          state.current = data.current === "B" ? "B" : "A";
          if (data.setup) setup = Object.assign(setup, data.setup);
          if (data.cloudProfile) state.cloudProfile = migrateProfile(data.cloudProfile, "You");
        }
      } else {
        // migrate v1
        const legacy = store.get(LEGACY_KEY);
        if (legacy) {
          const data = JSON.parse(legacy);
          if (data && data.profiles) {
            state.profiles.A = migrateProfile(data.profiles.A, "Player 1");
            state.profiles.B = migrateProfile(data.profiles.B, "Player 2");
            state.current = data.current === "B" ? "B" : "A";
            if (data.setup) setup = Object.assign(setup, data.setup);
          }
        }
      }
    } catch (e) {}
    try {
      const s = store.get(SESSION_KEY);
      if (s) session = Object.assign(session, JSON.parse(s));
    } catch (e) {}
  }
  function save() {
    store.set(STORE_KEY, JSON.stringify({ profiles: state.profiles, current: state.current, setup, cloudProfile: state.cloudProfile }));
    scheduleSync();
  }
  const loggedIn = () => !!(session.token && session.user);
  const me = () => (loggedIn() && state.cloudProfile) ? state.cloudProfile : state.profiles[state.current];

  /* ============================================================
     SERVER API + SYNC
     ============================================================ */
  async function api(path, body, opts) {
    const headers = { "Content-Type": "application/json" };
    if (session.token) headers["Authorization"] = "Bearer " + session.token;
    const res = await fetch(path, {
      method: (opts && opts.method) || "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body || {})
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (res.status === 401 && session.token && path.startsWith("/api/") && !path.startsWith("/api/auth/")) {
      // session died server-side
      doLogout(true);
      throw new Error("Session expired — signed out.");
    }
    if (!res.ok) throw new Error(data.error || ("Something went wrong (" + res.status + ")"));
    return data;
  }
  async function apiGet(path) {
    const headers = {};
    if (session.token) headers["Authorization"] = "Bearer " + session.token;
    const res = await fetch(path, { headers });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || ("Something went wrong (" + res.status + ")"));
    return data;
  }

  function exportProgress(p) {
    p = p || me();
    return { answered: p.answered, mistakes: p.mistakes, sessions: p.sessions, days: p.days, battles: p.battles };
  }
  function importProgress(p, data) {
    if (!data) return;
    if (data.answered) p.answered = data.answered;
    if (data.mistakes) p.mistakes = data.mistakes;
    if (data.sessions) p.sessions = data.sessions;
    if (data.days) p.days = data.days;
    if (data.battles) p.battles = data.battles;
  }
  const scheduleSync = debounce(() => { if (loggedIn() && served) pushSync(); }, 2500);
  async function pushSync() {
    if (!loggedIn() || !served) return;
    syncState = "syncing"; renderChrome();
    try {
      const d = await api("/api/sync", { progress: exportProgress(state.cloudProfile), xp: state.cloudProfile.xp });
      if (d.progress) importProgress(state.cloudProfile, d.progress);
      if (d.user) { session.user = d.user; persistSession(); }
      syncState = "synced";
      store.set(STORE_KEY, JSON.stringify({ profiles: state.profiles, current: state.current, setup, cloudProfile: state.cloudProfile }));
    } catch (e) { syncState = "offline"; }
    renderChrome();
  }
  function persistSession() {
    if (session.token) store.set(SESSION_KEY, JSON.stringify(session));
    else store.del(SESSION_KEY);
  }
  async function restoreSession() {
    if (!session.token || !served) { if (!served) session = { token: null, user: null }; return; }
    try {
      const d = await apiGet("/api/auth/me");
      session.user = d.user;
      if (!state.cloudProfile) state.cloudProfile = defaultProfile(d.user.username);
      state.cloudProfile.name = d.user.username;
      // pull cloud progress
      try {
        const s = await apiGet("/api/sync");
        if (s.progress) {
          // merge local pending + cloud (server already merges on push; here take union safely)
          const local = exportProgress(state.cloudProfile);
          const cloud = s.progress;
          const mergedAns = { ...(cloud.answered || {}) };
          for (const [k, v] of Object.entries(local.answered || {})) {
            const c = mergedAns[k] || { tries: 0, correct: 0, timeMs: 0 };
            mergedAns[k] = { tries: Math.max(c.tries || 0, v.tries || 0), correct: Math.max(c.correct || 0, v.correct || 0), timeMs: Math.max(c.timeMs || 0, v.timeMs || 0) };
          }
          state.cloudProfile.answered = mergedAns;
          state.cloudProfile.mistakes = { ...(cloud.mistakes || {}), ...(local.mistakes || {}) };
          const seen = new Set();
          state.cloudProfile.sessions = [...(local.sessions || []), ...(cloud.sessions || [])].filter((x) => {
            const k = x.at + "|" + x.total + "|" + x.correct;
            if (seen.has(k)) return false; seen.add(k); return true;
          }).sort((a, b) => b.at - a.at).slice(0, 60);
          state.cloudProfile.days = { ...(cloud.days || {}) };
          for (const [k, v] of Object.entries(local.days || {})) state.cloudProfile.days[k] = Math.max(state.cloudProfile.days[k] || 0, v);
          state.cloudProfile.xp = Math.max(state.cloudProfile.xp || 0, d.user.xp || 0);
        }
      } catch (e) {}
      syncState = "synced";
      save();
    } catch (e) {
      session = { token: null, user: null };
      persistSession();
      syncState = "local";
    }
  }

  /* ---------- auth UI ---------- */
  let authMode = "login";
  function openAuth(mode) {
    authMode = mode || "login";
    paintAuthTabs();
    $("#authErr").innerHTML = "";
    $("#authModal").classList.add("open");
    setTimeout(() => { const u = $("#authUser"); if (u) u.focus(); }, 60);
  }
  function closeAuth() { $("#authModal").classList.remove("open"); }
  function paintAuthTabs() {
    $$("#authTabs .tab").forEach((b) => b.classList.toggle("on", b.dataset.auth === authMode));
    $("#authTitle").textContent = authMode === "login" ? "Welcome back ⚡" : "Create your account ⚡";
    $("#authGo").textContent = authMode === "login" ? "Sign in" : "Create account";
  }
  function authError(msg) {
    $("#authErr").innerHTML = msg ? `<div class="banner bad">${esc(msg)}</div>` : "";
  }
  async function doAuthSubmit() {
    const username = $("#authUser").value.trim();
    const password = $("#authPass").value;
    authError("");
    $("#authGo").disabled = true;
    try {
      const guest = exportProgress(me());
      const d = await api(authMode === "login" ? "/api/auth/login" : "/api/auth/register",
        authMode === "login" ? { username, password } : { username, password, progress: guest });
      session = { token: d.token, user: d.user };
      persistSession();
      if (!state.cloudProfile) state.cloudProfile = defaultProfile(d.user.username);
      state.cloudProfile.name = d.user.username;
      // first sync: push guest progress up, take merged result
      try {
        const s = await api("/api/sync", { progress: authMode === "login" ? exportProgress(state.cloudProfile) : guest, xp: Math.max(me().xp || 0, d.user.xp || 0) });
        if (s.progress) importProgress(state.cloudProfile, s.progress);
        if (s.user) { session.user = s.user; persistSession(); }
        state.cloudProfile.xp = Math.max(state.cloudProfile.xp || 0, session.user.xp || 0);
      } catch (e) {}
      syncState = "synced";
      save();
      closeAuth();
      toast("Signed in as " + d.user.username + " — progress syncing ☁", "good");
      sfx.win();
      render();
    } catch (e) {
      authError(e.message);
    } finally {
      $("#authGo").disabled = false;
    }
  }
  function doLogout(silent) {
    if (session.token && served) api("/api/auth/logout", { token: session.token }).catch(() => {});
    session = { token: null, user: null };
    persistSession();
    syncState = "local";
    if (!silent) { toast("Signed out — guest mode"); render(); }
  }
  function initGoogle() {
    if (!serverConfig.googleClientId || !window.google || !window.google.accounts) return;
    try {
      window.google.accounts.id.initialize({
        client_id: serverConfig.googleClientId,
        callback: async (resp) => {
          try {
            authError("");
            const d = await api("/api/auth/google", { idToken: resp.credential, progress: exportProgress(me()) });
            session = { token: d.token, user: d.user };
            persistSession();
            if (!state.cloudProfile) state.cloudProfile = defaultProfile(d.user.username);
            state.cloudProfile.name = d.user.username;
            try {
              const s = await api("/api/sync", { progress: exportProgress(state.cloudProfile), xp: Math.max(me().xp || 0, d.user.xp || 0) });
              if (s.progress) importProgress(state.cloudProfile, s.progress);
              if (s.user) { session.user = s.user; persistSession(); }
            } catch (e) {}
            syncState = "synced";
            save(); closeAuth();
            toast("Signed in with Google as " + d.user.username, "good");
            render();
          } catch (e) { authError(e.message); }
        }
      });
      const btn = $("#googleBtn");
      if (btn) {
        btn.innerHTML = "";
        window.google.accounts.id.renderButton(btn, { theme: "filled_blue", size: "large", width: 320, text: "continue_with" });
      }
    } catch (e) {}
  }

  /* ============================================================
     DERIVED STATS / LEVELS / TIERS / STREAKS / SM-2
     ============================================================ */
  function statsOf(p) {
    let attempted = 0, correct = 0, timeMs = 0, timed = 0;
    const subj = {}, chap = {};
    Object.keys(p.answered).forEach((qid) => {
      const a = p.answered[qid];
      const q = QUESTIONS[+qid];
      if (!q) return;
      attempted += a.tries; correct += a.correct;
      if (a.timeMs) { timeMs += a.timeMs; timed += a.tries; }
      subj[q.s] = subj[q.s] || { attempted: 0, correct: 0, timeMs: 0, timed: 0 };
      subj[q.s].attempted += a.tries; subj[q.s].correct += a.correct;
      if (a.timeMs) { subj[q.s].timeMs += a.timeMs; subj[q.s].timed += a.tries; }
      chap[q.c] = chap[q.c] || { attempted: 0, correct: 0, timeMs: 0, timed: 0, subject: q.s };
      chap[q.c].attempted += a.tries; chap[q.c].correct += a.correct;
      if (a.timeMs) { chap[q.c].timeMs += a.timeMs; chap[q.c].timed += a.tries; }
    });
    return { attempted, correct, accuracy: attempted ? correct / attempted : 0,
      unique: Object.keys(p.answered).length, subj, chap,
      avgSec: timed ? timeMs / timed / 1000 : 0 };
  }
  function levelOf(xp) {
    const tiers = [[0, "Rookie"], [200, "Aspirant"], [600, "Serious"], [1200, "Topper"], [2500, "Ranker"], [5000, "Legend"]];
    let lvl = 0, name = tiers[0][1];
    for (let i = 0; i < tiers.length; i++) if (xp >= tiers[i][0]) { lvl = i + 1; name = tiers[i][1]; }
    const next = tiers[lvl] ? tiers[lvl][0] : null;
    return { lvl, name, next, progress: next ? clamp01((xp - tiers[lvl - 1][0]) / (next - tiers[lvl - 1][0])) : 1 };
  }
  function tierForElo(elo) {
    elo = Number(elo) || 1000;
    if (elo >= 1600) return { name: "AIR 1", cls: "AIR", icon: "👑" };
    if (elo >= 1400) return { name: "Ranker", cls: "Ranker", icon: "💎" };
    if (elo >= 1200) return { name: "Topper", cls: "Topper", icon: "🔥" };
    if (elo >= 1000) return { name: "Aspirant", cls: "Aspirant", icon: "⚔" };
    return { name: "Rookie", cls: "Rookie", icon: "🌱" };
  }
  function streakOf(p) {
    let streak = 0;
    const d = new Date();
    // allow today to be empty (streak alive if yesterday done)
    const key = (dt) => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
    if (!p.days[key(d)]) d.setDate(d.getDate() - 1);
    while (p.days[key(d)]) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  }

  /* ----- SM-2 spaced repetition: 1d → 3d → 7d → mastered ----- */
  const SM2_STEPS = [1, 3, 7];
  function sm2Update(p, qid, ok) {
    p.mistakes = p.mistakes || {};
    let m = p.mistakes[qid];
    const now = Date.now();
    if (ok) {
      if (!m) return; // wasn't a mistake
      m.reps = (m.reps || 0) + 1;
      m.ef = Math.max(1.3, (m.ef || 2.5) + 0.1);
      if (m.reps >= 3) { m.mastered = true; m.nextDue = now + 30 * 864e5; }
      else {
        m.interval = SM2_STEPS[Math.min(m.reps, SM2_STEPS.length - 1)];
        m.nextDue = now + m.interval * 864e5;
      }
      m.updatedAt = now;
    } else {
      if (!m) m = { qid: Number(qid), ef: 2.5, reps: 0, interval: 1, nextDue: 0, updatedAt: now, mastered: false };
      m.reps = 0;
      m.ef = Math.max(1.3, (m.ef || 2.5) - 0.2);
      m.interval = 1;
      m.mastered = false;
      m.nextDue = now + 864e5;
      m.updatedAt = now;
      p.mistakes[qid] = m;
    }
  }
  function mistakeLists(p) {
    const now = Date.now();
    const due = [], later = [], mastered = [];
    Object.values(p.mistakes || {}).forEach((m) => {
      if (!QUESTIONS[m.qid]) return;
      if (m.mastered) mastered.push(m);
      else if (m.nextDue <= now) due.push(m);
      else later.push(m);
    });
    due.sort((a, b) => a.nextDue - b.nextDue);
    later.sort((a, b) => a.nextDue - b.nextDue);
    return { due, later, mastered };
  }

  function recordAnswer(q, ok, ms) {
    const p = me();
    const a = p.answered[q.id] || { tries: 0, correct: 0, timeMs: 0 };
    a.tries++;
    if (ok) a.correct++;
    if (ms && ms > 0 && ms < 3600e3) a.timeMs = (a.timeMs || 0) + Math.round(ms);
    p.answered[q.id] = a;
    const day = todayKey();
    p.days[day] = (p.days[day] || 0) + 1;
    sm2Update(p, q.id, ok);
    save();
  }
  function isAnswerCorrect(q, sel) {
    if (sel === null || sel === undefined || sel === "") return false;
    if (q.type === "num") return Number.isFinite(Number(sel)) && Math.abs(Number(sel) - Number(q.ans)) <= 0.05;
    return sel === q.a;
  }

  /* ---------- chapters / hints / scratchpad ---------- */
  function allChapters(subjects) {
    const set = new Set();
    QUESTIONS.forEach((q) => { if (!subjects || !subjects.length || subjects.includes(q.s)) set.add(q.c); });
    return Array.from(set).sort();
  }
  function getHintFor(q) {
    if (q.h) return q.h;
    const firstSent = String(q.e || "").split(".")[0];
    if (firstSent && firstSent.length > 10 && firstSent.length < 110) return firstSent + ".";
    return `Focus on the core formula from ${q.c} (${q.s}). Eliminate options that violate units or limits.`;
  }
  let padOpen = false;
  function renderScratchpadHTML() {
    if (!padOpen) return "";
    return `<div class="pad-wrap" id="padWrap">
      <div class="pad-bar">
        <span class="small muted" style="font-weight:700">✏ Rough Scratchpad</span>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="btn sm ghost" id="padPen" style="border-color:rgba(124,92,255,.5);color:#c4b5fd">Pen</button>
          <button class="btn sm ghost" id="padErase">Eraser</button>
          <button class="btn sm ghost" id="padClear">Clear</button>
        </div>
      </div>
      <canvas class="pad-canvas" id="padCanvas"></canvas>
    </div>`;
  }
  function wireScratchpad(view) {
    const canvas = $("#padCanvas", view);
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.round(rect.width));
    canvas.height = 230;
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    let drawing = false, erasing = false;
    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return { x: (pt.clientX - r.left) * (canvas.width / r.width), y: (pt.clientY - r.top) * (canvas.height / r.height) };
    };
    const start = (e) => { e.preventDefault(); drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
      ctx.strokeStyle = "#e8eefb";
      ctx.lineWidth = erasing ? 18 : 2.6;
      ctx.lineTo(p.x, p.y); ctx.stroke();
    };
    const end = () => { drawing = false; };
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mouseup", end);
    canvas.addEventListener("mouseleave", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", end);
    const pen = $("#padPen", view), er = $("#padErase", view), cl = $("#padClear", view);
    if (pen) pen.addEventListener("click", () => { erasing = false; pen.style.color = "#c4b5fd"; er.style.color = ""; });
    if (er) er.addEventListener("click", () => { erasing = true; er.style.color = "#fda4af"; pen.style.color = ""; });
    if (cl) cl.addEventListener("click", () => { ctx.clearRect(0, 0, canvas.width, canvas.height); });
  }

  function shuffleQuestion(q) {
    if (q.type === "num" || !q.o || !q.o.length) return Object.assign({}, q);
    const order = shuffle(q.o.map((_, i) => i));
    return Object.assign({}, q, { o: order.map((i) => q.o[i]), a: order.indexOf(q.a) });
  }

  /* ============================================================
     CHROME — topbar, profile, nav, bottom nav
     ============================================================ */
  const BATTLE_ICON = { lobby: "⏳", countdown: "🚀", question: "⚔", reveal: "⚔", finished: "🏁" };
  const VIEW_TITLES = {
    home: "Home", practice: "Practice", test: "Mock test", leaderboard: "Leaderboard",
    mistakes: "Mistake notebook", progress: "My progress", bank: "Question bank",
    battle: "Battle", settings: "Settings"
  };
  function renderChrome() {
    $$("#nav .nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === state.view));
    $$("#bottomNav .bn-btn").forEach((b) => b.classList.toggle("on", b.dataset.view === state.view));
    const due = mistakeLists(me()).due.length;
    const badge = $("#mistDueBadge");
    if (badge) { badge.style.display = due ? "" : "none"; badge.textContent = due > 99 ? "99+" : due; }
    const md = $("#moreDot");
    if (md) { md.style.display = due ? "" : "none"; md.textContent = due > 9 ? "9+" : due; }

    if (state.view === "battle") {
      const bs = battle && battle.st ? battle.st.state : null;
      $("#viewTitle").textContent = bs === "lobby" ? "Battle lobby"
        : bs === "finished" ? "Battle result" : bs ? "Battle in progress" : "Battle";
      const navBtn = document.querySelector('#nav .nav-btn[data-view="battle"] span');
      if (navBtn) navBtn.textContent = (battle && battle.st && BATTLE_ICON[bs]) || "⚔";
      const conn = battle && battle.conn === "reconnecting"
        ? `<span class="chip gold"><span class="conn-dot conn-re"></span>reconnecting…</span>`
        : battle && battle.conn === "offline"
        ? `<span class="chip bad">offline — tap Reconnect below</span>`
        : battle && battle.wsOk ? `<span class="chip good"><span class="conn-dot conn-live"></span>live · ws</span>`
        : battle && battle.code ? `<span class="chip">live</span>` : "";
      $("#topStats").innerHTML = battle && battle.code
        ? `<span class="chip violet">⚔ ${esc(battle.code)}</span>${conn}` : `<span class="chip">⚔ online battle</span>`;
      renderProfileBox();
      return;
    }

    const activeQuiz = quiz && ((quiz.mode === "practice" && state.view === "practice") ||
      (quiz.mode === "test" && state.view === "test") ||
      (quiz.mode === "review" && state.view === "mistakes")) ? quiz : null;
    $("#viewTitle").textContent = activeQuiz && activeQuiz.results ? "Results"
      : activeQuiz && state.view === "practice" ? "Practice session"
      : activeQuiz && state.view === "test" ? "Mock test in progress"
      : activeQuiz && state.view === "mistakes" ? "Review session"
      : VIEW_TITLES[state.view] || "JEE Arena";

    const p = me();
    const st = statsOf(p);
    const lv = levelOf(p.xp);
    let html = "";
    if (activeQuiz && activeQuiz.limitSec && !activeQuiz.done) html += `<span class="chip gold" id="timerChip">⏱ ${fmtTime(activeQuiz.remaining)}</span>`;
    if (state.view === "test" && activeQuiz && !activeQuiz.results) {
      const sc = ntaScore(quiz);
      html += `<span class="chip ${sc >= 0 ? "good" : "bad"}" id="liveScore">Score ${sc >= 0 ? "+" : ""}${sc}</span>`;
    }
    html += `<span class="chip violet">⚡ ${p.xp} XP · ${esc(lv.name)}</span>`;
    if (loggedIn()) {
      const t = tierForElo(session.user.elo);
      html += `<span class="chip cyan">${t.icon} ${session.user.elo} · ${esc(t.name)}</span>`;
    }
    html += `<span class="chip ${st.accuracy >= 0.7 ? "good" : ""}">🎯 ${st.attempted ? Math.round(st.accuracy * 100) + "%" : "—"}</span>`;
    html += `<button class="sound-btn" id="soundToggle" title="${soundOn ? "Mute sounds" : "Enable sounds"}">${soundOn ? "🔊" : "🔇"}</button>`;
    $("#topStats").innerHTML = html;
    const sb = $("#soundToggle");
    if (sb) sb.addEventListener("click", () => {
      soundOn = !soundOn;
      store.set("jee_arena_sound", soundOn ? "1" : "0");
      if (soundOn) sfx.click();
      renderChrome();
    });
    renderProfileBox();
  }

  function renderProfileBox() {
    const box = $("#profileBox");
    if (!box) return;
    if (loggedIn()) {
      const u = session.user;
      const t = tierForElo(u.elo);
      const syncIcon = syncState === "synced" ? "☁ ✓" : syncState === "syncing" ? "☁ …" : syncState === "offline" ? "☁ ✕" : "☁";
      box.innerHTML = `
        <div class="profile-row">
          <div class="avatar cloud">${esc((u.username || "?").slice(0, 1).toUpperCase())}</div>
          <div class="pname-wrap">
            <div style="font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(u.username)}</div>
            <div class="small muted" style="font-size:10.5px;letter-spacing:.4px">${t.icon} ${esc(t.name)} · ${u.elo} ELO</div>
          </div>
        </div>
        <div class="switch-row">
          <button class="btn sm ghost" id="syncBtn" title="Sync now">${syncIcon}</button>
          <button class="btn sm ghost" id="logoutBtn">Sign out</button>
        </div>`;
      $("#logoutBtn").addEventListener("click", () => doLogout());
      $("#syncBtn").addEventListener("click", () => pushSync());
      return;
    }
    const p = me();
    const lv = levelOf(p.xp);
    const initials = (p.name || "?").trim().slice(0, 1).toUpperCase() || "?";
    const other = state.current === "A" ? "B" : "A";
    box.innerHTML = `
      <div class="profile-row">
        <div class="avatar">${esc(initials)}</div>
        <div class="pname-wrap">
          <input id="nameInput" value="${esc(p.name)}" maxlength="18" aria-label="Your name" title="Click to rename" />
          <div class="small muted" style="font-size:10.5px;letter-spacing:.4px;text-transform:uppercase">Level ${lv.lvl} · ${esc(lv.name)}</div>
        </div>
      </div>
      <div class="switch-row">
        <button class="btn sm ghost" id="switchBtn" title="Switch to ${esc(state.profiles[other].name)}" style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">⇄ ${esc(state.profiles[other].name)}</button>
      </div>
      ${served ? `<button class="btn sm primary block" id="signinBtn" style="margin-top:8px">Sign in / Sync ☁</button>` : ""}`;
    const input = $("#nameInput");
    if (input) {
      input.addEventListener("input", () => { p.name = input.value || "Player"; save(); });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
    }
    const sw = $("#switchBtn");
    if (sw) sw.addEventListener("click", () => {
      state.current = other; save(); quiz = null;
      toast("Now playing as " + me().name, "good");
      render();
    });
    const si = $("#signinBtn");
    if (si) si.addEventListener("click", () => openAuth("login"));
  }

  function setView(v) {
    const quizHere = quiz && !quiz.done && !quiz.results &&
      ((quiz.mode === "practice" && state.view === "practice") ||
       (quiz.mode === "test" && state.view === "test") ||
       (quiz.mode === "review" && state.view === "mistakes"));
    if (quizHere && (v !== state.view)) {
      if (state.view === "test" && v !== "test") {
        if (!confirm("Leave this mock test? Your progress in it will be lost.")) return;
        clearInterval(quiz.timerId); quiz = null;
      } else if ((state.view === "practice" || state.view === "mistakes") && (v !== "practice" && v !== "mistakes")) {
        clearInterval(quiz.timerId); quiz = null;
      }
    }
    state.view = v;
    $("#moreSheet").classList.remove("open");
    render();
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { try { window.scrollTo(0, 0); } catch (e2) {} }
  }

  function render() {
    if (state.view !== "battle" && battleTicker) { clearInterval(battleTicker); battleTicker = null; }
    renderChrome();
    const view = $("#view");
    const quizHere = quiz && ((quiz.mode === "practice" && state.view === "practice") ||
      (quiz.mode === "test" && state.view === "test") ||
      (quiz.mode === "review" && state.view === "mistakes"));
    const fn = { home: renderHome, practice: () => (quizHere ? renderQuiz() : renderSetup("practice")),
      test: () => (quizHere ? renderQuiz() : renderSetup("test")),
      leaderboard: renderLeaderboard, mistakes: () => (quizHere ? renderQuiz() : renderMistakes()),
      progress: renderProgress, bank: renderBank, battle: renderBattle, settings: renderSettings }[state.view] || renderHome;
    view.innerHTML = fn();
    view.classList.remove("view-anim");
    void view.offsetWidth;
    view.classList.add("view-anim");
    const wire = { home: wireHome, practice: () => (quizHere ? wireQuiz(view) : wireSetup(view, "practice")),
      test: () => (quizHere ? wireQuiz(view) : wireSetup(view, "test")),
      leaderboard: wireLeaderboard, mistakes: () => (quizHere ? wireQuiz(view) : wireMistakes(view)),
      progress: wireProgress, bank: wireBank, battle: wireBattle, settings: wireSettings }[state.view];
    if (wire) wire(view);
  }

  /* ============================================================
     HOME — Bento dashboard
     ============================================================ */
  function qotd() {
    const pyq = QUESTIONS.filter((q) => q.pyq && q.type !== "num");
    const pool = pyq.length ? pyq : QUESTIONS;
    const d = new Date();
    const seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    return pool[seed % pool.length];
  }
  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return "Night grind";
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    if (h < 21) return "Good evening";
    return "Night grind";
  }
  let leaderboardCache = { at: 0, rows: [], sort: "elo" };
  async function fetchGlobalBoard(sort) {
    sort = sort === "xp" ? "xp" : "elo";
    if (!served) return [];
    if (leaderboardCache.at && Date.now() - leaderboardCache.at < 60000 && leaderboardCache.sort === sort) return leaderboardCache.rows;
    try {
      const d = await apiGet("/api/leaderboard?sort=" + sort + "&limit=10");
      leaderboardCache = { at: Date.now(), rows: d.rows || [], sort };
      return leaderboardCache.rows;
    } catch (e) { return leaderboardCache.rows || []; }
  }

  function renderHome() {
    const p = me();
    const st = statsOf(p);
    const lv = levelOf(p.xp);
    const streak = streakOf(p);
    const { due } = mistakeLists(p);
    const weak = Object.entries(st.chap)
      .filter(([, v]) => v.attempted >= 3)
      .sort((a, b) => (a[1].correct / a[1].attempted) - (b[1].correct / b[1].attempted))
      .slice(0, 3);
    const q = qotd();
    const qm = SUBJECT_META[q.s];
    const next = lv.next ? `${p.xp} / ${lv.next} XP` : `${p.xp} XP · maxed`;
    const todayDone = p.days[todayKey()] || 0;
    const goal = 50, goalPct = Math.min(100, Math.round((todayDone / goal) * 100));

    return `
    <div class="bento">
      <div class="card hero-card span-3">
        <div class="hero-top">
          <div>
            <p class="hero-name">${greeting()}, ${esc((p.name || "Aspirant").split(" ")[0])} ⚡</p>
            <p class="hero-sub">${streak > 0 ? `🔥 ${streak}-day streak alive. ` : "Start a streak today — solve 1 question. "}Level ${lv.lvl} · ${esc(lv.name)}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${loggedIn() ? `<span class="chip cyan">${tierForElo(session.user.elo).icon} ${session.user.elo} ELO</span>` : `<button class="btn sm primary" data-go="__auth">Sign in ☁</button>`}
            <span class="chip gold">🔥 ${streak}d</span>
          </div>
        </div>
        <div class="xp-track"><div class="xp-fill" style="width:${Math.round(lv.progress * 100)}%"></div></div>
        <div class="stat-row">
          <div class="stat-mini"><b>${p.xp}</b><span>XP · ${esc(next)}</span></div>
          <div class="stat-mini"><b>${st.attempted ? Math.round(st.accuracy * 100) + "%" : "—"}</b><span>accuracy</span></div>
          <div class="stat-mini"><b>${st.unique.toLocaleString("en-IN")}</b><span>unique solved</span></div>
          <div class="stat-mini"><b>${todayDone}/${goal}</b><span>today · ${goalPct}%</span></div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">⚡ Quick actions</div>
        <div class="quick-grid" style="grid-template-columns:1fr">
          <button class="quick-btn" data-go="practice"><span class="qi">🎯</span><b>Continue practice</b><span>Smart mode hunts weak chapters</span></button>
          <button class="quick-btn" data-go="battle"><span class="qi">⚔</span><b>Quick battle</b><span>Match vs a live opponent</span></button>
          <button class="quick-btn" data-go="test"><span class="qi">⏱</span><b>Mock test</b><span>NTA pattern · +4 / −1</span></button>
        </div>
      </div>

      <div class="card span-2">
        <div class="card-title">📕 Due for review <small>SM-2 · 1d → 3d → 7d → mastered</small></div>
        ${due.length ? `
          <p class="small muted" style="margin:0 0 12px"><b style="color:#fda4af">${due.length}</b> question${due.length > 1 ? "s" : ""} waiting — reviews are the fastest rank boost.</p>
          <button class="btn primary block" data-go="mistakes">Start review (${due.length} due)</button>`
        : `<p class="small muted" style="margin:0 0 12px">Inbox zero 🎉 — every miss is scheduled. Wrong answers resurface automatically.</p>
          <button class="btn block" data-go="practice">Practice to find gaps</button>`}
      </div>

      <div class="card span-2">
        <div class="card-title">🎯 Weakest chapters <small>min 3 attempts</small></div>
        ${weak.length ? weak.map(([c, v]) => {
          const acc = Math.round((v.correct / v.attempted) * 100);
          return `<div class="kv"><span>${SUBJECT_META[v.subject].icon} ${esc(c)}</span>
            <span style="display:flex;gap:8px;align-items:center;min-width:140px;flex:0 0 180px"><span class="bar"><i style="width:${acc}%;background:${acc >= 70 ? "#34d399" : acc >= 40 ? "#fbbf24" : "#fb7185"}"></i></span><b>${acc}%</b></span></div>`;
        }).join("") : `<p class="small muted" style="margin:0">Not enough data yet — solve 3+ questions per chapter to unlock this.</p>`}
        <div class="btn-row" style="margin-top:12px"><button class="btn sm" data-go="progress">Open mastery heatmap</button></div>
      </div>

      <div class="card span-2">
        <div class="card-title">🏆 Global leaderboard <small>top 5 · ELO</small></div>
        <div id="homeBoard"><p class="small muted">Loading…</p></div>
        <div class="btn-row" style="margin-top:12px"><button class="btn sm" data-go="leaderboard">Full leaderboard</button></div>
      </div>

      <div class="card span-2">
        <div class="card-title">${qm.icon} Question of the day <small>${esc(q.s)} · ${esc(q.c)}</small></div>
        <p class="qod">${rich(q.q)}</p>
        <div class="btn-row"><button class="btn sm primary" id="qodGo">Solve it</button></div>
      </div>
    </div>`;
  }
  function wireHome(view) {
    $$("[data-go]", view).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.go === "__auth") { openAuth("login"); return; }
      if (b.dataset.go === "practice") setup.smart = true;
      if (b.dataset.go === "battle" && served) { setView("battle"); setTimeout(() => quickMatch(), 150); return; }
      setView(b.dataset.go);
    }));
    const qg = $("#qodGo", view);
    if (qg) qg.addEventListener("click", () => {
      const q = qotd();
      startQuiz("practice", [{ q: shuffleQuestion(q), selected: null, checked: false, correct: null, visited: true, marked: false, hintUsed: false, t0: Date.now(), timeMs: 0 }]);
    });
    fetchGlobalBoard("elo").then((rows) => {
      const el = $("#homeBoard");
      if (!el) return;
      if (!rows.length) { el.innerHTML = `<p class="small muted">${served ? "No ranked players yet — be the first. Win battles to gain ELO." : "Global board needs the server. Your local board is in Leaderboard."}</p>`; return; }
      el.innerHTML = rows.slice(0, 5).map((r) => `
        <div class="lb-row"><span class="lb-rank ${r.rank <= 3 ? "r" + r.rank : ""}">${r.rank}</span>
        <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(r.username)}</b></span>
        <span class="tier-chip tier-${r.tier.replace(" ", "")}">${r.tierIcon} ${esc(r.tier)}</span>
        <b style="font-variant-numeric:tabular-nums">${r.elo}</b></div>`).join("");
    });
  }

  /* ============================================================
     SETUP + QUIZ ENGINE (practice / NTA mock / review)
     ============================================================ */
  function filteredPool() {
    let pool = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl) && (!setup.pyqOnly || q.pyq) && (setup.chapter === "all" || q.c === setup.chapter));
    if (!pool.length && setup.pyqOnly) pool = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl) && (setup.chapter === "all" || q.c === setup.chapter));
    if (setup.smart) {
      const mine = me().answered;
      const score = (q) => {
        const a = mine[q.id];
        if (!a) return 2;
        return a.correct < a.tries ? 3 : 1;
      };
      return pool.map((q) => ({ q, k: score(q) + Math.random() * 1.2 })).sort((a, b) => b.k - a.k).map((x) => x.q);
    }
    return shuffle(pool);
  }
  function availableCount() {
    let n = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl) && (!setup.pyqOnly || q.pyq) && (setup.chapter === "all" || q.c === setup.chapter)).length;
    if (!n && setup.pyqOnly) n = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl) && (setup.chapter === "all" || q.c === setup.chapter)).length;
    return n;
  }
  function renderSetup(mode) {
    const poolLen = availableCount();
    const n = Math.min(setup.count, poolLen);
    const isTest = mode === "test";
    const subjectPills = SUBJECTS.map((s) =>
      `<button class="pill ${setup.subjects.includes(s) ? "on " + (s === "Physics" ? "phy" : s === "Chemistry" ? "che" : "mat") : ""}" data-subject="${s}">${SUBJECT_META[s].icon} ${s}</button>`).join("");
    const levelPills = [1, 2, 3].map((l) =>
      `<button class="pill ${setup.levels.includes(l) ? "on" : ""}" data-level="${l}">${l === 1 ? "🟢 Warm-up" : l === 2 ? "🟡 JEE Main" : "🔴 Advanced"}</button>`).join("");
    const countPills = [5, 10, 15, 20, 25, 30].map((c) =>
      `<button class="pill ${setup.count === c ? "on" : ""}" data-count="${c}">${c}</button>`).join("");
    const chapters = allChapters(setup.subjects);
    return `
      ${isTest ? `<div class="banner info">📋 <b>NTA CBT pattern</b> — Physics / Chemistry / Maths sections · Section A MCQ + Section B numerical · <b>+4 / −1</b> marking · question palette with review flags.</div>` : ""}
      <div class="card">
        <div class="card-title">${isTest ? "⏱ Configure mock test" : "🎯 Configure practice"} <small>${poolLen.toLocaleString("en-IN")} questions match</small></div>
        <div class="field"><div class="field-label">Subjects</div><div class="pill-row">${subjectPills}</div></div>
        <div class="field"><div class="field-label">Difficulty</div><div class="pill-row">${levelPills}</div></div>
        <div class="field"><div class="field-label">Chapter</div>
          <select id="chapterSel"><option value="all">All chapters</option>${chapters.map((c) => `<option value="${esc(c)}" ${setup.chapter === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        </div>
        <div class="field"><div class="field-label">Questions</div><div class="pill-row">${countPills}</div></div>
        <div class="field"><div class="field-label">Modes</div><div class="pill-row">
          ${isTest ? `<button class="pill ${setup.timed ? "on" : ""}" data-toggle="timed">⏱ Timed</button>`
            : `<button class="pill ${setup.smart ? "on" : ""}" data-toggle="smart">🧠 Smart mode (weak first)</button>`}
          <button class="pill ${setup.pyqOnly ? "on" : ""}" data-toggle="pyqOnly">📜 PYQ patterns only</button>
        </div></div>
        <div class="btn-row">
          <button class="btn ${isTest ? "battle" : "primary"} lg" id="startBtn" ${n ? "" : "disabled"}>${isTest ? "Start mock test →" : "Start practice →"}</button>
        </div>
        ${n < setup.count ? `<p class="small muted" style="margin:10px 0 0">Only ${n} available with these filters — starting with all ${n}.</p>` : ""}
      </div>`;
  }
  function wireSetup(view, mode) {
    $$("[data-subject]", view).forEach((b) => b.addEventListener("click", () => {
      const s = b.dataset.subject;
      setup.subjects = setup.subjects.includes(s) ? setup.subjects.filter((x) => x !== s) : [...setup.subjects, s];
      if (!setup.subjects.length) setup.subjects = [s];
      setup.chapter = "all"; save(); render();
    }));
    $$("[data-level]", view).forEach((b) => b.addEventListener("click", () => {
      const l = Number(b.dataset.level);
      setup.levels = setup.levels.includes(l) ? setup.levels.filter((x) => x !== l) : [...setup.levels, l];
      if (!setup.levels.length) setup.levels = [l];
      save(); render();
    }));
    $$("[data-count]", view).forEach((b) => b.addEventListener("click", () => { setup.count = Number(b.dataset.count); save(); render(); }));
    $$("[data-toggle]", view).forEach((b) => b.addEventListener("click", () => { setup[b.dataset.toggle] = !setup[b.dataset.toggle]; save(); render(); }));
    const cs = $("#chapterSel", view);
    if (cs) cs.addEventListener("change", () => { setup.chapter = cs.value; save(); render(); });
    const st = $("#startBtn", view);
    if (st) st.addEventListener("click", () => { sfx.click(); startQuiz(mode); });
  }

  function calcMockLimitSec(n, items) {
    // NTA-ish pacing: ~2 min per Q, min 10 min
    return Math.max(600, n * 120);
  }
  function startQuiz(mode, customItems) {
    let items = customItems;
    if (!items) {
      const pool = filteredPool();
      const n = Math.min(setup.count, pool.length);
      if (!n) return;
      let picked = pool.slice(0, n);
      if (mode === "test") {
        // NTA order: subject blocks, MCQ (Sec A) before numerical (Sec B)
        const ord = { Physics: 0, Chemistry: 1, Maths: 2 };
        picked = picked.slice().sort((a, b) => (ord[a.s] - ord[b.s]) || ((a.type === "num" ? 1 : 0) - (b.type === "num" ? 1 : 0)));
      }
      items = picked.map((q) => ({ q: shuffleQuestion(q), selected: null, checked: false, correct: null, visited: false, marked: false, hintUsed: false, t0: 0, timeMs: 0 }));
    }
    const limitSec = mode === "test" && setup.timed ? calcMockLimitSec(items.length, items) : 0;
    quiz = { mode, items, idx: 0, section: items[0] ? items[0].q.s : "Physics",
      streak: 0, bestStreak: 0, xpEarned: 0, startedAt: Date.now(),
      limitSec, remaining: limitSec, timerId: null, done: false, results: false };
    items[0].visited = true;
    items[0].t0 = Date.now();
    if (quiz.limitSec) {
      quiz.timerId = setInterval(() => {
        if (!quiz || quiz.done) return clearInterval(quiz.timerId);
        quiz.remaining--;
        const chip = $("#timerChip"); if (chip) chip.textContent = "⏱ " + fmtTime(quiz.remaining);
        const nt = $("#ntaTimer"); if (nt) nt.textContent = fmtTime(quiz.remaining);
        if (quiz.remaining <= 0) { clearInterval(quiz.timerId); gradeQuiz(true); }
      }, 1000);
    }
    if (mode === "review") state.view = "mistakes";
    render();
  }

  /* ----- NTA scoring: +4 / −1 ----- */
  function ntaScore(qz) {
    let s = 0;
    (qz || quiz).items.forEach((it) => {
      if (it.selected === null || it.selected === undefined || it.selected === "") return;
      s += isAnswerCorrect(it.q, it.selected) ? 4 : -1;
    });
    return s;
  }
  function ntaStatus(it) {
    const answered = it.selected !== null && it.selected !== undefined && it.selected !== "";
    if (answered && it.marked) return "am";
    if (answered) return "a";
    if (it.marked) return "m";
    if (it.visited) return "na";
    return "nv";
  }

  function stampTime(it) {
    if (it.t0) { it.timeMs = (it.timeMs || 0) + (Date.now() - it.t0); it.t0 = Date.now(); }
  }
  function pickOption(i) {
    if (!quiz || quiz.done) return;
    const it = quiz.items[quiz.idx];
    if (it.checked) return;
    it.selected = i;
    if (quiz.mode === "practice" || quiz.mode === "review") {
      stampTime(it);
      it.checked = true;
      it.correct = isAnswerCorrect(it.q, i);
      if (it.correct) {
        sfx.correct();
        quiz.streak++;
        quiz.bestStreak = Math.max(quiz.bestStreak, quiz.streak);
        const bonus = quiz.streak >= 3 ? 5 : 0;
        const gained = Math.max(5, 10 + bonus - (it.hintUsed ? 3 : 0));
        quiz.xpEarned += gained;
        me().xp += gained;
      } else { sfx.wrong(); quiz.streak = 0; }
      recordAnswer(it.q, it.correct, it.timeMs);
      render();
    } else {
      it.visited = true;
      render();
    }
  }
  function submitNum(val) {
    if (!quiz || quiz.done) return;
    const it = quiz.items[quiz.idx];
    if (it.checked) return;
    if (val === "" || val === null || !Number.isFinite(Number(val))) { toast("Type a numerical answer first"); return; }
    it.selected = Number(val);
    if (quiz.mode === "practice" || quiz.mode === "review") pickOption(it.selected);
    else { it.visited = true; render(); }
  }
  function gotoQuestion(i) {
    if (!quiz || i < 0 || i >= quiz.items.length) return;
    stampTime(quiz.items[quiz.idx]);
    quiz.idx = i;
    quiz.items[i].visited = true;
    quiz.items[i].t0 = Date.now();
    quiz.section = quiz.items[i].q.s;
    render();
  }
  function nextQuestion() {
    if (!quiz) return;
    const it = quiz.items[quiz.idx];
    if ((quiz.mode === "practice" || quiz.mode === "review") && !it.checked) return;
    stampTime(it);
    if (quiz.idx < quiz.items.length - 1) gotoQuestion(quiz.idx + 1);
    else if (quiz.mode === "test") gradeQuiz(false);
    else finishQuiz();
  }
  function prevQuestion() {
    if (!quiz || quiz.idx === 0) return;
    stampTime(quiz.items[quiz.idx]);
    gotoQuestion(quiz.idx - 1);
  }
  function gradeQuiz(timedOut) {
    if (!quiz || quiz.done) return;
    clearInterval(quiz.timerId);
    quiz.done = true;
    stampTime(quiz.items[quiz.idx]);
    quiz.items.forEach((it) => {
      it.checked = true;
      it.correct = isAnswerCorrect(it.q, it.selected);
      if (it.selected !== null && it.selected !== "" && it.selected !== undefined) recordAnswer(it.q, it.correct, it.timeMs);
    });
    const sc = ntaScore(quiz);
    quiz.xpEarned = Math.max(0, quiz.items.filter((i) => i.correct).length * 15 + Math.max(0, sc));
    me().xp += quiz.xpEarned;
    quiz.bestStreak = Math.max(quiz.bestStreak, bestRun(quiz.items));
    save();
    if (timedOut) toast("Time's up — test auto-submitted", "bad");
    finishQuiz(true);
  }
  function bestRun(items) {
    let best = 0, run = 0;
    items.forEach((i) => { if (i.correct) { run++; best = Math.max(best, run); } else run = 0; });
    return best;
  }
  function finishQuiz() {
    const p = me();
    const correct = quiz.items.filter((i) => i.correct).length;
    const attempted = quiz.items.filter((i) => i.selected !== null && i.selected !== "" && i.selected !== undefined).length;
    const subjects = Array.from(new Set(quiz.items.map((i) => i.q.s)));
    p.sessions.unshift({ mode: quiz.mode, total: quiz.items.length, correct, attempted,
      xp: quiz.xpEarned, at: Date.now(), subjects,
      score: quiz.mode === "test" ? ntaScore(quiz) : undefined,
      seconds: Math.round((Date.now() - quiz.startedAt) / 1000) });
    p.sessions = p.sessions.slice(0, 40);
    save();
    quiz.results = true;
    if (quiz.items.length && (correct / quiz.items.length) >= 0.8) { sfx.win(); setTimeout(launchConfetti, 120); }
    render();
  }

  /* ----- quiz rendering ----- */
  function optLetters(i) { return ["A", "B", "C", "D"][i] || String(i + 1); }
  function renderQuiz() {
    if (quiz.results) return renderResults();
    return quiz.mode === "test" ? renderNTA() : renderPracticeQ();
  }
  function questionHeadHTML(q, idx, total) {
    const meta = SUBJECT_META[q.s];
    return `<div class="quiz-meta">
        <span class="chip ${q.s === "Physics" ? "phy" : q.s === "Chemistry" ? "che" : "mat"}">${meta.icon} ${esc(q.s)}</span>
        <span class="chip">${esc(q.c)}</span>
        <span class="chip">${q.lvl === 1 ? "🟢" : q.lvl === 2 ? "🟡" : "🔴"} ${LEVEL_LABELS[q.lvl] || ""}</span>
        ${q.type === "num" ? `<span class="chip gold">Section B · Numerical</span>` : ""}
        ${q.pyq ? `<span class="chip violet">📜 PYQ${q.yr ? " · " + esc(q.yr) : ""}</span>` : ""}
      </div>
      <div class="small muted" style="font-variant-numeric:tabular-nums">Q ${idx + 1} / ${total}</div>`;
  }
  function answerAreaHTML(it) {
    const q = it.q;
    if (q.type === "num") {
      return `<div class="num-box">
          <input id="numInput" type="number" step="any" inputmode="decimal" class="num-input ${it.checked ? (it.correct ? "correct" : "wrong") : ""}"
            placeholder="Type numerical answer…" value="${it.selected !== null && it.selected !== undefined ? esc(it.selected) : ""}" ${it.checked ? "disabled" : ""} />
          ${!it.checked ? `<button class="btn primary" id="numSubmit">${quiz.mode === "test" ? "Save" : "Check"}</button>` : ""}
        </div>
        ${it.checked ? `<p class="small muted" style="margin:8px 0 0">Correct answer: <b style="color:#6ee7b7">${esc(q.ans)}</b></p>` : ""}`;
    }
    return `<div class="opts">` + q.o.map((text, i) => {
      let cls = "opt";
      if (it.checked) {
        cls += " locked";
        if (i === q.a) cls += " correct";
        else if (i === it.selected) cls += " wrong";
        else cls += " dim";
      } else if (it.selected === i) cls += " sel";
      return `<button class="${cls}" data-opt="${i}"><span class="letter">${optLetters(i)}</span><span class="opt-body">${rich(text)}</span></button>`;
    }).join("") + `</div>`;
  }
  function renderPracticeQ() {
    const it = quiz.items[quiz.idx];
    const q = it.q;
    const total = quiz.items.length;
    const pct = Math.round((quiz.idx / total) * 100);
    const streakChip = quiz.streak >= 2 ? `<span class="chip gold">🔥 ${quiz.streak} streak</span>` : "";
    const xpChip = `<span class="chip violet">+${quiz.xpEarned} XP</span>`;
    return `
    <div class="quiz-head">${questionHeadHTML(q, quiz.idx, total)}</div>
    <div class="quiz-head"><div class="quiz-meta">${streakChip}${xpChip}
      ${quiz.mode === "review" ? `<span class="chip">📕 review</span>` : ""}
      ${it.timeMs || it.t0 ? "" : ""}</div>
      <div class="btn-row">
        ${!it.checked ? `<button class="btn sm ghost" id="hintBtn">💡 Hint${it.hintUsed ? " (used)" : ""}</button>` : ""}
        <button class="btn sm ghost" id="padToggle">✏ ${padOpen ? "Hide pad" : "Rough pad"}</button>
      </div>
    </div>
    <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    <div class="card">
      <p class="q-text">${rich(q.q)}</p>
      ${answerAreaHTML(it)}
      <div id="hintSlot">${it.hintUsed ? `<div class="hint-box"><b>💡 Hint</b>${rich(getHintFor(q))}</div>` : ""}</div>
      ${it.checked ? `<div class="explain"><b class="ex-h">${it.correct ? "✅ Correct" : "❌ " + (quiz.mode === "review" ? "Still learning — rescheduled" : "Incorrect")}</b>${rich(q.e || "No explanation available.")}</div>` : ""}
      ${renderScratchpadHTML()}
      <div class="quiz-foot">
        <button class="btn" id="prevBtn" ${quiz.idx === 0 ? "disabled" : ""}>← Prev</button>
        ${it.checked
          ? `<button class="btn primary" id="nextBtn">${quiz.idx < total - 1 ? "Next →" : quiz.mode === "review" ? "Finish review" : "See results"}</button>`
          : `<span class="small muted">${q.type === "num" ? "Type the value (±0.05 tolerance)" : "Pick an option — 1–4 works too"}</span>`}
      </div>
    </div>`;
  }

  /* ----- NTA CBT mock ----- */
  function renderNTA() {
    const it = quiz.items[quiz.idx];
    const q = it.q;
    const sc = ntaScore(quiz);
    const secs = ["Physics", "Chemistry", "Maths"].filter((s) => quiz.items.some((x) => x.q.s === s));
    const tabs = secs.map((s) => {
      const items = quiz.items.filter((x) => x.q.s === s);
      const ans = items.filter((x) => x.selected !== null && x.selected !== "" && x.selected !== undefined).length;
      return `<button class="nta-tab ${quiz.section === s ? "on" : ""}" data-sec="${s}">${SUBJECT_META[s].icon} ${s}<small>${ans}/${items.length} answered</small></button>`;
    }).join("");
    // palette grouped by section with A/B splits
    let pal = "";
    secs.forEach((s) => {
      const idxs = quiz.items.map((x, i) => ({ x, i })).filter(({ x }) => x.q.s === s);
      const a = idxs.filter(({ x }) => x.q.type !== "num");
      const b = idxs.filter(({ x }) => x.q.type === "num");
      pal += `<div class="pal-sec">${SUBJECT_META[s].icon} ${s}</div>`;
      const grp = (list, label) => list.length
        ? `<div class="small muted" style="margin:6px 0 5px;font-size:10.5px">Section ${label} · ${label === "A" ? "MCQ (+4/−1)" : "Numerical (+4/−1)"}</div>
           <div class="pal-grid">${list.map(({ x, i }) => {
             const stt = ntaStatus(x);
             return `<button class="pal-btn ${stt === "nv" ? "" : stt} ${i === quiz.idx ? "cur" : ""}" data-pal="${i}">${i + 1}<small>${x.q.type === "num" ? "B" : "A"}</small></button>`;
           }).join("")}</div>` : "";
      pal += grp(a, "A") + grp(b, "B");
    });
    const counts = { a: 0, na: 0, m: 0, am: 0, nv: 0 };
    quiz.items.forEach((x) => counts[ntaStatus(x)]++);
    return `
    <div class="nta-top">
      <span class="t">📋 JEE Mock · NTA pattern</span>
      <span class="chip">Q ${quiz.idx + 1}/${quiz.items.length}</span>
      ${quiz.limitSec ? `<span class="chip gold">⏱ <b id="ntaTimer">${fmtTime(quiz.remaining)}</b></span>` : `<span class="chip">untimed</span>`}
      <div class="nta-score">
        <span class="chip ${sc >= 0 ? "good" : "bad"}">Live: ${sc >= 0 ? "+" : ""}${sc} <span class="muted">(+4/−1)</span></span>
        <button class="btn sm battle" id="submitTest">Submit test</button>
      </div>
    </div>
    <div class="nta-tabs">${tabs}</div>
    <div class="nta-wrap">
      <div class="card nta-qcard">
        <div class="nta-sec-label">${SUBJECT_META[q.s].icon} ${esc(q.s)} · Section ${q.type === "num" ? "B — Numerical value" : "A — Multiple choice"}</div>
        <p class="q-text">${rich(q.q)}</p>
        ${answerAreaHTML(it)}
        ${renderScratchpadHTML()}
        <div class="nta-actions">
          <button class="btn green sm" id="saveNext">Save & Next</button>
          <button class="btn sm" id="markNext">Mark for Review & Next</button>
          <button class="btn sm ghost" id="clearResp">Clear Response</button>
          <button class="btn sm ghost" id="padToggle">✏ Pad</button>
        </div>
        <div class="quiz-foot">
          <button class="btn sm" id="prevBtn" ${quiz.idx === 0 ? "disabled" : ""}>← Previous</button>
          <button class="btn sm" id="nextBtn">${quiz.idx < quiz.items.length - 1 ? "Next →" : "Review & Submit"}</button>
        </div>
      </div>
      <aside class="palette" id="palette">
        <h4>Question palette</h4>
        <div class="pal-legend">
          <div><span class="dot a">${counts.a}</span>Answered</div>
          <div><span class="dot na">${counts.na}</span>Not answered</div>
          <div><span class="dot m">${counts.m}</span>Marked</div>
          <div><span class="dot am">${counts.am}</span>Ans. & marked</div>
          <div><span class="dot nv">${counts.nv}</span>Not visited</div>
        </div>
        ${pal}
        <button class="btn battle block pal-submit" id="submitTest2">Submit test</button>
      </aside>
    </div>
    <button class="pal-fab" id="palFab" title="Question palette">🗂</button>`;
  }

  function renderResults() {
    const items = quiz.items;
    const correct = items.filter((i) => i.correct).length;
    const attempted = items.filter((i) => i.selected !== null && i.selected !== "" && i.selected !== undefined).length;
    const pct = items.length ? Math.round((correct / items.length) * 100) : 0;
    const circ = 2 * Math.PI * 52;
    const col = pct >= 70 ? "#34d399" : pct >= 40 ? "#fbbf24" : "#fb7185";
    const isTest = quiz.mode === "test";
    const score = isTest ? ntaScore(quiz) : null;
    // section-wise table
    const secs = {};
    items.forEach((it) => {
      const k = it.q.s;
      secs[k] = secs[k] || { total: 0, att: 0, cor: 0, score: 0 };
      secs[k].total++;
      if (it.selected !== null && it.selected !== "" && it.selected !== undefined) {
        secs[k].att++;
        if (it.correct) { secs[k].cor++; secs[k].score += 4; }
        else secs[k].score -= 1;
      }
    });
    const rows = Object.entries(secs).map(([s, v]) => `
      <tr><td>${SUBJECT_META[s].icon} ${esc(s)}</td><td>${v.total}</td><td>${v.att}</td><td>${v.cor}</td><td>${v.total - v.cor - (v.total - v.att)}/${v.total - v.att}</td>
      <td><b style="color:${v.score >= 0 ? "#6ee7b7" : "#fda4af"}">${v.score > 0 ? "+" : ""}${v.score}</b></td></tr>`).join("");
    const review = items.map((it, i) => {
      const ok = it.correct;
      const sel = it.selected;
      const selTxt = sel === null || sel === "" || sel === undefined ? "— skipped" : it.q.type === "num" ? esc(sel) : optLetters(sel) + ". " + rich(it.q.o[sel]);
      return `<div class="bank-item" style="border-color:${ok ? "rgba(52,211,153,.3)" : "rgba(251,113,133,.3)"}">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="chip ${ok ? "good" : "bad"}">Q${i + 1} ${ok ? "✓ +4" : (sel === null || sel === "" || sel === undefined) ? "· 0" : "✗ −1"}</span>
          <span class="chip">${esc(it.q.s)} · ${esc(it.q.c)}</span>
          ${it.timeMs ? `<span class="chip">${(it.timeMs / 1000).toFixed(0)}s</span>` : ""}
        </div>
        <p class="bq">${rich(it.q.q)}</p>
        <p class="small" style="margin:4px 0">Your answer: ${selTxt}</p>
        ${!ok ? `<p class="small" style="margin:4px 0">Correct: <b style="color:#6ee7b7">${it.q.type === "num" ? esc(it.q.ans) : optLetters(it.q.a) + ". " + rich(it.q.o[it.q.a])}</b></p>` : ""}
        <p class="small muted" style="margin:6px 0 0">${rich(it.q.e || "")}</p>
      </div>`;
    }).join("");
    return `
    <div class="card">
      <div class="score-hero">
        <div class="ring">
          <svg width="132" height="132"><circle cx="66" cy="66" r="52" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="11"/>
          <circle cx="66" cy="66" r="52" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(pct / 100) * circ} ${circ}"/></svg>
          <div class="ring-val"><div>${pct}%<small>${correct}/${items.length} correct</small></div></div>
        </div>
        <div style="flex:1;min-width:200px">
          <h3 style="margin:0 0 6px">${quiz.mode === "review" ? "📕 Review complete" : isTest ? "📋 Mock submitted" : "🎯 Session complete"}</h3>
          <div class="kv"><span>Attempted</span><b>${attempted}/${items.length}</b></div>
          ${isTest ? `<div class="kv"><span>NTA score (+4/−1)</span><b style="color:${score >= 0 ? "#6ee7b7" : "#fda4af"};font-size:17px">${score > 0 ? "+" : ""}${score} / ${items.length * 4}</b></div>` : ""}
          <div class="kv"><span>XP earned</span><b style="color:#c4b5fd">+${quiz.xpEarned}</b></div>
          <div class="kv"><span>Best streak</span><b>🔥 ${quiz.bestStreak}</b></div>
          <div class="kv"><span>Time</span><b>${fmtTime((Date.now() - quiz.startedAt) / 1000)}</b></div>
        </div>
      </div>
      ${isTest ? `<table class="sec-table"><tr><th>Section</th><th>Total</th><th>Attempted</th><th>Correct</th><th>W/Skip</th><th>Score</th></tr>${rows}</table>` : ""}
      <div class="btn-row" style="margin-top:16px">
        <button class="btn primary" id="againBtn">${quiz.mode === "review" ? "Back to notebook" : "New " + (isTest ? "mock" : "session")}</button>
        ${quiz.mode !== "review" ? `<button class="btn" id="reviewMistBtn">📕 Review mistakes</button>` : ""}
        <button class="btn ghost" id="homeBtn">Home</button>
      </div>
    </div>
    <div class="card"><div class="card-title">🔍 Answer key & explanations</div>${review}</div>`;
  }

  function wireQuiz(view) {
    if (quiz.results) {
      const ag = $("#againBtn", view);
      if (ag) ag.addEventListener("click", () => {
        const m = quiz.mode;
        quiz = null;
        if (m === "review") setView("mistakes");
        else render();
      });
      const rm = $("#reviewMistBtn", view);
      if (rm) rm.addEventListener("click", () => { quiz = null; startReview(); });
      const hb = $("#homeBtn", view);
      if (hb) hb.addEventListener("click", () => { quiz = null; setView("home"); });
      return;
    }
    $$("[data-opt]", view).forEach((b) => b.addEventListener("click", () => pickOption(Number(b.dataset.opt))));
    const ns = $("#numSubmit", view);
    const ni = $("#numInput", view);
    if (ns && ni) {
      ns.addEventListener("click", () => submitNum(ni.value));
      ni.addEventListener("keydown", (e) => { if (e.key === "Enter") submitNum(ni.value); });
    }
    const nx = $("#nextBtn", view);
    if (nx) nx.addEventListener("click", () => {
      if (quiz.mode === "test" && quiz.idx >= quiz.items.length - 1) return confirmSubmit();
      nextQuestion();
    });
    const pv = $("#prevBtn", view);
    if (pv) pv.addEventListener("click", prevQuestion);
    const hb = $("#hintBtn", view);
    if (hb) hb.addEventListener("click", () => {
      const it = quiz.items[quiz.idx];
      it.hintUsed = true;
      $("#hintSlot").innerHTML = `<div class="hint-box"><b>💡 Hint</b>${rich(getHintFor(it.q))}</div>`;
      hb.textContent = "💡 Hint (used)";
    });
    const pt = $("#padToggle", view);
    if (pt) pt.addEventListener("click", () => { padOpen = !padOpen; render(); });
    wireScratchpad(view);
    // NTA extras
    $$("[data-sec]", view).forEach((b) => b.addEventListener("click", () => {
      const i = quiz.items.findIndex((x) => x.q.s === b.dataset.sec);
      if (i >= 0) gotoQuestion(i);
    }));
    $$("[data-pal]", view).forEach((b) => b.addEventListener("click", () => {
      gotoQuestion(Number(b.dataset.pal));
      $("#palette").classList.remove("open");
    }));
    const fab = $("#palFab", view);
    if (fab) fab.addEventListener("click", () => $("#palette").classList.toggle("open"));
    const sn = $("#saveNext", view);
    if (sn) sn.addEventListener("click", () => {
      const it = quiz.items[quiz.idx];
      if (it.selected === null || it.selected === "" || it.selected === undefined) { toast("Answer or use Mark for Review"); return; }
      it.marked = false;
      nextQuestion();
    });
    const mn = $("#markNext", view);
    if (mn) mn.addEventListener("click", () => {
      quiz.items[quiz.idx].marked = true;
      if (quiz.idx < quiz.items.length - 1) nextQuestion();
      else render();
    });
    const cr = $("#clearResp", view);
    if (cr) cr.addEventListener("click", () => { quiz.items[quiz.idx].selected = null; render(); });
    const st1 = $("#submitTest", view), st2 = $("#submitTest2", view);
    if (st1) st1.addEventListener("click", confirmSubmit);
    if (st2) st2.addEventListener("click", confirmSubmit);
  }
  function confirmSubmit() {
    const un = quiz.items.filter((i) => i.selected === null || i.selected === "" || i.selected === undefined).length;
    const mk = quiz.items.filter((i) => i.marked).length;
    if (confirm(`Submit mock?\n${quiz.items.length - un}/${quiz.items.length} answered · ${un} unanswered · ${mk} marked.\nLive score: ${ntaScore(quiz) >= 0 ? "+" : ""}${ntaScore(quiz)}`)) gradeQuiz(false);
  }

  /* ============================================================
     LEADERBOARD — friends + global ELO/XP
     ============================================================ */
  let lbTab = "global-elo";
  function renderLeaderboard() {
    return `
    <div class="tabs">
      <button class="tab ${lbTab === "friends" ? "on" : ""}" data-lb="friends">👥 Friends (this device)</button>
      <button class="tab ${lbTab === "global-elo" ? "on" : ""}" data-lb="global-elo">🌍 Global · ELO</button>
      <button class="tab ${lbTab === "global-xp" ? "on" : ""}" data-lb="global-xp">⚡ Global · XP</button>
    </div>
    <div id="lbBody"><div class="card"><p class="small muted">Loading…</p></div></div>`;
  }
  function wireLeaderboard(view) {
    $$("[data-lb]", view).forEach((b) => b.addEventListener("click", () => { lbTab = b.dataset.lb; render(); }));
    paintLeaderboard();
  }
  async function paintLeaderboard() {
    const el = $("#lbBody");
    if (!el) return;
    if (lbTab === "friends") {
      const rows = ["A", "B"].map((k) => ({ k, p: state.profiles[k], st: statsOf(state.profiles[k]) }))
        .sort((a, b) => b.p.xp - a.p.xp);
      el.innerHTML = `<div class="card"><div class="card-title">👥 Head-to-head <small>this device</small></div>
        ${rows.map((r, i) => `<div class="lb-row"><span class="lb-rank ${i === 0 ? "r1" : ""}">${i + 1}</span>
          <span style="flex:1"><b>${esc(r.p.name)}</b> <span class="muted small">· Lv ${levelOf(r.p.xp).lvl} ${esc(levelOf(r.p.xp).name)}</span></span>
          <span class="chip violet">⚡ ${r.p.xp}</span><span class="chip">🎯 ${r.st.attempted ? Math.round(r.st.accuracy * 100) + "%" : "—"}</span></div>`).join("")}
        ${SUBJECTS.map((s) => {
          const cells = ["A", "B"].map((k) => {
            const st = statsOf(state.profiles[k]);
            const v = st.subj[s] || { attempted: 0, correct: 0 };
            return { name: state.profiles[k].name, acc: v.attempted ? v.correct / v.attempted : 0, n: v.attempted };
          });
          return `<div style="margin-top:14px"><div class="card-title" style="margin-bottom:10px"><span style="color:${SUBJECT_META[s].color}">${SUBJECT_META[s].icon} ${esc(s)}</span></div>
            ${cells.map((c) => `<div class="kv"><span>${esc(c.name)} <span class="muted">(${c.n})</span></span>
              <span style="display:flex;gap:8px;align-items:center;min-width:150px"><span class="bar"><i style="width:${Math.round(c.acc * 100)}%;background:${SUBJECT_META[s].color}"></i></span><b>${c.n ? Math.round(c.acc * 100) + "%" : "—"}</b></span></div>`).join("")}</div>`;
        }).join("")}</div>`;
      return;
    }
    if (!served) {
      el.innerHTML = `<div class="card"><div class="card-title">🌍 Global leaderboard</div>
        <p class="small muted">Open the app through the server (<code>npm start</code>) and sign in to join the global ELO ladder.</p></div>`;
      return;
    }
    try {
      const sort = lbTab === "global-xp" ? "xp" : "elo";
      const d = await apiGet("/api/leaderboard?sort=" + sort + "&limit=50");
      leaderboardCache = { at: Date.now(), rows: d.rows || [], sort };
      const rows = d.rows || [];
      const myRank = loggedIn() && rows.find((r) => r.username === session.user.username);
      el.innerHTML = `<div class="card"><div class="card-title">🌍 Global ladder <small>top ${rows.length} · ${sort === "xp" ? "XP grinders" : "battle ELO"} · live</small></div>
        ${loggedIn() ? `<p class="small muted" style="margin:0 0 10px">You: <b>${esc(session.user.username)}</b> · ${session.user.elo} ELO · ${session.user.xp} XP${myRank ? " · rank #" + myRank.rank : ""}</p>` : `<p class="small muted" style="margin:0 0 10px"><button class="btn sm primary" id="lbAuth">Sign in to get ranked</button></p>`}
        ${rows.length ? rows.map((r) => `
          <div class="lb-row" ${loggedIn() && r.username === session.user.username ? 'style="background:rgba(124,92,255,.08);border-radius:10px;padding-left:8px;padding-right:8px"' : ""}>
            <span class="lb-rank ${r.rank <= 3 ? "r" + r.rank : ""}">${r.rank}</span>
            <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${esc(r.username)}</b>
              <span class="muted small"> · ${r.wins}W/${r.losses}L${r.streak ? " · 🔥" + r.streak : ""}</span></span>
            <span class="tier-chip tier-${r.tier.replace(" ", "")}">${r.tierIcon} ${esc(r.tier)}</span>
            <b style="font-variant-numeric:tabular-nums">${sort === "xp" ? r.xp + " XP" : r.elo}</b>
          </div>`).join("") : `<p class="small muted">No ranked players yet — win a battle to claim rank #1.</p>`}
        <p class="small muted" style="margin:12px 0 0">Tiers: 🌱 Rookie &lt;1000 · ⚔ Aspirant 1000+ · 🔥 Topper 1200+ · 💎 Ranker 1400+ · 👑 AIR 1 1600+. ELO updates after every rated battle (both players signed in).</p>
      </div>`;
      const la = $("#lbAuth");
      if (la) la.addEventListener("click", () => openAuth("register"));
    } catch (e) {
      el.innerHTML = `<div class="card"><p class="small muted">Couldn't load the board (${esc(e.message)}). Check your connection.</p><div class="btn-row"><button class="btn sm" id="lbRetry">Retry</button></div></div>`;
      const rt = $("#lbRetry");
      if (rt) rt.addEventListener("click", paintLeaderboard);
    }
  }

  /* ============================================================
     MISTAKES — SM-2 notebook + review sessions
     ============================================================ */
  let mistTab = "due";
  function renderMistakes() {
    const p = me();
    const { due, later, mastered } = mistakeLists(p);
    const list = mistTab === "due" ? due : mistTab === "later" ? later : mastered;
    const pill = (m) => {
      if (m.mastered) return `<span class="due-pill done">✓ mastered</span>`;
      const d = m.nextDue - Date.now();
      if (d <= 0) return `<span class="due-pill over">overdue</span>`;
      if (d < 864e5) return `<span class="due-pill today">due ${Math.max(1, Math.round(d / 36e5))}h</span>`;
      return `<span class="due-pill later">in ${Math.round(d / 864e5)}d</span>`;
    };
    return `
    <div class="card">
      <div class="card-title">📕 Mistake notebook <small>SM-2 spaced repetition</small></div>
      <p class="small muted" style="margin:0 0 14px">Every miss reschedules itself: <b>1 day → 3 days → 7 days → mastered</b>. Get it right 3 reviews in a row to graduate it.</p>
      <div class="btn-row" style="margin-bottom:14px">
        ${due.length ? `<button class="btn primary" id="startReview">▶ Review ${due.length} due</button>` : `<button class="btn" disabled>🎉 Nothing due</button>`}
        ${!due.length && later.length ? `<button class="btn" id="startEarly">⚡ Practice ${Math.min(20, later.length)} scheduled early</button>` : ""}
      </div>
      <div class="tabs">
        <button class="tab ${mistTab === "due" ? "on" : ""}" data-mt="due">🔴 Due (${due.length})</button>
        <button class="tab ${mistTab === "later" ? "on" : ""}" data-mt="later">🕓 Scheduled (${later.length})</button>
        <button class="tab ${mistTab === "mastered" ? "on" : ""}" data-mt="mastered">✅ Mastered (${mastered.length})</button>
      </div>
      <div id="mistList">
        ${list.length ? list.slice(0, 60).map((m) => {
          const q = QUESTIONS[m.qid];
          if (!q) return "";
          return `<div class="mist-card ${m.mastered ? "mastered" : m.nextDue <= Date.now() ? "due" : ""}">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
              ${pill(m)}
              <span class="chip">${SUBJECT_META[q.s].icon} ${esc(q.c)}</span>
              <span class="chip">rep ${m.reps || 0}/3 · EF ${(m.ef || 2.5).toFixed(1)}</span>
            </div>
            <div style="font-size:14px;line-height:1.6">${rich(q.q)}</div>
            <div class="btn-row" style="margin-top:8px"><button class="btn sm ghost" data-practice="${m.qid}">Practice this</button></div>
          </div>`;
        }).join("") : `<p class="small muted">${mistTab === "due" ? "Inbox zero 🎉. Miss a question and it lands here automatically." : mistTab === "later" ? "Nothing scheduled — future reviews appear here with countdowns." : "Nothing mastered yet — review due cards 3× to graduate them."}</p>`}
      </div>
    </div>`;
  }
  function wireMistakes(view) {
    $$("[data-mt]", view).forEach((b) => b.addEventListener("click", () => { mistTab = b.dataset.mt; render(); }));
    const sr = $("#startReview", view);
    if (sr) sr.addEventListener("click", startReview);
    const se = $("#startEarly", view);
    if (se) se.addEventListener("click", () => {
      const { later } = mistakeLists(me());
      if (!later.length) return;
      startQuiz("review", shuffle(later).slice(0, 20).map((m) => ({
        q: shuffleQuestion(QUESTIONS[m.qid]), selected: null, checked: false, correct: null,
        visited: false, marked: false, hintUsed: false, t0: 0, timeMs: 0
      })));
    });
    $$("[data-practice]", view).forEach((b) => b.addEventListener("click", () => {
      const q = QUESTIONS[Number(b.dataset.practice)];
      if (!q) return;
      startQuiz("review", [{ q: shuffleQuestion(q), selected: null, checked: false, correct: null, visited: true, marked: false, hintUsed: false, t0: Date.now(), timeMs: 0 }]);
    }));
  }
  function startReview() {
    const { due } = mistakeLists(me());
    if (!due.length) { toast("Nothing due — nice!"); return; }
    const items = shuffle(due).slice(0, 20).map((m) => ({
      q: shuffleQuestion(QUESTIONS[m.qid]), selected: null, checked: false, correct: null,
      visited: false, marked: false, hintUsed: false, t0: 0, timeMs: 0
    }));
    startQuiz("review", items);
  }

  /* ============================================================
     PROGRESS — heatmap, activity, sessions
     ============================================================ */
  function renderProgress() {
    const p = me();
    const st = statsOf(p);
    const lv = levelOf(p.xp);
    const streak = streakOf(p);
    const { due, mastered } = mistakeLists(p);
    const heat = SUBJECTS.map((s) => {
      const chaps = Object.entries(st.chap).filter(([, v]) => v.subject === s)
        .sort((a, b) => b[1].attempted - a[1].attempted);
      if (!chaps.length) return `<div class="heat-subj"><div class="card-title" style="color:${SUBJECT_META[s].color}">${SUBJECT_META[s].icon} ${s} <small>no attempts yet</small></div></div>`;
      return `<div class="heat-subj"><div class="card-title" style="color:${SUBJECT_META[s].color}">${SUBJECT_META[s].icon} ${s}</div>
        <div class="heat-grid">${chaps.map(([c, v]) => {
          const acc = v.correct / v.attempted;
          const cls = v.attempted < 3 ? "heat-0" : acc >= 0.85 ? "heat-4" : acc >= 0.7 ? "heat-3" : acc >= 0.45 ? "heat-2" : "heat-1";
          const avg = v.timed ? (v.timeMs / v.timed / 1000).toFixed(0) + "s/Q" : "—";
          return `<div class="heat-cell ${cls}"><b title="${esc(c)}">${esc(c)}</b>
            <span class="hv">${Math.round(acc * 100)}%</span>
            <span class="hs">${v.attempted} tries · ${avg}</span></div>`;
        }).join("")}</div></div>`;
    }).join("");
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      days.push({ k, n: p.days[k] || 0, label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) });
    }
    const mx = Math.max(1, ...days.map((d) => d.n));
    const ranked = Object.entries(st.chap).filter(([, v]) => v.attempted >= 3)
      .sort((a, b) => (a[1].correct / a[1].attempted) - (b[1].correct / b[1].attempted));
    return `
    <div class="grid-2">
      <div class="card"><div class="card-title">⚡ ${esc(p.name)} <small>Level ${lv.lvl} · ${esc(lv.name)}</small></div>
        <div class="xp-track"><div class="xp-fill" style="width:${Math.round(lv.progress * 100)}%"></div></div>
        <div class="stat-row">
          <div class="stat-mini"><b>${p.xp}</b><span>XP</span></div>
          <div class="stat-mini"><b>${st.unique.toLocaleString("en-IN")}</b><span>unique</span></div>
          <div class="stat-mini"><b>${st.attempted ? Math.round(st.accuracy * 100) + "%" : "—"}</b><span>accuracy</span></div>
          <div class="stat-mini"><b>🔥${streak}</b><span>day streak</span></div>
        </div>
        <div class="kv" style="margin-top:10px"><span>Avg time / question</span><b>${st.avgSec ? st.avgSec.toFixed(0) + "s" : "—"}</b></div>
        <div class="kv"><span>Reviews due / mastered</span><b>${due.length} / ${mastered.length}</b></div>
        ${loggedIn() ? `<div class="kv"><span>Battle ELO</span><b>${session.user.elo} · ${tierForElo(session.user.elo).icon} ${tierForElo(session.user.elo).name} (${session.user.wins}W/${session.user.losses}L/${session.user.draws}D)</b></div>` : ""}
        ${ranked.length ? `<div class="kv"><span>Weakest</span><b style="color:#fda4af">${esc(ranked[0][0])}</b></div>
        <div class="kv"><span>Strongest</span><b style="color:#6ee7b7">${esc(ranked[ranked.length - 1][0])}</b></div>` : ""}
      </div>
      <div class="card"><div class="card-title">📅 Activity <small>last 14 days</small></div>
        <div class="act-chart">${days.map((d) => `<div class="act-bar" style="height:${Math.max(4, Math.round((d.n / mx) * 78))}px;opacity:${d.n ? 1 : 0.25}" data-tip="${esc(d.label)}: ${d.n} Q"></div>`).join("")}</div>
        <p class="small muted" style="margin:8px 0 0">${days.reduce((a, d) => a + d.n, 0)} questions in 14 days</p>
        <div class="card-title" style="margin-top:16px">📚 Subject accuracy</div>
        ${SUBJECTS.map((s) => {
          const v = st.subj[s] || { attempted: 0, correct: 0 };
          const acc = v.attempted ? Math.round((v.correct / v.attempted) * 100) : 0;
          return `<div class="kv"><span>${SUBJECT_META[s].icon} ${s} <span class="muted">(${v.attempted})</span></span>
            <span style="display:flex;gap:8px;align-items:center;min-width:150px"><span class="bar"><i style="width:${acc}%;background:${SUBJECT_META[s].color}"></i></span><b>${v.attempted ? acc + "%" : "—"}</b></span></div>`;
        }).join("")}
      </div>
    </div>
    <div class="card"><div class="card-title">🗺 Chapter mastery heatmap <small>accuracy × volume · avg time per Q</small></div>${heat}</div>
    <div class="card"><div class="card-title">🕘 Recent sessions</div>
      ${p.sessions.length ? p.sessions.slice(0, 12).map((s) => `
        <div class="kv"><span>${s.mode === "test" ? "📋 Mock" : s.mode === "review" ? "📕 Review" : "🎯 Practice"} · ${s.correct}/${s.total} ${s.score !== undefined ? `· <b style="color:${s.score >= 0 ? "#6ee7b7" : "#fda4af"}">${s.score > 0 ? "+" : ""}${s.score}</b>` : ""} <span class="muted">· +${s.xp} XP · ${timeAgo(s.at)}</span></span>
        <b>${Math.round((s.correct / s.total) * 100)}%</b></div>`).join("") : `<p class="small muted">No sessions yet.</p>`}
    </div>`;
  }
  function wireProgress() {}

  /* ============================================================
     QUESTION BANK
     ============================================================ */
  let bankFilter = { subject: "all", q: "", pyq: false, page: 0 };
  const BANK_PER = 12;
  function renderBank() {
    const q = bankFilter.q.trim().toLowerCase();
    let pool = QUESTIONS.filter((x) =>
      (bankFilter.subject === "all" || x.s === bankFilter.subject) &&
      (!bankFilter.pyq || x.pyq) &&
      (!q || (x.q + " " + x.c + " " + (x.o || []).join(" ")).toLowerCase().includes(q)));
    const pages = Math.max(1, Math.ceil(pool.length / BANK_PER));
    bankFilter.page = Math.min(bankFilter.page, pages - 1);
    const slice = pool.slice(bankFilter.page * BANK_PER, bankFilter.page * BANK_PER + BANK_PER);
    const pills = ["all"].concat(SUBJECTS).map((s) =>
      `<button class="pill ${bankFilter.subject === s ? "on" : ""}" data-bsub="${s}">${s === "all" ? "All subjects" : SUBJECT_META[s].icon + " " + s}</button>`).join("");
    return `
    <div class="card">
      <div class="card-title">📚 Question bank <small>${pool.length.toLocaleString("en-IN")} / ${QUESTIONS.length.toLocaleString("en-IN")}</small></div>
      <div class="field"><input id="bankQ" class="text-input" placeholder="Search questions, chapters, options…" value="${esc(bankFilter.q)}" /></div>
      <div class="field"><div class="pill-row">${pills}<button class="pill ${bankFilter.pyq ? "on" : ""}" id="bankPyq">📜 PYQ only</button></div></div>
      <div id="bankList">${slice.map((x) => `
        <div class="bank-item">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <span class="chip">${SUBJECT_META[x.s].icon} ${esc(x.s)}</span><span class="chip">${esc(x.c)}</span>
            <span class="chip">${x.lvl === 1 ? "🟢" : x.lvl === 2 ? "🟡" : "🔴"}</span>
            ${x.type === "num" ? `<span class="chip gold">Numerical</span>` : ""}
            ${x.pyq ? `<span class="chip violet">📜${x.yr ? " " + esc(x.yr) : ""}</span>` : ""}
          </div>
          <p class="bq">${rich(x.q)}</p>
          ${x.type === "num" ? `<p class="small muted">Answer: <b style="color:#6ee7b7">${esc(x.ans)}</b></p>`
            : `<p class="small muted">${x.o.map((o, i) => `<b>${optLetters(i)}.</b> ${rich(o)}`).join(" &nbsp;·&nbsp; ")}</p>
               <p class="small">Answer: <b style="color:#6ee7b7">${optLetters(x.a)}</b></p>`}
          <p class="small muted" style="margin:4px 0 0">${rich(x.e || "")}</p>
        </div>`).join("") || `<p class="small muted">No matches.</p>`}</div>
      <div class="pager">
        <button class="btn sm" id="bankPrev" ${bankFilter.page === 0 ? "disabled" : ""}>← Prev</button>
        <span class="small muted">Page ${bankFilter.page + 1} / ${pages}</span>
        <button class="btn sm" id="bankNext" ${bankFilter.page >= pages - 1 ? "disabled" : ""}>Next →</button>
      </div>
    </div>`;
  }
  function wireBank(view) {
    $$("[data-bsub]", view).forEach((b) => b.addEventListener("click", () => { bankFilter.subject = b.dataset.bsub; bankFilter.page = 0; render(); }));
    const py = $("#bankPyq", view);
    if (py) py.addEventListener("click", () => { bankFilter.pyq = !bankFilter.pyq; bankFilter.page = 0; render(); });
    const qi = $("#bankQ", view);
    if (qi) {
      qi.addEventListener("input", debounce(() => { bankFilter.q = qi.value; bankFilter.page = 0; render(); const nq = $("#bankQ"); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } }, 350));
      qi.addEventListener("keydown", (e) => { if (e.key === "Enter") { bankFilter.q = qi.value; bankFilter.page = 0; render(); } });
    }
    const bp = $("#bankPrev", view), bn = $("#bankNext", view);
    if (bp) bp.addEventListener("click", () => { bankFilter.page--; render(); });
    if (bn) bn.addEventListener("click", () => { bankFilter.page++; render(); });
  }

  /* ============================================================
     SETTINGS
     ============================================================ */
  function renderSettings() {
    return `
    <div class="card"><div class="card-title">👤 Account</div>
      ${loggedIn() ? `
        <div class="kv"><span>Signed in as</span><b>${esc(session.user.username)}</b></div>
        <div class="kv"><span>ELO · Tier</span><b>${session.user.elo} · ${tierForElo(session.user.elo).icon} ${tierForElo(session.user.elo).name}</b></div>
        <div class="kv"><span>Battles</span><b>${session.user.wins}W / ${session.user.losses}L / ${session.user.draws}D</b></div>
        <div class="kv"><span>Cloud sync</span><b>${syncState === "synced" ? "☁ ✓ up to date" : syncState === "syncing" ? "☁ … syncing" : "☁ ✕ offline"}</b></div>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn sm" id="setSync">Sync now</button>
          <button class="btn sm ghost" id="setLogout">Sign out</button>
        </div>`
      : `<p class="small muted">Guest mode — progress stays on this device. Sign in to sync XP, mistakes & battles everywhere + join the global ladder.</p>
        <div class="btn-row"><button class="btn primary sm" id="setLogin">Sign in / Create account</button></div>`}
    </div>
    <div class="card"><div class="card-title">🎨 Experience</div>
      <div class="kv"><span>Sound effects</span><button class="btn sm ${soundOn ? "primary" : ""}" id="setSound">${soundOn ? "🔊 On" : "🔇 Off"}</button></div>
      <div class="kv"><span>3D motivational intro</span><button class="btn sm" id="replayIntro">▶ Replay intro</button></div>
      <div class="kv"><span>Motivation lines</span><button class="btn sm" id="setMot">🔥 Motivate me</button></div>
    </div>
    <div class="card"><div class="card-title">💾 Data</div>
      <p class="small muted">Export a backup, restore it on another device, or wipe local data.</p>
      <div class="btn-row">
        <button class="btn sm" id="expBtn">⬇ Export backup</button>
        <button class="btn sm" id="impBtn">⬆ Import backup</button>
        <button class="btn sm ghost" id="resetBtn" style="color:#fda4af">Reset local data</button>
      </div>
      <input type="file" id="impFile" accept="application/json" style="display:none" />
    </div>
    <div class="card"><div class="card-title">ℹ About</div>
      <p class="small muted" style="margin:0">JEE Arena v2 · ${QUESTIONS.length.toLocaleString("en-IN")} questions · Server: ${served ? "connected" : "offline file mode"}${served ? " · DB " + esc(serverConfig.db) + " · WS " + (serverConfig.ws ? "on" : "off") : ""}</p>
    </div>`;
  }
  function wireSettings(view) {
    const sl = $("#setLogin", view);
    if (sl) sl.addEventListener("click", () => openAuth("login"));
    const so = $("#setLogout", view);
    if (so) so.addEventListener("click", () => doLogout());
    const ss = $("#setSync", view);
    if (ss) ss.addEventListener("click", () => pushSync());
    const snd = $("#setSound", view);
    if (snd) snd.addEventListener("click", () => { soundOn = !soundOn; store.set("jee_arena_sound", soundOn ? "1" : "0"); render(); });
    const ri = $("#replayIntro", view);
    if (ri) ri.addEventListener("click", () => {
      if (window.JEESplashReplay) window.JEESplashReplay();
      else toast("Intro unavailable");
    });
    const sm = $("#setMot", view);
    if (sm) sm.addEventListener("click", openMotivation);
    const ex = $("#expBtn", view);
    if (ex) ex.addEventListener("click", () => {
      const blob = new Blob([store.get(STORE_KEY) || "{}"], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "jee-arena-backup-" + todayKey() + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("Backup downloaded", "good");
    });
    const im = $("#impBtn", view), imf = $("#impFile", view);
    if (im && imf) {
      im.addEventListener("click", () => imf.click());
      imf.addEventListener("change", () => {
        const f = imf.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            const data = JSON.parse(r.result);
            if (!data.profiles) throw new Error("bad file");
            store.set(STORE_KEY, JSON.stringify(data));
            load();
            toast("Backup restored", "good");
            render();
          } catch (e) { toast("Invalid backup file", "bad"); }
        };
        r.readAsText(f);
      });
    }
    const rs = $("#resetBtn", view);
    if (rs) rs.addEventListener("click", () => {
      if (confirm("Reset ALL local progress on this device? (Cloud data stays if signed in.)")) {
        store.del(STORE_KEY);
        state = { profiles: { A: defaultProfile("Player 1"), B: defaultProfile("Player 2") }, current: "A", view: "settings", cloudProfile: state.cloudProfile };
        quiz = null;
        render();
        toast("Local data reset");
      }
    });
  }

  /* ============================================================
     BATTLE — WebSocket live client (SSE fallback), matchmaking
     ============================================================ */
  let battle = null;
  let battleTicker = null;
  let battleSetup = { count: 10, timer: 25, pyqOnly: false };
  let queuePoll = null;
  const battleSupported = () => served;
  const otherPlayer = (st) => (st && st.players.find((p) => p.id !== st.you.id)) || null;
  const playerById = (st, id) => (st && st.players.find((p) => p.id === id)) || null;

  function inviteLink() {
    const params = new URLSearchParams(location.search);
    params.delete("battle");
    params.set("battle", battle.code);
    return location.origin + location.pathname + "?" + params.toString();
  }
  function rememberBattle(code) {
    try { store.set("jee_arena_battle", JSON.stringify({ code, playerId: battle.playerId, token: battle.token })); } catch (e) {}
  }
  function forgetBattle() { try { store.del("jee_arena_battle"); } catch (e) {} }
  function savedBattle() {
    try { return JSON.parse(store.get("jee_arena_battle") || "null"); } catch (e) { return null; }
  }
  function serverRemaining() {
    if (!battle || !battle.st || !battle.st.endsAt) return 0;
    return Math.max(0, battle.st.endsAt - (Date.now() + (battle.skew || 0)));
  }

  /* ----- transport ----- */
  function wsURL() {
    return (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws";
  }
  function sendWS(obj) {
    try {
      if (battle && battle.ws && battle.ws.readyState === 1) { battle.ws.send(JSON.stringify(obj)); return true; }
    } catch (e) {}
    return false;
  }
  function connectBattleSocket() {
    if (!battle || !battle.code || !window.WebSocket) return connectBattleStream();
    try { if (battle.ws) battle.ws.close(); } catch (e) {}
    try { if (battle.es) battle.es.close(); } catch (e) {}
    battle.es = null;
    const ws = new WebSocket(wsURL());
    battle.ws = ws;
    battle.conn = "reconnecting";
    renderChrome();
    ws.onopen = () => {
      ws.send(JSON.stringify({ t: "hello", code: battle.code, playerId: battle.playerId, token: battle.token, authToken: session.token || undefined }));
      if (battle.pingTimer) clearInterval(battle.pingTimer);
      battle.pingTimer = setInterval(() => { try { ws.send(JSON.stringify({ t: "ping" })); } catch (e) {} }, 20000);
    };
    ws.onmessage = (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === "welcome" || m.t === "state") {
        battle.wsOk = true; battle.conn = "live"; battle.retries = 0;
        onBattleState(m.state || m.st);
      } else if (m.t === "typing") {
        battle.oppTyping = { id: m.playerId, at: Date.now() };
        paintTyping();
      } else if (m.t === "error") {
        toast(m.message || "Battle error", "bad");
      }
    };
    ws.onclose = () => {
      if (battle.pingTimer) clearInterval(battle.pingTimer);
      battle.wsOk = false;
      if (!battle || !battle.code || battle.stale) return;
      if (battle.st && battle.st.state === "finished") { battle.conn = "live"; renderChrome(); return; }
      battle.conn = "reconnecting";
      renderChrome(); paintConn();
      scheduleReconnect();
    };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  }
  function scheduleReconnect() {
    if (!battle || battle.stale) return;
    battle.retries = (battle.retries || 0) + 1;
    if (battle.retries === 3 && !battle.wsOk) {
      // WS keeps failing (proxy/firewall?) — fall back to SSE
      connectBattleStream();
      return;
    }
    if (battle.retries > 25) {
      battle.conn = "offline";
      renderChrome(); paintConn();
      toast("Connection lost — tap Rejoin to retry", "bad");
      return;
    }
    const wait = Math.min(15000, 800 * Math.pow(1.4, battle.retries));
    setTimeout(() => {
      if (!battle || battle.stale || battle.conn !== "reconnecting") return;
      connectBattleSocket();
    }, wait);
  }
  function connectBattleStream() {
    // SSE fallback (also used when ws package is off server-side)
    if (battle.ws) { try { battle.ws.close(); } catch (e) {} battle.ws = null; }
    if (battle.es) { try { battle.es.close(); } catch (e) {} }
    const url = "/api/events?code=" + encodeURIComponent(battle.code) +
      "&pid=" + encodeURIComponent(battle.playerId) + "&token=" + encodeURIComponent(battle.token);
    const es = new EventSource(url);
    battle.es = es;
    battle.conn = "live"; battle.wsOk = false;
    renderChrome();
    es.onmessage = (ev) => {
      if (!battle) return;
      try { onBattleState(JSON.parse(ev.data)); } catch (e) {}
    };
    es.onerror = () => { battle.conn = "reconnecting"; renderChrome(); paintConn(); };
  }
  async function battleAction(path, body) {
    // prefer WS, fall back to REST
    const map = { "/api/answer": () => sendWS({ t: "answer", choice: body.choice }),
      "/api/ready": () => sendWS({ t: "ready", ready: body.ready }),
      "/api/settings": () => sendWS({ t: "settings", settings: body.settings }),
      "/api/rematch": () => sendWS({ t: "rematch" }),
      "/api/leave": () => sendWS({ t: "leave" }) };
    if (map[path] && map[path]()) return { ok: true };
    return api(path, Object.assign({ code: battle.code, playerId: battle.playerId, token: battle.token }, body));
  }
  let typingThrottle = 0;
  function pulseTyping() {
    const now = Date.now();
    if (now - typingThrottle < 2500) return;
    typingThrottle = now;
    sendWS({ t: "typing" });
  }

  function onBattleState(st) {
    if (!battle || !st) return;
    const prev = battle.st ? battle.st.state : null;
    battle.st = st;
    battle.skew = st.serverNow - Date.now();
    battle.conn = "live";
    if (st.state !== "question") battle.chosen = null;
    if (st.state === "reveal" && prev !== "reveal" && st.roundResult && st.roundResult.per) {
      const myR = st.roundResult.per[st.you.id];
      if (myR && myR.correct) sfx.correct();
      else if (myR) {
        sfx.wrong();
        if (typeof st.roundResult.qid === "number" && QUESTIONS[st.roundResult.qid]) {
          const p = me();
          p.mistakes = p.mistakes || {};
          if (!p.mistakes[st.roundResult.qid]) sm2Update(p, st.roundResult.qid, false);
          save();
        }
      }
    }
    if (st.state === "finished" && prev !== "finished") {
      if (st.winner && st.winner.ids.includes(st.you.id)) { sfx.win(); setTimeout(launchConfetti, 150); }
      recordBattleHistory(st);
    }
    if (state.view === "battle") render();
    else renderChrome();
  }
  function recordBattleHistory(st) {
    if (!battle || battle.recorded === battle.code) return;
    battle.recorded = battle.code;
    const meP = playerById(st, st.you.id);
    const opp = otherPlayer(st);
    const won = st.winner && st.winner.ids.includes(st.you.id);
    const draw = st.winner && st.winner.draw;
    const p = me();
    p.battles = p.battles || [];
    p.battles.unshift({ code: battle.code, vs: opp ? opp.name : "opponent",
      myScore: meP ? meP.score : 0, oppScore: opp ? opp.score : 0,
      result: draw ? "draw" : won ? "win" : "loss", rounds: st.total, at: Date.now() });
    p.battles = p.battles.slice(0, 30);
    // local XP for guests; signed-in users get server XP+ELO (refresh below)
    if (!loggedIn()) p.xp += won && !draw ? 40 : draw ? 20 : 10;
    save();
    if (loggedIn()) {
      apiGet("/api/auth/me").then((d) => { session.user = d.user; persistSession(); renderChrome(); }).catch(() => {});
      pushSync();
    }
  }

  /* ----- create / join / quick match ----- */
  async function createBattle(name) {
    battle = { busy: true, error: null };
    render();
    try {
      const d = await api("/api/create", { name, settings: { count: battleSetup.count, timer: battleSetup.timer, pyqOnly: battleSetup.pyqOnly } });
      const sb = savedBattle();
      battle = { code: d.code, playerId: d.playerId, token: d.token, st: d.state, skew: 0, chosen: null, retries: 0, conn: "live", stale: false };
      rememberBattle(d.code);
      connectBattleSocket();
      render();
    } catch (e) { battle = { error: e.message }; render(); }
  }
  async function joinBattle(code, name) {
    const existing = savedBattle();
    const payload = { code, name };
    if (existing && existing.code === String(code).toUpperCase()) { payload.playerId = existing.playerId; payload.token = existing.token; }
    battle = { busy: true, error: null };
    render();
    try {
      const d = await api("/api/join", payload);
      battle = { code: d.code, playerId: d.playerId, token: d.token, st: d.state, skew: 0, chosen: null, retries: 0, conn: "live", stale: false };
      rememberBattle(d.code);
      try {
        const keep = new URLSearchParams(location.search);
        keep.delete("battle");
        const qs = keep.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
      } catch (e) {}
      connectBattleSocket();
      render();
    } catch (e) { battle = { error: e.message, joinCode: code, needsJoin: true }; render(); }
  }
  function quickMatch() {
    if (!battleSupported()) { toast("Battles need the server"); return; }
    const name = (loggedIn() ? session.user.username : me().name) || "Player";
    battle = { queue: true, queuePos: null, error: null, qws: null, ticket: null };
    render();
    const onMatched = (d) => {
      cleanupQueue();
      battle = { code: d.code, playerId: d.playerId, token: d.token, st: d.state, skew: 0, chosen: null, retries: 0, conn: "live", stale: false };
      rememberBattle(d.code);
      connectBattleSocket();
      toast("Opponent found! ⚔", "good");
      render();
    };
    const cleanupQueue = () => {
      if (queuePoll) clearInterval(queuePoll);
      queuePoll = null;
      if (battle && battle.qws) { try { battle.qws.close(); } catch (e) {} }
    };
    battle.cleanupQueue = cleanupQueue;
    // try WS queue first
    try {
      const ws = new WebSocket(wsURL());
      battle.qws = ws;
      let settled = false;
      ws.onopen = () => ws.send(JSON.stringify({ t: "queue_join", name, authToken: session.token || undefined, settings: { count: 10, timer: 25 } }));
      ws.onmessage = (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (settled) return;
        if (m.t === "matched") { settled = true; onMatched(m); }
        else if (m.t === "queue_waiting") { battle.queuePos = m.position; paintQueue(); }
        else if (m.t === "queue_timeout") { settled = true; cleanupQueue(); battle = { error: "No opponents right now — try a private room." }; render(); }
      };
      ws.onerror = () => { if (!settled) { settled = true; restQueue(); } };
      ws.onclose = () => { if (!settled && battle && battle.queue && !battle.ticket) { /* server may have matched via REST path */ } };
      setTimeout(() => { if (!settled && battle && battle.queue && battle.queuePos == null && !battle.ticket) { /* still waiting, fine */ } }, 4000);
    } catch (e) { restQueue(); }
    async function restQueue() {
      try {
        const d = await api("/api/queue/join", { name, settings: { count: 10, timer: 25 } });
        if (d.matched) return onMatched(d);
        battle.ticket = d.ticket; battle.queuePos = d.position;
        paintQueue();
        queuePoll = setInterval(async () => {
          try {
            const s = await apiGet("/api/queue/status?ticket=" + battle.ticket);
            if (s.matched) { onMatched(s); }
            else if (s.waiting) { battle.queuePos = s.position; paintQueue(); }
            else { cleanupQueue(); battle = { error: "Matchmaking expired — try again." }; render(); }
          } catch (e) {}
        }, 1500);
      } catch (e) { battle = { error: e.message }; render(); }
    }
  }
  function cancelQueue() {
    if (battle && battle.cleanupQueue) battle.cleanupQueue();
    if (battle && battle.ticket) api("/api/queue/leave", { ticket: battle.ticket }).catch(() => {});
    battle = null;
    render();
  }
  function leaveBattle() {
    if (battle && battle.cleanupQueue) battle.cleanupQueue();
    if (battle && battle.code && battle.playerId) {
      battleAction("/api/leave", {}).catch(() => {});
    }
    if (battle) battle.stale = true;
    if (battle && battle.ws) { try { battle.ws.close(); } catch (e) {} }
    if (battle && battle.es) { try { battle.es.close(); } catch (e) {} }
    if (battle && battle.pingTimer) clearInterval(battle.pingTimer);
    if (battleTicker) clearInterval(battleTicker);
    battleTicker = null;
    battle = null;
    forgetBattle();
    render();
  }

  /* ----- battle views ----- */
  function battleScoreHTML(st) {
    const meP = playerById(st, st.you.id);
    const opp = otherPlayer(st);
    const oppThinking = opp && (opp.typing || (battle && battle.oppTyping && Date.now() - battle.oppTyping.at < 4000 && battle.oppTyping.id === opp.id));
    const oppState = !opp ? "waiting…" : st.state === "question" ? (opp.answered ? "✓ answered" : oppThinking ? `<span class="thinking">thinking <i></i><i></i><i></i></span>` : (opp.connected ? "thinking…" : "reconnecting…"))
      : st.state === "lobby" ? (opp.ready ? "✓ ready" : opp.connected ? "in lobby…" : "reconnecting…") : "";
    return `<div class="battle-score">
      <div class="bside you"><b>${esc(meP ? meP.name : "You")}</b><span class="pts">${meP ? meP.score : 0}</span>
        <div class="st">${st.state === "question" ? (st.you.answered ? "✓ locked in" : "pick fast — speed bonus!") : ""}</div></div>
      <div class="vs">VS</div>
      <div class="bside"><b>${esc(opp ? opp.name : "…")}</b><span class="pts">${opp ? opp.score : 0}</span>
        <div class="st" id="oppState">${oppState}</div></div>
    </div>`;
  }
  function paintTyping() {
    const el = $("#oppState");
    if (el && battle && battle.st && battle.st.state === "question") {
      const opp = otherPlayer(battle.st);
      if (opp && !opp.answered) el.innerHTML = `<span class="thinking">thinking <i></i><i></i><i></i></span>`;
    }
  }
  function paintConn() {
    const el = $("#connChip");
    if (el) el.innerHTML = battle && battle.conn === "reconnecting" ? `<span class="conn-dot conn-re"></span>reconnecting…` : `<span class="conn-dot conn-live"></span>live`;
  }
  function paintQueue() {
    const el = $("#queuePos");
    if (el) el.textContent = battle.queuePos ? `Position in queue: #${battle.queuePos}` : "Contacting arena…";
  }

  function renderBattle() {
    if (battle && battle.queue) {
      return `<div class="card"><div class="searching">
        <div class="radar"></div>
        <h3 style="margin:0 0 6px">Finding your opponent…</h3>
        <p class="small muted" id="queuePos">Contacting arena…</p>
        <p class="small muted pulse">10 questions · 25s each · ELO rated if signed in</p>
        <div class="btn-row" style="justify-content:center;margin-top:14px"><button class="btn" id="qCancel">Cancel</button></div>
      </div></div>`;
    }
    if (!battle || (!battle.code && !battle.busy && !battle.needsJoin)) return renderBattleHome();
    if (battle.busy) return `<div class="card"><p class="pulse">⚔ Contacting arena…</p></div>`;
    if (battle.needsJoin) return renderJoinScreen();
    if (battle.error && !battle.code) return renderBattleHome();
    const st = battle.st;
    if (!st) return `<div class="card"><p class="pulse">⚔ Loading battle…</p></div>`;
    if (st.state === "lobby") return renderLobby();
    if (st.state === "countdown") return renderCountdown();
    if (st.state === "question" || st.state === "reveal") return renderBattleQuestion();
    if (st.state === "finished") return renderBattleResult();
    return renderBattleHome();
  }

  function renderBattleHome() {
    const pre = esc(loggedIn() ? session.user.username : me().name || "Player");
    const err = battle && battle.error ? `<div class="banner bad">⚠ ${esc(battle.error)}</div>` : "";
    const saved = savedBattle();
    if (!battleSupported()) {
      return `<div class="card"><div class="card-title">Battle needs the server</div>
        <p class="small muted">This page is open as a local file. Start the server, then open its link on both phones:</p>
        <pre class="codeblock">npm start\n# then open the printed http://…:3000 link</pre></div>`;
    }
    const countPills = [5, 10, 15, 20].map((c) => `<button class="pill ${battleSetup.count === c ? "on" : ""}" data-bcount="${c}">${c}</button>`).join("");
    const timerPills = [[15, "15s"], [25, "25s"], [45, "45s"], [60, "60s"], [0, "🧠 Wise"]].map(([v, l]) =>
      `<button class="pill ${battleSetup.timer === v ? "on" : ""}" data-btimer="${v}">${l}</button>`).join("");
    const mine = (me().battles || []).slice(0, 5);
    return `${err}
      <div class="card hero-card">
        <div class="card-title">⚔ Live 1v1 battles <small>instant sync · ELO rated · auto-reconnect</small></div>
        <div class="field"><div class="field-label">Your name</div>
          <input id="bName" class="text-input" maxlength="20" value="${pre}" ${loggedIn() ? "disabled" : ""} /></div>
        <div class="btn-row">
          <button class="btn battle lg" id="quickBtn">⚡ Quick match</button>
          <button class="btn primary lg" id="createBtn">Create private battle</button>
        </div>
        <p class="small muted" style="margin:10px 0 0">Quick match pairs you with anyone online. Private battles give you an invite link / code for a friend.</p>
      </div>
      <div class="grid-2">
        <div class="card"><div class="card-title">⚙ Private room rules</div>
          <div class="field"><div class="field-label">Questions</div><div class="pill-row">${countPills}</div></div>
          <div class="field"><div class="field-label">Timer / question</div><div class="pill-row">${timerPills}</div></div>
          <div class="field"><div class="pill-row"><button class="pill ${battleSetup.pyqOnly ? "on" : ""}" id="bPyq">📜 PYQ only</button></div></div>
          <div class="field"><div class="field-label">Join with code</div>
            <div style="display:flex;gap:8px"><input id="joinCode" class="text-input" placeholder="5-char code" maxlength="5" style="text-transform:uppercase" />
            <button class="btn" id="joinBtn">Join</button></div></div>
          ${saved ? `<button class="btn sm block" id="rejoinBtn">↩ Rejoin last battle ${esc(saved.code)}</button>` : ""}
        </div>
        <div class="card"><div class="card-title">🕘 Your battle history</div>
          ${mine.length ? mine.map((b) => `
            <div class="kv"><span>${b.result === "win" ? "✅" : b.result === "draw" ? "➖" : "❌"} vs <b>${esc(b.vs)}</b> <span class="muted">· ${timeAgo(b.at)}</span></span>
            <b style="font-variant-numeric:tabular-nums">${b.myScore}–${b.oppScore}</b></div>`).join("")
          : `<p class="small muted">No battles yet — your results, ELO swings and rivalries land here.</p>`}
          ${loggedIn() ? `<p class="small muted">Rated ELO: <b>${session.user.elo}</b> ${tierForElo(session.user.elo).icon} ${tierForElo(session.user.elo).name}</p>` : `<p class="small muted">Tip: sign in so battles count toward global ELO.</p>`}
        </div>
      </div>`;
  }
  function renderJoinScreen() {
    const code = esc(battle.joinCode || "");
    return `<div class="card" style="text-align:center;padding:34px 24px">
      <div style="font-size:44px">⚔</div>
      <h3 style="margin:10px 0 4px">You've been challenged!</h3>
      <p class="muted small">Battle code <b style="color:#c4b5fd">${code}</b>${battle.peek ? ` · host <b>${esc(battle.peek.host)}</b> · ${battle.peek.settings.count} Q` : ""}</p>
      ${battle.error ? `<div class="banner bad">⚠ ${esc(battle.error)}</div>` : ""}
      <div class="field" style="max-width:320px;margin:14px auto"><input id="jName" class="text-input" placeholder="Your name" maxlength="20" value="${esc(loggedIn() ? session.user.username : me().name || "")}" /></div>
      <div class="btn-row" style="justify-content:center"><button class="btn primary lg" id="joinGo">Join the battle</button></div>
    </div>`;
  }
  function renderLobby() {
    const st = battle.st;
    const meP = playerById(st, st.you.id);
    const opp = otherPlayer(st);
    const isHost = st.you.id === st.hostId;
    const link = inviteLink();
    return `
    <div class="card" style="text-align:center">
      <div class="card-title" style="justify-content:center">⏳ Battle lobby <span class="chip violet">code ${esc(st.code)}</span> <span class="chip" id="connChip"><span class="conn-dot conn-live"></span>live</span></div>
      ${battleScoreHTML(st)}
      ${!opp ? `<div class="banner info">Share this link with your friend — the battle starts when both tap ready.<br />
        <code style="word-break:break-all">${esc(link)}</code></div>
        <div class="btn-row" style="justify-content:center;margin-bottom:14px">
          <button class="btn primary" id="copyLink">📋 Copy invite link</button>
          <button class="btn" id="waShare">Share on WhatsApp</button>
        </div>` : ""}
      <div class="small muted" style="margin-bottom:12px">${st.settings.count} questions · ${st.settings.timer ? st.settings.timer + "s each" : "wise timer"} · ${esc(st.settings.subjects.join(", "))}${st.settings.pyqOnly ? " · PYQ only" : ""}</div>
      <div class="btn-row" style="justify-content:center">
        <button class="btn ${meP && meP.ready ? "green" : "primary"} lg" id="readyBtn" ${!opp ? "disabled" : ""}>${meP && meP.ready ? "✓ Ready — waiting…" : "I'm ready ⚔"}</button>
        <button class="btn ghost" id="leaveBtn">Leave</button>
      </div>
      ${battle.conn === "offline" ? `<div class="btn-row" style="justify-content:center;margin-top:10px"><button class="btn primary" id="reconnectBtn">↻ Reconnect</button></div>` : ""}
      ${isHost && !opp ? `<p class="small muted" style="margin:10px 0 0">As host you set the rules on the previous screen. Waiting for opponent…</p>` : ""}
    </div>`;
  }
  function renderCountdown() {
    return `<div class="card" style="text-align:center;padding:50px 24px">
      ${battleScoreHTML(battle.st)}
      <div style="font-size:64px;font-weight:900" id="countNum">3</div>
      <p class="muted">Get ready… same question hits both phones at once.</p>
    </div>`;
  }
  function renderBattleQuestion() {
    const st = battle.st;
    const q = st.question;
    const rr = st.roundResult;
    const reveal = st.state === "reveal";
    const meta = SUBJECT_META[q.s];
    const mine = st.you.answered ? st.you.choice : battle.chosen;
    const letters = ["A", "B", "C", "D"];
    let area = "";
    if (q.type === "num") {
      const myR = reveal && rr ? rr.per[st.you.id] : null;
      area = `<div class="num-box">
          <input id="bNum" type="number" step="any" inputmode="decimal" class="num-input ${myR ? (myR.correct ? "correct" : "wrong") : ""}"
            placeholder="Type answer…" value="${mine !== null && mine !== undefined ? esc(mine) : ""}" ${st.you.answered || reveal ? "disabled" : ""} />
          ${!st.you.answered && !reveal ? `<button class="btn primary" id="bNumGo">Lock ⚡</button>` : ""}
        </div>
        ${reveal ? `<p class="small" style="margin:8px 0 0">Correct: <b style="color:#6ee7b7">${esc(rr.correctAns)}</b> · You: <b style="color:${myR && myR.correct ? "#6ee7b7" : "#fda4af"}">${myR && myR.choice !== null ? esc(myR.choice) : "—"}</b> ${myR && myR.correct ? `· +${myR.points}` : ""}</p>` : ""}`;
    } else {
      area = `<div class="opts">` + q.o.map((text, i) => {
        let cls = "opt";
        if (reveal && rr) {
          cls += " locked";
          if (i === rr.correctIndex) cls += " correct";
          else if (i === mine) cls += " wrong";
          else cls += " dim";
        } else if (st.you.answered) {
          cls += " locked";
          if (i === mine) cls += " sel";
          else cls += " dim";
        } else if (battle.chosen === i) cls += " sel";
        return `<button class="${cls}" data-bopt="${i}" ${st.you.answered || reveal ? "disabled" : ""}><span class="letter">${letters[i]}</span><span class="opt-body">${rich(text)}</span></button>`;
      }).join("") + `</div>`;
    }
    return `
    <div class="timer-wrap">
      <div class="timer-num"><span>Q ${st.round + 1}/${st.total} · ${reveal ? "Answer reveal" : "Answer fast for bonus"}</span><span id="battleTimerNum"></span></div>
      <div class="progress-track" style="margin:0"><div class="progress-fill" id="battleTimerFill" style="width:100%"></div></div>
    </div>
    ${battleScoreHTML(st)}
    <div class="card">
      <div class="quiz-meta" style="margin-bottom:12px">
        <span class="chip">${meta.icon} ${esc(q.s)} · ${esc(q.c)}</span>
        <span class="chip">${q.lvl === 1 ? "🟢" : q.lvl === 2 ? "🟡" : "🔴"}</span>
        ${q.pyq ? `<span class="chip violet">📜${q.yr ? " " + esc(q.yr) : ""}</span>` : ""}
        ${q.type === "num" ? `<span class="chip gold">Numerical</span>` : ""}
      </div>
      <p class="q-text">${rich(q.q)}</p>
      ${area}
      ${reveal && rr ? `<div class="explain"><b class="ex-h">💡 Explanation</b>${rich(rr.explanation || "")}</div>` : ""}
    </div>`;
  }

  /* ----- Speed vs Accuracy post-match graph ----- */
  function battleGraphSVG(st) {
    const ps = st.players;
    if (ps.length < 2 || !st.history.length) return "";
    const [p1, p2] = ps;
    const W = 640, H = 250, padL = 44, padB = 30, padT = 26;
    const maxMs = Math.max(5000, ...st.history.map((h) => Math.max(h.per[p1.id] ? h.per[p1.id].ms || 0 : 0, h.per[p2.id] ? h.per[p2.id].ms || 0 : 0)));
    const n = st.history.length;
    const slot = (W - padL - 14) / n;
    const bw = Math.min(26, slot / 3);
    const y = (ms) => padT + (H - padT - padB) * (1 - (ms || 0) / maxMs);
    let bars = "";
    st.history.forEach((h, i) => {
      const x = padL + i * slot + slot / 2;
      [[p1, "#7c5cff", -bw - 2], [p2, "#22d3ee", 2]].forEach(([p, col, off]) => {
        const r = h.per[p.id] || {};
        const answered = r.ms != null;
        const hh = answered ? (H - padT - padB) * (r.ms / maxMs) : 3;
        bars += `<rect x="${(x + off).toFixed(1)}" y="${(H - padB - hh).toFixed(1)}" width="${bw}" height="${hh.toFixed(1)}" rx="4" fill="${!answered ? "#334155" : r.correct ? col : "#fb7185"}" opacity="${!answered ? 0.7 : r.correct ? 1 : 0.85}">
          <title>${esc(p.name)} Q${i + 1}: ${answered ? (r.ms / 1000).toFixed(1) + "s · " + (r.correct ? "correct" : "wrong") : "skipped"}</title></rect>`;
      });
      bars += `<text x="${x.toFixed(1)}" y="${H - 10}" fill="#8e9dbb" font-size="11" text-anchor="middle">Q${i + 1}</text>`;
    });
    // gridlines
    let grid = "";
    [0.25, 0.5, 0.75, 1].forEach((f) => {
      const yy = padT + (H - padT - padB) * (1 - f);
      grid += `<line x1="${padL}" y1="${yy}" x2="${W - 10}" y2="${yy}" stroke="rgba(255,255,255,.07)" /><text x="${padL - 6}" y="${yy + 4}" fill="#63708e" font-size="10" text-anchor="end">${(maxMs / 1000 * f).toFixed(0)}s</text>`;
    });
    const acc = (p) => {
      const rs = st.history.map((h) => h.per[p.id]).filter((r) => r && r.ms != null);
      if (!rs.length) return 0;
      return Math.round((rs.filter((r) => r.correct).length / st.history.length) * 100);
    };
    const avg = (p) => {
      const rs = st.history.map((h) => h.per[p.id]).filter((r) => r && r.ms != null);
      if (!rs.length) return "—";
      return (rs.reduce((a, r) => a + r.ms, 0) / rs.length / 1000).toFixed(1) + "s";
    };
    return `<div class="graph-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Speed vs accuracy graph">
      ${grid}${bars}
      <circle cx="${padL}" cy="12" r="5" fill="#7c5cff"/><text x="${padL + 10}" y="16" fill="#e8eefb" font-size="12" font-weight="700">${esc(p1.name)} · ${acc(p1)}% · avg ${avg(p1)}</text>
      <circle cx="${padL + 270}" cy="12" r="5" fill="#22d3ee"/><text x="${padL + 280}" y="16" fill="#e8eefb" font-size="12" font-weight="700">${esc(p2.name)} · ${acc(p2)}% · avg ${avg(p2)}</text>
    </svg></div>
    <p class="small muted" style="margin:6px 0 0">Bar height = answer time (shorter is faster) · <b style="color:#6ee7b7">solid</b> = correct · <b style="color:#fda4af">red</b> = wrong · grey = skipped.</p>`;
  }
  function renderBattleResult() {
    const st = battle.st;
    const meP = playerById(st, st.you.id);
    const opp = otherPlayer(st);
    const won = st.winner.ids.includes(st.you.id);
    const draw = st.winner.draw;
    const elo = st.eloInfo && st.eloInfo[st.you.id];
    const oppElo = opp && st.eloInfo && st.eloInfo[opp.id];
    const recap = st.history.map((h, i) => {
      const myR = h.per[st.you.id] || {};
      const opR = opp ? (h.per[opp.id] || {}) : {};
      const mark = (r) => r.ms == null ? "—" : r.correct ? "✓" : "✗";
      const cls = myR.correct ? "good" : "bad";
      return `<div class="kv"><span><span class="chip ${myR.correct ? "good" : myR.ms == null ? "" : "bad"}">Q${i + 1}</span> ${esc(h.question.c)} <span class="muted">· you ${mark(myR)}${myR.ms != null ? " " + (myR.ms / 1000).toFixed(1) + "s" : ""} · ${opp ? esc(opp.name) + " " + mark(opR) + (opR.ms != null ? " " + (opR.ms / 1000).toFixed(1) + "s" : "") : ""}</span></span><b>+${myR.points || 0}</b></div>`;
    }).join("");
    return `
    <div class="card" style="text-align:center">
      <div style="font-size:52px">${draw ? "🤝" : won ? "🏆" : "💔"}</div>
      <h2 style="margin:6px 0 2px">${draw ? "It's a draw!" : won ? "You win!" : `${esc(opp ? opp.name : "Opponent")} wins`}</h2>
      <p class="muted" style="margin:0 0 12px;font-size:22px;font-weight:800;font-variant-numeric:tabular-nums">${meP.score} <span class="muted">–</span> ${opp ? opp.score : 0}</p>
      ${st.eloInfo ? (st.eloInfo.rated
        ? `<p><span class="chip ${elo.delta >= 0 ? "good" : "bad"}">You ${elo.delta >= 0 ? "+" : ""}${elo.delta} → ${elo.elo} ELO</span>
           <span class="chip">${esc(opp.name)} ${oppElo.delta >= 0 ? "+" : ""}${oppElo.delta}</span></p>`
        : `<p class="small muted">Unrated (both players must be signed in for ELO). <button class="btn sm primary" id="resAuth">Sign in</button></p>`)
      : ""}
      <div class="btn-row" style="justify-content:center">
        <button class="btn primary" id="rematchBtn">🔁 Rematch</button>
        <button class="btn" id="newBattleBtn">New battle</button>
        <button class="btn ghost" id="leaveBtn">Home</button>
      </div>
    </div>
    <div class="card"><div class="card-title">📊 Speed vs Accuracy <small>question by question</small></div>${battleGraphSVG(st)}</div>
    <div class="card"><div class="card-title">🧾 Round recap</div>${recap}</div>`;
  }

  function wireBattle(view) {
    if (battleTicker) clearInterval(battleTicker);
    battleTicker = null;
    const tick = () => {
      const fill = $("#battleTimerFill"), num = $("#battleTimerNum"), cn = $("#countNum");
      if (battle && battle.st && (fill || num || cn)) {
        const rem = serverRemaining();
        const dur = battle.st.roundDurationMs || 1;
        if (fill) fill.style.width = Math.max(0, (rem / dur) * 100) + "%";
        if (num) num.textContent = (rem / 1000).toFixed(rem < 10000 ? 1 : 0) + "s";
        if (cn) cn.textContent = Math.max(1, Math.ceil(rem / 1000));
      }
    };
    battleTicker = setInterval(tick, 120);
    tick();

    if (!battle || (!battle.code && !battle.busy && !battle.needsJoin && !battle.queue)) {
      $$("[data-bcount]", view).forEach((b) => b.addEventListener("click", () => { battleSetup.count = Number(b.dataset.bcount); render(); }));
      $$("[data-btimer]", view).forEach((b) => b.addEventListener("click", () => { battleSetup.timer = Number(b.dataset.btimer); render(); }));
      const py = $("#bPyq", view);
      if (py) py.addEventListener("click", () => { battleSetup.pyqOnly = !battleSetup.pyqOnly; render(); });
      const cb = $("#createBtn", view);
      if (cb) cb.addEventListener("click", () => createBattle($("#bName").value.trim() || "Player"));
      const qb = $("#quickBtn", view);
      if (qb) qb.addEventListener("click", () => quickMatch());
      const jb = $("#joinBtn", view);
      if (jb) jb.addEventListener("click", () => {
        const code = $("#joinCode").value.trim();
        if (!code) return toast("Enter the 5-char code");
        joinBattle(code, $("#bName").value.trim() || "Player");
      });
      const rj = $("#rejoinBtn", view);
      if (rj) rj.addEventListener("click", () => {
        const s = savedBattle();
        if (s) joinBattle(s.code, $("#bName").value.trim() || "Player");
      });
      return;
    }
    if (battle.queue) {
      paintQueue();
      const qc = $("#qCancel", view);
      if (qc) qc.addEventListener("click", cancelQueue);
      return;
    }
    if (battle.needsJoin) {
      const jg = $("#joinGo", view);
      if (jg) jg.addEventListener("click", () => joinBattle(battle.joinCode, $("#jName").value.trim() || "Player"));
      return;
    }
    if (!battle.code) return;
    const st = battle.st;
    if (!st) return;

    if (st.state === "lobby") {
      const rb = $("#readyBtn", view);
      if (rb) rb.addEventListener("click", () => {
        const meP = playerById(st, st.you.id);
        battleAction("/api/ready", { ready: !(meP && meP.ready) }).catch((e) => toast(e.message, "bad"));
      });
      const cp = $("#copyLink", view);
      if (cp) cp.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(inviteLink()); toast("Invite link copied", "good"); }
        catch (e) { prompt("Copy your invite link:", inviteLink()); }
      });
      const wa = $("#waShare", view);
      if (wa) wa.addEventListener("click", () => {
        window.open("https://wa.me/?text=" + encodeURIComponent("⚔ Battle me in JEE Arena! " + inviteLink()), "_blank");
      });
      const rc = $("#reconnectBtn", view);
      if (rc) rc.addEventListener("click", () => {
        battle.retries = 0; battle.stale = false; battle.conn = "reconnecting";
        connectBattleSocket(); render();
      });
    }
    if (st.state === "question") {
      $$("[data-bopt]", view).forEach((b) => {
        b.addEventListener("mouseenter", pulseTyping);
        b.addEventListener("click", () => {
          battle.chosen = Number(b.dataset.bopt);
          battleAction("/api/answer", { choice: battle.chosen }).catch((e) => toast(e.message, "bad"));
          render();
        });
      });
      const bn = $("#bNum", view), bg = $("#bNumGo", view);
      if (bn) {
        bn.addEventListener("input", pulseTyping);
        bn.addEventListener("keydown", (e) => { if (e.key === "Enter" && bg) bg.click(); });
        if (!st.you.answered) setTimeout(() => bn.focus(), 100);
      }
      if (bg) bg.addEventListener("click", () => {
        if (bn.value === "" || !Number.isFinite(Number(bn.value))) return toast("Type an answer first");
        battle.chosen = Number(bn.value);
        battleAction("/api/answer", { choice: battle.chosen }).catch((e) => toast(e.message, "bad"));
        render();
      });
    }
    if (st.state === "finished") {
      const rm = $("#rematchBtn", view);
      if (rm) rm.addEventListener("click", () => { battle.recorded = null; battleAction("/api/rematch", {}).catch((e) => toast(e.message, "bad")); });
      const nb = $("#newBattleBtn", view);
      if (nb) nb.addEventListener("click", leaveBattle);
      const ra = $("#resAuth", view);
      if (ra) ra.addEventListener("click", () => openAuth("register"));
    }
    const lv = $("#leaveBtn", view);
    if (lv) lv.addEventListener("click", () => {
      if (st.state === "finished" || st.state === "lobby" || confirm("Leave this battle?")) leaveBattle();
    });
  }

  async function maybeJoinFromLink() {
    const params = new URLSearchParams(location.search);
    const code = (params.get("battle") || "").toUpperCase().trim();
    if (!code || !served) return;
    state.view = "battle";
    battle = { busy: true };
    render();
    try {
      const peek = await apiGet("/api/peek?code=" + encodeURIComponent(code));
      battle = { needsJoin: true, joinCode: code, peek };
    } catch (e) {
      battle = { error: e.message };
    }
    render();
  }

  /* ============================================================
     KEYBOARD + BOOT
     ============================================================ */
  document.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
    if ($("#authModal").classList.contains("open") || $("#motOverlay").classList.contains("open")) {
      if (e.key === "Escape") { closeAuth(); $("#motOverlay").classList.remove("open"); }
      return;
    }
    if (!quiz || quiz.done || quiz.results) return;
    if (state.view !== "practice" && state.view !== "test" && state.view !== "mistakes") return;
    const it = quiz.items[quiz.idx];
    if (["1", "2", "3", "4"].includes(e.key) && it.q.type !== "num" && !it.checked) pickOption(Number(e.key) - 1);
    else if (e.key === "Enter") {
      if (quiz.mode === "test") { if (quiz.idx < quiz.items.length - 1) nextQuestion(); }
      else if (it.checked) nextQuestion();
    }
    else if (e.key === "ArrowRight" && quiz.mode === "test") nextQuestion();
    else if (e.key === "ArrowLeft" && quiz.mode === "test") prevQuestion();
  });

  function wireGlobal() {
    $$("#nav .nav-btn").forEach((b) => b.addEventListener("click", () => { sfx.click(); setView(b.dataset.view); }));
    $$("#bottomNav .bn-btn").forEach((b) => b.addEventListener("click", () => {
      sfx.click();
      if (b.dataset.view === "__more") $("#moreSheet").classList.add("open");
      else setView(b.dataset.view);
    }));
    $$("#moreSheet [data-view]").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
    $("#moreClose").addEventListener("click", () => $("#moreSheet").classList.remove("open"));
    $("#moreSheet").addEventListener("click", (e) => { if (e.target.id === "moreSheet") e.target.classList.remove("open"); });
    $("#motivateBtn").addEventListener("click", openMotivation);
    $("#motClose").addEventListener("click", () => $("#motOverlay").classList.remove("open"));
    $("#motNext").addEventListener("click", () => {
      motIdx++;
      const [q, sub] = MOTIVATION_LINES[motIdx % MOTIVATION_LINES.length];
      $("#motQuote").textContent = "\u201C" + q + "\u201D";
      $("#motSub").textContent = sub;
      sfx.click();
    });
    $("#motCopy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($("#motQuote").textContent + " — " + $("#motSub").textContent); toast("Copied", "good"); }
      catch (e) { toast("Copy failed", "bad"); }
    });
    $("#motOverlay").addEventListener("click", (e) => { if (e.target.id === "motOverlay") e.target.classList.remove("open"); });
    // auth modal
    $$("#authTabs .tab").forEach((b) => b.addEventListener("click", () => { authMode = b.dataset.auth; paintAuthTabs(); }));
    $("#authGo").addEventListener("click", doAuthSubmit);
    $("#authPass").addEventListener("keydown", (e) => { if (e.key === "Enter") doAuthSubmit(); });
    $("#authUser").addEventListener("keydown", (e) => { if (e.key === "Enter") doAuthSubmit(); });
    $("#authClose").addEventListener("click", closeAuth);
    $("#authModal").addEventListener("click", (e) => { if (e.target.id === "authModal") closeAuth(); });
  }

  async function boot() {
    load();
    wireGlobal();
    if (served) {
      try {
        const cfg = await apiGet("/api/config");
        serverConfig = cfg;
        $("#googleWrap").style.display = cfg.googleClientId ? "" : "none";
      } catch (e) { $("#googleWrap").style.display = "none"; }
      await restoreSession();
      setTimeout(initGoogle, 800);
      setTimeout(initGoogle, 2500);
    } else {
      const gw = $("#googleWrap");
      if (gw) gw.style.display = "none";
    }
    // invite link?
    const params = new URLSearchParams(location.search);
    if (params.get("battle") && served) await maybeJoinFromLink();
    else render();
    // KaTeX loads deferred — one gentle re-render so first paint gets crisp math
    // (skipped if the user is mid-quiz, mid-battle, drawing, or typing).
    let kTries = 0;
    const kTimer = setInterval(() => {
      kTries++;
      if (window.katex || kTries > 25) {
        clearInterval(kTimer);
        if (window.katex && !quiz && state.view !== "battle" && !padOpen &&
            (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName))) {
          render();
        }
      }
    }, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

