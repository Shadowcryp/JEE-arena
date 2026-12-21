/* ============================================================
   JEE Arena — app logic (vanilla JS, no dependencies)
   ============================================================ */
(function () {
  "use strict";

  const STORE_KEY = "jee_arena_v1";
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- safe storage (works even if localStorage is blocked) ---------- */
  const memStore = {};
  const store = {
    get(k) {
      try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; }
    },
    set(k, v) {
      try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; }
    }
  };

  /* ---------- helpers ---------- */
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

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
  const todayKey = () => new Date().toISOString().slice(0, 10);

  /* ---------- state ---------- */
  const defaultProfile = (name) => ({
    name,
    xp: 0,
    answered: {},     // qid -> { tries, correct }
    sessions: [],     // { mode, total, correct, xp, at, subjects }
    days: {}          // "YYYY-MM-DD" -> questions answered that day
  });

  let state = {
    profiles: { A: defaultProfile("Player 1"), B: defaultProfile("Player 2") },
    current: "A",
    view: "practice"
  };

  let quiz = null;         // active quiz session
  let setup = {            // persistent setup choices
    subjects: ["Physics", "Chemistry", "Maths"],
    levels: [1, 2, 3],
    count: 10,
    smart: false,
    timed: true,
    pyqOnly: false
  };

  function load() {
    const raw = store.get(STORE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data && data.profiles && data.profiles.A && data.profiles.B) {
        state.profiles = data.profiles;
        state.current = data.current === "B" ? "B" : "A";
        if (data.setup) setup = Object.assign(setup, data.setup);
      }
    } catch (e) { /* corrupted -> fresh start */ }
  }
  function save() {
    store.set(STORE_KEY, JSON.stringify({ profiles: state.profiles, current: state.current, setup }));
  }

  const me = () => state.profiles[state.current];
  const firstName = (p) => (p.name || "Player").trim();

  /* ---------- derived stats ---------- */
  function statsOf(p) {
    let attempted = 0, correct = 0;
    const subj = {};   // subject -> {attempted, correct}
    const chap = {};   // chapter -> {attempted, correct, subject}
    Object.keys(p.answered).forEach((qid) => {
      const a = p.answered[qid];
      const q = QUESTIONS[+qid];
      if (!q) return;
      attempted += a.tries;
      correct += a.correct;
      subj[q.s] = subj[q.s] || { attempted: 0, correct: 0 };
      subj[q.s].attempted += a.tries;
      subj[q.s].correct += a.correct;
      chap[q.c] = chap[q.c] || { attempted: 0, correct: 0, subject: q.s };
      chap[q.c].attempted += a.tries;
      chap[q.c].correct += a.correct;
    });
    return {
      attempted,
      correct,
      accuracy: attempted ? correct / attempted : 0,
      unique: Object.keys(p.answered).length,
      subj,
      chap
    };
  }

  function levelOf(xp) {
    const tiers = [
      [0, "Rookie"], [200, "Aspirant"], [600, "Serious"], [1200, "Topper"], [2500, "Ranker"], [5000, "Legend"]
    ];
    let lvl = 0, name = tiers[0][1];
    for (let i = 0; i < tiers.length; i++) if (xp >= tiers[i][0]) { lvl = i + 1; name = tiers[i][1]; }
    const next = tiers[lvl] ? tiers[lvl][0] : null;
    return { lvl, name, next, progress: next ? clamp01((xp - tiers[lvl - 1][0]) / (next - tiers[lvl - 1][0])) : 1 };
  }

  /* ---------- toast ---------- */
  let toastTimer = null;
  function toast(msg, kind) {
    const el = $("#toast");
    el.textContent = msg;
    clearTimeout(toastTimer);
    el.className = "show" + (kind ? " " + kind : "");
    toastTimer = setTimeout(() => { el.className = kind || ""; }, 2300);
  }

  /* ============================================================
     TOP BAR + PROFILE BOX
     ============================================================ */
  const BATTLE_ICON = { lobby: "⏳", countdown: "🚀", question: "⚔", reveal: "⚔", finished: "🏁" };

  const VIEW_TITLES = {
    practice: "Practice",
    test: "Mock test",
    leaderboard: "Leaderboard",
    progress: "My progress",
    bank: "Question bank",
    battle: "Battle"
  };

  function renderChrome() {
    if (state.view === "battle") {
      const bs = battle && battle.st ? battle.st.state : null;
      $("#viewTitle").textContent = bs === "lobby" ? "Battle lobby"
        : bs === "finished" ? "Battle result"
        : bs ? "Battle in progress" : "Battle";
      const navBtn = document.querySelector('#nav .nav-btn[data-view="battle"] span');
      if (navBtn) navBtn.textContent = (battle && battle.st && BATTLE_ICON[bs]) || "⚔";
      $("#topStats").innerHTML = battle && battle.code
        ? `<span class="chip violet">⚔ ${esc(battle.code)}</span><span class="chip" id="connChip">${battle.st && battle.st.state === "finished" ? "done" : "live"}</span>`
        : `<span class="chip">⚔ online battle</span>`;
      renderProfileBox();
      return;
    }

    $("#viewTitle").textContent = quiz && state.view === "practice" ? "Practice session"
      : quiz && state.view === "test" ? "Mock test in progress"
      : VIEW_TITLES[state.view] || "JEE Arena";

    const p = me();
    const st = statsOf(p);
    const lv = levelOf(p.xp);
    let html = "";
    if (quiz && quiz.limitSec && !quiz.done) {
      html += `<span class="chip gold" id="timerChip">⏱ ${fmtTime(quiz.remaining)}</span>`;
    }
    html += `<span class="chip violet">⚡ ${p.xp} XP · ${esc(lv.name)}</span>`;
    html += `<span class="chip ${st.accuracy >= 0.7 ? "good" : ""}">🎯 ${st.attempted ? Math.round(st.accuracy * 100) + "%" : "—"}</span>`;
    $("#topStats").innerHTML = html;
    renderProfileBox();
  }

  function renderProfileBox() {
    const p = me();
    const lv = levelOf(p.xp);
    const initials = (p.name || "?").trim().slice(0, 1).toUpperCase() || "?";
    const other = state.current === "A" ? "B" : "A";
    $("#profileBox").innerHTML = `
      <div class="profile-row">
        <div class="avatar">${esc(initials)}</div>
        <div class="pname-wrap" style="min-width:0;flex:1">
          <input id="nameInput" value="${esc(p.name)}" maxlength="18" aria-label="Your name" title="Click to rename" />
          <div class="small muted" style="font-size:10.5px;letter-spacing:.4px;text-transform:uppercase">Level ${lv.lvl} · ${esc(lv.name)}</div>
        </div>
      </div>
      <div class="switch-row">
        <button class="btn sm ghost" id="switchBtn" title="Switch to ${esc(state.profiles[other].name)}" style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">⇄ ${esc(state.profiles[other].name)}</button>
      </div>`;

    const input = $("#nameInput");
    input.addEventListener("input", () => {
      p.name = input.value || "Player";
      save();
      const sub = input.parentElement.querySelector("div.small");
      if (sub) sub.textContent = "Level " + lv.lvl + " \u00b7 " + lv.name;
    });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
    $("#switchBtn").addEventListener("click", () => {
      state.current = other;
      save();
      quiz = null;
      toast("Now playing as " + me().name, "good");
      render();
    });
  }

  /* ============================================================
     VIEW: PRACTICE / TEST SETUP
     ============================================================ */
  function filteredPool() {
    let pool = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl) && (!setup.pyqOnly || q.pyq));
    if (!pool.length && setup.pyqOnly) pool = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl));
    if (setup.smart) {
      // prioritise questions this player got wrong before, then unattempted
      const mine = me().answered;
      const score = (q) => {
        const a = mine[q.id];
        if (!a) return 2;
        return a.correct < a.tries ? 3 : 1;
      };
      pool = pool.map((q) => ({ q, k: score(q) + Math.random() * 1.2 }))
                 .sort((a, b) => b.k - a.k)
                 .map((x) => x.q);
      return pool;
    }
    return shuffle(pool);
  }

  function availableCount() {
    let n = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl) && (!setup.pyqOnly || q.pyq)).length;
    if (!n && setup.pyqOnly) {
      n = QUESTIONS.filter((q) => setup.subjects.includes(q.s) && setup.levels.includes(q.lvl)).length;
    }
    return n;
  }

  function renderSetup(mode) {
    const poolLen = availableCount();
    const n = Math.min(setup.count, poolLen);
    const isTest = mode === "test";
    const subjectPills = SUBJECTS.map((s) => `
      <button class="pill ${setup.subjects.includes(s) ? "on " + (s === "Physics" ? "phy" : s === "Chemistry" ? "che" : "mat") : ""}" data-subject="${s}">
        ${SUBJECT_META[s].icon} ${s}
      </button>`).join("");

    const levelPills = [1, 2, 3].map((l) => `
      <button class="pill ${setup.levels.includes(l) ? "on" : ""}" data-level="${l}">${LEVEL_LABELS[l]}</button>`).join("");

    const countPills = [5, 10, 20, 30].map((c) => `
      <button class="pill ${setup.count === c ? "on" : ""}" data-count="${c}">${c} questions</button>`).join("");

    return `
      <div class="card">
        <div class="card-title">${isTest ? "⏱ Build a mock test" : "🎯 Build a practice session"}
          <small>${isTest ? "answered all at once, scored at the end" : "instant feedback + explanation after every question"}</small>
        </div>

        <div class="field">
          <div class="field-label">Subjects</div>
          <div class="pill-row" id="subjPills">${subjectPills}</div>
        </div>

        <div class="field">
          <div class="field-label">Difficulty</div>
          <div class="pill-row" id="lvlPills">${levelPills}</div>
        </div>

        <div class="field">
          <div class="field-label">Question pool</div>
          <div class="pill-row" id="pyqPills">
            <button class="pill ${!setup.pyqOnly ? "on" : ""}" data-pyq="0">All questions</button>
            <button class="pill ${setup.pyqOnly ? "on gold" : ""}" data-pyq="1">PYQ only</button>
          </div>
        </div>

        <div class="field">
          <div class="field-label">Length</div>
          <div class="pill-row" id="cntPills">${countPills}</div>
        </div>

        ${isTest ? `
        <div class="field">
          <div class="field-label">Timer</div>
          <div class="pill-row" id="timePills">
            <button class="pill ${setup.timed ? "on" : ""}" data-timed="1">On — ${Math.round(n * 1.5)} min</button>
            <button class="pill ${!setup.timed ? "on" : ""}" data-timed="0">No timer</button>
          </div>
        </div>` : `
        <div class="field">
          <div class="field-label">Smart mode</div>
          <div class="pill-row" id="smartPills">
            <button class="pill ${setup.smart ? "on" : ""}" data-smart="1">On — serve my weak questions first</button>
            <button class="pill ${!setup.smart ? "on" : ""}" data-smart="0">Off — random mix</button>
          </div>
        </div>`}

        <div class="btn-row" style="margin-top:22px;align-items:center">
          <button class="btn primary" id="startBtn" ${poolLen === 0 ? "disabled" : ""}>
            ${isTest ? "Start test" : "Start practice"} · ${n} question${n === 1 ? "" : "s"}
          </button>
          <span class="small muted">${poolLen === 0
            ? "No questions match these filters — widen the selection."
            : `${poolLen} question${poolLen === 1 ? "" : "s"} available in your selection`}</span>
        </div>
      </div>

      <div class="card">
        <div class="card-title">💡 How this works</div>
        <p class="small muted" style="margin:0">
          Your progress, XP and answers are saved in this browser. Hit <b>⇄ switch player</b> in the sidebar to hand the
          laptop to your friend — you both build separate profiles and the <b>Leaderboard</b> compares you head-to-head.
          ${isTest ? "" : "Use keys <span class='kbd'>1</span>–<span class='kbd'>4</span> to answer and <span class='kbd'>Enter</span> to move on."}
        </p>
      </div>`;
  }

  function wireSetup(view, mode) {
    const rerender = () => { view.innerHTML = renderSetup(mode); wireSetup(view, mode); renderChrome(); };

    $("#subjPills", view).addEventListener("click", (e) => {
      const b = e.target.closest("[data-subject]"); if (!b) return;
      const s = b.dataset.subject;
      const i = setup.subjects.indexOf(s);
      if (i >= 0) setup.subjects.splice(i, 1); else setup.subjects.push(s);
      save(); rerender();
    });
    $("#lvlPills", view).addEventListener("click", (e) => {
      const b = e.target.closest("[data-level]"); if (!b) return;
      const l = +b.dataset.level;
      const i = setup.levels.indexOf(l);
      if (i >= 0) setup.levels.splice(i, 1); else setup.levels.push(l);
      save(); rerender();
    });
    $("#cntPills", view).addEventListener("click", (e) => {
      const b = e.target.closest("[data-count]"); if (!b) return;
      setup.count = +b.dataset.count; save(); rerender();
    });
    const pyq = $("#pyqPills", view);
    if (pyq) pyq.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pyq]"); if (!b) return;
      setup.pyqOnly = b.dataset.pyq === "1"; save(); rerender();
    });
    const smart = $("#smartPills", view);
    if (smart) smart.addEventListener("click", (e) => {
      const b = e.target.closest("[data-smart]"); if (!b) return;
      setup.smart = b.dataset.smart === "1"; save(); rerender();
    });
    const tp = $("#timePills", view);
    if (tp) tp.addEventListener("click", (e) => {
      const b = e.target.closest("[data-timed]"); if (!b) return;
      setup.timed = b.dataset.timed === "1"; save(); rerender();
    });
    $("#startBtn", view).addEventListener("click", () => startQuiz(mode));
  }

  /* ============================================================
     QUIZ ENGINE
     ============================================================ */
  function startQuiz(mode) {
    const pool = filteredPool();
    const n = Math.min(setup.count, pool.length);
    if (!n) return;
    const items = pool.slice(0, n).map((q) => ({ q, selected: null, checked: false, correct: null }));
    quiz = {
      mode,
      items,
      idx: 0,
      streak: 0,
      bestStreak: 0,
      xpEarned: 0,
      startedAt: Date.now(),
      limitSec: mode === "test" && setup.timed ? Math.round(n * 90) : 0,
      remaining: mode === "test" && setup.timed ? Math.round(n * 90) : 0,
      timerId: null,
      done: false
    };
    if (quiz.limitSec) {
      quiz.timerId = setInterval(() => {
        if (!quiz || quiz.done) return clearInterval(quiz.timerId);
        quiz.remaining--;
        const chip = $("#timerChip");
        if (chip) chip.textContent = "⏱ " + fmtTime(quiz.remaining);
        if (quiz.remaining <= 0) { clearInterval(quiz.timerId); gradeQuiz(true); }
      }, 1000);
    }
    render();
  }

  function recordAnswer(q, ok) {
    const p = me();
    const a = p.answered[q.id] || { tries: 0, correct: 0 };
    a.tries++;
    if (ok) a.correct++;
    p.answered[q.id] = a;
    const day = todayKey();
    p.days[day] = (p.days[day] || 0) + 1;
    save();
  }

  function pickOption(i) {
    if (!quiz || quiz.done) return;
    const it = quiz.items[quiz.idx];
    if (it.checked) return;
    it.selected = i;
    if (quiz.mode === "practice") {
      it.checked = true;
      it.correct = i === it.q.a;
      if (it.correct) {
        quiz.streak++;
        quiz.bestStreak = Math.max(quiz.bestStreak, quiz.streak);
        const bonus = quiz.streak >= 3 ? 5 : 0;
        quiz.xpEarned += 10 + bonus;
        me().xp += 10 + bonus;
      } else {
        quiz.streak = 0;
      }
      recordAnswer(it.q, it.correct);
      render();
    } else {
      render();
    }
  }

  function nextQuestion() {
    if (!quiz) return;
    const it = quiz.items[quiz.idx];
    if (quiz.mode === "practice" && !it.checked) return;
    if (quiz.idx < quiz.items.length - 1) {
      quiz.idx++;
      render();
    } else if (quiz.mode === "test") {
      gradeQuiz(false);
    } else {
      finishQuiz();
    }
  }

  function prevQuestion() {
    if (!quiz || quiz.idx === 0) return;
    quiz.idx--;
    render();
  }

  function gradeQuiz(timedOut) {
    if (!quiz || quiz.done) return;
    clearInterval(quiz.timerId);
    quiz.done = true;
    quiz.items.forEach((it) => {
      it.checked = true;
      it.correct = it.selected !== null && it.selected === it.q.a;
      if (it.selected !== null) recordAnswer(it.q, it.correct);
    });
    quiz.xpEarned = quiz.items.filter((i) => i.correct).length * 15;
    me().xp += quiz.xpEarned;
    quiz.bestStreak = Math.max(quiz.bestStreak, bestRun(quiz.items));
    save();
    if (timedOut) toast("Time's up — test submitted", "bad");
    finishQuiz(true);
  }

  function bestRun(items) {
    let best = 0, run = 0;
    items.forEach((i) => { if (i.correct) { run++; best = Math.max(best, run); } else run = 0; });
    return best;
  }

  function finishQuiz(keepQuiz) {
    const p = me();
    const correct = quiz.items.filter((i) => i.correct).length;
    const attempted = quiz.items.filter((i) => i.selected !== null).length;
    const subjects = Array.from(new Set(quiz.items.map((i) => i.q.s)));
    p.sessions.unshift({
      mode: quiz.mode,
      total: quiz.items.length,
      correct,
      attempted,
      xp: quiz.xpEarned,
      at: Date.now(),
      subjects,
      seconds: Math.round((Date.now() - quiz.startedAt) / 1000)
    });
    p.sessions = p.sessions.slice(0, 40);
    save();
    quiz.results = true;
    render();
  }

  /* ---------- quiz view ---------- */
  function renderQuiz() {
    if (quiz.results) return renderResults();
    const it = quiz.items[quiz.idx];
    const q = it.q;
    const total = quiz.items.length;
    const pct = Math.round((quiz.idx / total) * 100);
    const meta = SUBJECT_META[q.s];
    const letters = ["A", "B", "C", "D"];

    const opts = q.o.map((text, i) => {
      let cls = "opt";
      if (it.checked) {
        cls += " locked";
        if (i === q.a) cls += " correct";
        else if (i === it.selected) cls += " wrong";
        else cls += " dim";
      } else if (it.selected === i) cls += " sel";
      return `<button class="${cls}" data-opt="${i}">
                <span class="letter">${letters[i]}</span><span>${esc(text)}</span>
              </button>`;
    }).join("");

    const explain = it.checked
      ? `<div class="explain"><b>${it.correct ? "✓ Correct — why" : "✗ Not quite — why"}</b>${esc(q.e)}</div>`
      : "";

    const isLast = quiz.idx === total - 1;
    let footLeft = "";
    if (quiz.mode === "test") {
      footLeft = `<button class="btn ghost sm" id="prevBtn" ${quiz.idx === 0 ? "disabled" : ""}>← Previous</button>`;
    }
    let footRight = "";
    if (quiz.mode === "practice") {
      footRight = `<button class="btn primary" id="nextBtn" ${it.checked ? "" : "disabled"}>
        ${isLast ? "Finish & see score" : "Next question →"}
      </button>`;
    } else {
      footRight = isLast
        ? `<button class="btn primary" id="submitBtn">Submit test</button>`
        : `<button class="btn primary" id="nextBtn">Next →</button>`;
    }

    return `
      <div class="quiz-head">
        <div class="quiz-meta">
          <span class="chip">Question ${quiz.idx + 1} / ${total}</span>
          <span class="chip" style="color:${meta.color};border-color:${meta.color}44;background:${meta.color}14">${meta.icon} ${esc(q.s)} · ${esc(q.c)}</span>
          <span class="chip">${LEVEL_LABELS[q.lvl]}</span>
          ${q.pyq ? `<span class="chip gold">PYQ${q.yr ? " · " + esc(q.yr) : ""}</span>` : ""}
          ${quiz.mode === "practice" && quiz.streak >= 2 ? `<span class="chip gold">🔥 ${quiz.streak} in a row</span>` : ""}
        </div>
        <div class="quiz-meta">
          <button class="btn ghost sm" id="quitBtn">✕ End session</button>
        </div>
      </div>

      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>

      <div class="card">
        <p class="q-text">${esc(q.q)}</p>
        <div class="opts" id="opts">${opts}</div>
        ${explain}
        <div class="quiz-foot">
          <div>${footLeft}</div>
          <div style="display:flex;gap:10px;align-items:center">
            ${quiz.mode === "practice" && !it.checked ? `<span class="small muted hide-sm">Pick an option — <span class="kbd">1</span>–<span class="kbd">4</span></span>` : ""}
            ${footRight}
          </div>
        </div>
      </div>

      ${quiz.mode === "test" ? `<div class="card"><div class="card-title">Answer sheet <small>${quiz.items.filter(i => i.selected !== null).length} of ${total} answered</small></div>
        <div class="pill-row" id="sheet">${quiz.items.map((x, i) => `<button class="pill ${i === quiz.idx ? "on" : ""}" data-jump="${i}" style="min-width:40px">${i + 1}${x.selected !== null ? " •" : ""}</button>`).join("")}</div>
      </div>` : ""}
    `;
  }

  function wireQuiz(view) {
    const opts = $("#opts", view);
    if (opts) opts.addEventListener("click", (e) => {
      const b = e.target.closest("[data-opt]"); if (!b) return;
      pickOption(+b.dataset.opt);
    });
    const next = $("#nextBtn", view);
    if (next) next.addEventListener("click", nextQuestion);
    const prev = $("#prevBtn", view);
    if (prev) prev.addEventListener("click", prevQuestion);
    const submit = $("#submitBtn", view);
    if (submit) submit.addEventListener("click", () => {
      const unanswered = quiz.items.filter((i) => i.selected === null).length;
      if (unanswered && !confirm(`${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered. Submit anyway?`)) return;
      gradeQuiz(false);
    });
    const sheet = $("#sheet", view);
    if (sheet) sheet.addEventListener("click", (e) => {
      const b = e.target.closest("[data-jump]"); if (!b) return;
      quiz.idx = +b.dataset.jump; render();
    });
    const quit = $("#quitBtn", view);
    if (quit) quit.addEventListener("click", () => {
      if (quiz.mode === "test" && !quiz.done) {
        if (!confirm("End this test without submitting? Your answers won't be scored.")) return;
        clearInterval(quiz.timerId);
      }
      quiz = null; render(); toast("Session ended");
    });
  }

  /* ---------- results ---------- */
  function renderResults() {
    const total = quiz.items.length;
    const correct = quiz.items.filter((i) => i.correct).length;
    const skipped = quiz.items.filter((i) => i.selected === null).length;
    const wrong = total - correct - skipped;
    const acc = total ? correct / total : 0;
    const secs = Math.round((Date.now() - quiz.startedAt) / 1000);
    const R = 56, C = 2 * Math.PI * R;
    const color = acc >= 0.8 ? "#34d399" : acc >= 0.5 ? "#fbbf24" : "#fb7185";

    const subjAgg = {};
    quiz.items.forEach((it) => {
      subjAgg[it.q.s] = subjAgg[it.q.s] || { total: 0, correct: 0 };
      subjAgg[it.q.s].total++;
      if (it.correct) subjAgg[it.q.s].correct++;
    });
    const subjBars = Object.keys(subjAgg).map((s) => {
      const v = subjAgg[s];
      const pct = Math.round((v.correct / v.total) * 100);
      return `<div class="bar-row">
        <span>${SUBJECT_META[s].icon} ${esc(s)}</span>
        <span class="bar"><i style="width:${pct}%;background:${SUBJECT_META[s].color}"></i></span>
        <span class="muted" style="text-align:right">${v.correct}/${v.total}</span>
      </div>`;
    }).join("");

    const wrongItems = quiz.items.filter((i) => !i.correct);
    const review = wrongItems.length ? wrongItems.map((it) => {
      const q = it.q;
      const yours = it.selected === null ? `<span class="no">skipped</span>` : `<span class="no">${esc(q.o[it.selected])}</span>`;
      return `<div class="review-item">
        <p class="rq"><span class="dot ${q.s}" style="display:inline-block;margin:0 8px 0 0"></span>${esc(q.q)}</p>
        <p class="ra">Your answer: ${yours} &nbsp;·&nbsp; Correct: <b class="ok">${esc(q.o[q.a])}</b></p>
        <p class="ra" style="margin-top:7px">${esc(q.e)}</p>
      </div>`;
    }).join("") : `<p class="small muted" style="margin:0">Nothing to review — every answer was correct. 🔥</p>`;

    const verdict = acc === 1 ? "Flawless. Absolutely flawless." : acc >= 0.8 ? "Strong session — you're on top of this." :
      acc >= 0.5 ? "Decent. Review the misses below and run it again." : "Rough one — read the explanations, then try again.";

    return `
      <div class="card">
        <div class="score-hero">
          <div class="ring">
            <svg width="132" height="132">
              <circle cx="66" cy="66" r="${R}" stroke="rgba(255,255,255,.08)" stroke-width="11" fill="none" />
              <circle cx="66" cy="66" r="${R}" stroke="${color}" stroke-width="11" fill="none" stroke-linecap="round"
                stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - acc)}" />
            </svg>
            <div class="ring-val">${Math.round(acc * 100)}%<small>accuracy</small></div>
          </div>
          <div style="flex:1;min-width:220px">
            <h2 style="margin:0 0 6px;font-size:22px">${quiz.mode === "test" ? "Test complete" : "Session complete"}</h2>
            <p class="muted" style="margin:0 0 4px">${verdict}</p>
            <div class="btn-row" style="margin-top:14px">
              <button class="btn primary" id="againBtn">Keep practising</button>
              ${wrongItems.length ? `<button class="btn" id="retryWrongBtn">Redo the ${wrongItems.length} I missed</button>` : ""}
              <button class="btn ghost" id="homeBtn">Back to setup</button>
            </div>
          </div>
        </div>

        <div class="stat-grid">
          <div class="stat"><b style="color:#6ee7b7">${correct}</b><span>Correct</span></div>
          <div class="stat"><b style="color:#fda4af">${wrong}</b><span>Wrong</span></div>
          <div class="stat"><b>${skipped}</b><span>Skipped</span></div>
          <div class="stat"><b style="color:#c4b5fd">+${quiz.xpEarned}</b><span>XP earned</span></div>
          <div class="stat"><b>${fmtTime(secs)}</b><span>Time taken</span></div>
          <div class="stat"><b>${quiz.bestStreak}</b><span>Best streak</span></div>
        </div>
      </div>

      ${subjBars ? `<div class="card"><div class="card-title">Breakdown by subject</div>${subjBars}</div>` : ""}

      <div class="card">
        <div class="card-title">${wrongItems.length ? "Review — what you missed" : "Review"} <small>${wrongItems.length} question${wrongItems.length === 1 ? "" : "s"}</small></div>
        ${review}
      </div>`;
  }

  function wireResults(view) {
    const again = $("#againBtn", view);
    if (again) again.addEventListener("click", () => { quiz = null; render(); });
    const home = $("#homeBtn", view);
    if (home) home.addEventListener("click", () => { quiz = null; render(); });
    const retry = $("#retryWrongBtn", view);
    if (retry) retry.addEventListener("click", () => {
      const wrong = quiz.items.filter((i) => !i.correct).map((i) => i.q);
      const items = shuffle(wrong).map((q) => ({ q, selected: null, checked: false, correct: null }));
      quiz = {
        mode: "practice", items, idx: 0, streak: 0, bestStreak: 0, xpEarned: 0,
        startedAt: Date.now(), limitSec: 0, remaining: 0, timerId: null, done: false
      };
      render();
    });
  }

  /* ============================================================
     VIEW: LEADERBOARD
     ============================================================ */
  function renderLeaderboard() {
    const players = ["A", "B"].map((k) => {
      const p = state.profiles[k];
      return { key: k, p, st: statsOf(p), lv: levelOf(p.xp) };
    }).sort((a, b) => b.p.xp - a.p.xp || b.st.accuracy - a.st.accuracy);

    const maxXp = Math.max(1, ...players.map((x) => x.p.xp));
    const rows = players.map((pl, i) => {
      const medal = i === 0 ? "🥇" : "🥈";
      return `<div class="lb-row ${pl.key === state.current ? "me" : ""}">
        <div class="lb-rank">${medal}</div>
        <div>
          <div class="lb-name">${esc(pl.p.name)} ${pl.key === state.current && pl.p.name.trim().toLowerCase() !== "you" ? `<span class="chip violet" style="padding:2px 8px;font-size:10.5px">you</span>` : ""}
            <span class="chip" style="padding:2px 8px;font-size:10.5px">Level ${pl.lv.lvl} · ${esc(pl.lv.name)}</span></div>
          <div class="lb-sub">${pl.st.attempted} answers · ${Math.round(pl.st.accuracy * 100)}% accuracy · ${pl.p.sessions.length} session${pl.p.sessions.length === 1 ? "" : "s"} · ${Object.keys(pl.p.answered).length} unique questions</div>
          <div class="bar" style="margin-top:8px"><i style="width:${Math.round((pl.p.xp / maxXp) * 100)}%;background:linear-gradient(90deg,#7c5cff,#22d3ee)"></i></div>
        </div>
        <div class="lb-xp">${pl.p.xp}<small>XP</small></div>
      </div>`;
    }).join("");

    const leader = players[0];
    const gap = players[0].p.xp - players[1].p.xp;
    const gapLine = gap === 0
      ? "Dead even. First one to answer a question takes the lead."
      : `${esc(leader.p.name)} leads by <b>${gap} XP</b> — that's about ${Math.ceil(gap / 10)} more correct answer${Math.ceil(gap / 10) === 1 ? "" : "s"}.`;

    // per-subject comparison
    const subjRows = SUBJECTS.map((s) => {
      const cells = players.map((pl) => {
        const v = pl.st.subj[s];
        return v ? { acc: v.correct / v.attempted, n: v.attempted } : { acc: 0, n: 0 };
      });
      return `<div class="card" style="padding:15px 17px;box-shadow:none">
        <div class="card-title" style="margin-bottom:10px"><span style="color:${SUBJECT_META[s].color}">${SUBJECT_META[s].icon} ${esc(s)}</span></div>
        ${players.map((pl, i) => `<div class="bar-row">
            <span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(pl.key === state.current ? pl.p.name + " (you)" : pl.p.name)}</span>
            <span class="bar"><i style="width:${Math.round(cells[i].acc * 100)}%;background:${SUBJECT_META[s].color}"></i></span>
            <span class="muted small" style="text-align:right">${cells[i].n ? Math.round(cells[i].acc * 100) + "%" : "—"}</span>
          </div>`).join("")}
      </div>`;
    }).join("");

    return `
      <div class="card">
        <div class="card-title">🏆 Head-to-head</div>
        ${rows}
        <p class="small muted" style="margin:14px 0 0">${gapLine}</p>
      </div>

      <div class="card">
        <div class="card-title">📊 Subject-wise accuracy</div>
        <div class="grid-2" style="gap:12px">${subjRows}</div>
      </div>

      <div class="card">
        <div class="card-title">How XP works</div>
        <p class="small muted" style="margin:0">
          Practice: <b>10 XP</b> per correct answer, <b>+5 bonus</b> for every correct answer in a row once you're on a streak of 3+.
          Mock test: <b>15 XP</b> per correct answer (no hints, no explanations until the end).
          Switch players with <b>⇄</b> in the sidebar so both of you are on the same browser — or open this page on two devices and swap the totals manually if you like.
        </p>
      </div>`;
  }

  /* ============================================================
     VIEW: MY PROGRESS
     ============================================================ */
  function renderProgress() {
    const p = me();
    const st = statsOf(p);
    const lv = levelOf(p.xp);

    const chapters = Object.keys(st.chap).map((c) => ({ c, ...st.chap[c], acc: st.chap[c].correct / st.chap[c].attempted, subject: st.chap[c].subject }))
      .sort((a, b) => a.acc - b.acc);

    const weak = chapters.filter((c) => c.acc < 0.7 && c.attempted >= 2).slice(0, 6);
    const strong = chapters.filter((c) => c.acc >= 0.7).slice(-6).reverse();

    const chapRows = (list) => list.length ? list.map((c) => `<div class="bar-row">
        <span class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(c.c)}"><span class="dot ${c.subject}" style="display:inline-block;margin:0 6px 0 0"></span>${esc(c.c)}</span>
        <span class="bar"><i style="width:${Math.round(c.acc * 100)}%;background:${SUBJECT_META[c.subject].color}"></i></span>
        <span class="muted small" style="text-align:right">${Math.round(c.acc * 100)}%</span>
      </div>`).join("") : `<p class="small muted" style="margin:0">Not enough data yet.</p>`;

    const sessions = p.sessions.slice(0, 8).map((s) => `<div class="lb-row" style="grid-template-columns:auto 1fr auto;padding:11px 14px">
        <span class="chip ${s.mode === "test" ? "cyan" : "violet"}" style="padding:3px 9px">${s.mode === "test" ? "Test" : "Practice"}</span>
        <div><div class="small" style="font-weight:600">${s.correct}/${s.total} correct · ${esc(s.subjects.join(", "))}</div>
          <div class="lb-sub">${new Date(s.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${s.seconds ? " · " + fmtTime(s.seconds) : ""}</div></div>
        <div class="lb-xp" style="font-size:15px;color:${s.xp ? "#c4b5fd" : "var(--muted)"}">+${s.xp}<small>XP</small></div>
      </div>`).join("");

    const days = Object.keys(p.days).sort().slice(-14);
    const maxDay = Math.max(1, ...days.map((d) => p.days[d]));

    return `
      <div class="card">
        <div class="card-title">📈 ${esc(p.name)} — overview</div>
        <div class="stat-grid" style="margin-top:0">
          <div class="stat"><b style="color:#c4b5fd">${p.xp}</b><span>Total XP</span></div>
          <div class="stat"><b>${st.attempted}</b><span>Answers given</span></div>
          <div class="stat"><b style="color:${st.accuracy >= 0.7 ? "#6ee7b7" : "#fda4af"}">${st.attempted ? Math.round(st.accuracy * 100) + "%" : "—"}</b><span>Accuracy</span></div>
          <div class="stat"><b>${st.unique}</b><span>Unique questions</span></div>
          <div class="stat"><b>${p.sessions.length}</b><span>Sessions</span></div>
          <div class="stat"><b>${lv.lvl}</b><span>Level · ${esc(lv.name)}</span></div>
        </div>
        <div style="margin-top:18px">
          <div class="small muted" style="display:flex;justify-content:space-between;margin-bottom:6px">
            <span>${esc(lv.name)}</span><span>${lv.next ? (lv.next - p.xp) + " XP to next level" : "Max level reached"}</span>
          </div>
          <div class="bar" style="height:10px"><i style="width:${Math.round(lv.progress * 100)}%;background:linear-gradient(90deg,#7c5cff,#22d3ee)"></i></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-title">⚠️ Weakest chapters <small>below 70%</small></div>
          ${chapRows(weak)}
          ${weak.length ? `<p class="small muted" style="margin:14px 0 0">Turn on <b>Smart mode</b> in Practice and these get served first.</p>`
            : `<p class="small muted" style="margin:0">${chapters.length ? "Nothing under 70% — your accuracy is holding up." : "Not enough data yet — practise a couple of chapters."}</p>`}
        </div>
        <div class="card">
          <div class="card-title">✅ Strongest chapters</div>
          ${strong.length ? chapRows(strong) : `<p class="small muted" style="margin:0">Chapters you score 70%+ on will be listed here.</p>`}
        </div>
      </div>

      <div class="card">
        <div class="card-title">🗓 Activity <small>last 14 active days</small></div>
        ${days.length ? `<div style="display:flex;align-items:flex-end;gap:8px;height:110px">
          ${days.map((d) => `<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px" title="${d}: ${p.days[d]} answers">
            <div style="width:100%;max-width:26px;height:${Math.max(6, Math.round((p.days[d] / maxDay) * 80))}px;border-radius:6px 6px 3px 3px;background:linear-gradient(180deg,#22d3ee,#7c5cff)"></div>
            <span class="small muted" style="font-size:9.5px">${d.slice(8)}/${d.slice(5, 7)}</span>
          </div>`).join("")}
        </div>` : `<p class="small muted" style="margin:0">Answer a few questions and your activity shows up here.</p>`}
      </div>

      <div class="card">
        <div class="card-title">🕘 Recent sessions</div>
        ${sessions || `<p class="small muted" style="margin:0">No sessions yet — go practise something.</p>`}
      </div>`;
  }

  /* ============================================================
     VIEW: QUESTION BANK
     ============================================================ */
  let bankFilter = { subject: "all", search: "", pyq: false };

  function renderBank() {
    const list = QUESTIONS.filter((q) => {
      if (bankFilter.subject !== "all" && q.s !== bankFilter.subject) return false;
      if (bankFilter.pyq && !q.pyq) return false;
      if (bankFilter.search) {
        const t = (q.q + " " + q.c).toLowerCase();
        if (!t.includes(bankFilter.search.toLowerCase())) return false;
      }
      return true;
    });

    const pills = ["all"].concat(SUBJECTS).map((s) => `<button class="pill ${bankFilter.subject === s ? "on" : ""}" data-bsub="${s}">${s === "all" ? "All subjects" : SUBJECT_META[s].icon + " " + s}</button>`).join("")
      + `<button class="pill ${bankFilter.pyq ? "on gold" : ""}" id="bankPyq">PYQ only</button>`;

    const chapters = {};
    list.forEach((q) => { chapters[q.s] = chapters[q.s] || new Set(); chapters[q.s].add(q.c); });
    const summary = Object.keys(chapters).map((s) => `${s}: ${chapters[s].size} chapters`).join(" · ");

    const rows = list.map((q) => `
      <details class="bank-q">
        <summary>
          <span class="dot ${q.s}"></span>
          <span style="flex:1">${esc(q.q)}</span>
          ${q.pyq ? `<span class="chip gold" style="font-size:9.5px;padding:1px 7px">PYQ${q.yr ? " " + esc(q.yr) : ""}</span>` : ""}
          <span class="chip" style="font-size:10.5px;padding:2px 8px">${q.lvl === 1 ? "W" : q.lvl === 2 ? "M" : "A"}</span>
        </summary>
        <div class="body">
          <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:12px">
            ${q.o.map((o, i) => `<div class="small" style="${i === q.a ? "color:#a7f3d0;font-weight:600" : "color:var(--muted)"}">
              ${String.fromCharCode(65 + i)}. ${esc(o)} ${i === q.a ? "✓" : ""}
            </div>`).join("")}
          </div>
          <div class="explain" style="margin:0"><b>Explanation</b>${esc(q.e)}</div>
          <div class="small muted" style="margin-top:10px">${esc(q.s)} · ${esc(q.c)} · ${LEVEL_LABELS[q.lvl]}</div>
        </div>
      </details>`).join("");

    return `
      <div class="card">
        <div class="card-title">📚 Browse all ${QUESTIONS.length} questions <small>tap a question to reveal the answer</small></div>
        <div class="pill-row" id="bankPills" style="margin-bottom:12px">${pills}</div>
        <input id="bankSearch" placeholder="Search questions or chapters…" value="${esc(bankFilter.search)}"
          style="width:100%;background:var(--surface);border:1px solid var(--line);color:var(--text);padding:11px 13px;border-radius:11px;font-size:14px;outline:none" />
        <p class="small muted" style="margin:12px 0 0">${list.length} shown · ${summary} · W = warm-up, M = main level, A = advanced</p>
        <p class="small muted" style="margin:6px 0 0">Answers and explanations are revealed when you tap a question.</p>
      </div>
      <div class="bank-list">${rows || `<div class="empty"><div class="big">🔍</div>No questions match that search.</div>`}</div>`;
  }

  function wireBank(view) {
    const bp = $("#bankPyq", view);
    if (bp) bp.addEventListener("click", () => { bankFilter.pyq = !bankFilter.pyq; render(); });
    const pills = $("#bankPills", view);
    if (pills) pills.addEventListener("click", (e) => {
      const b = e.target.closest("[data-bsub]"); if (!b) return;
      bankFilter.subject = b.dataset.bsub;
      render();
    });
    const search = $("#bankSearch", view);
    if (search) {
      search.addEventListener("input", () => {
        bankFilter.search = search.value;
        const pos = search.selectionStart;
        render();
        const s2 = $("#bankSearch");
        if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (e) {} }
      });
    }
  }

  /* ============================================================
     BATTLE MODE — online, two phones, invite by link
     Uses /api/* on the same origin (server.js). Falls back with a
     clear message if the page is opened as a plain file.
     ============================================================ */
  let battle = null;        // { code, playerId, token, st, es, skew, chosen, busy, error }
  let battleTicker = null;
  let battleName = "";
  try { battleName = localStorage.getItem("jee_arena_name") || ""; } catch (e) {}

  const battleSupported = () => location.protocol === "http:" || location.protocol === "https:";

  async function api(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(data.error || "Something went wrong (" + res.status + ")");
    return data;
  }

  function inviteLink() {
    const params = new URLSearchParams(location.search);
    params.delete("battle");
    params.set("battle", battle.code);
    return location.origin + location.pathname + "?" + params.toString();
  }

  function rememberBattle(code) {
    try { localStorage.setItem("jee_arena_battle", JSON.stringify({ code, playerId: battle.playerId, token: battle.token })); } catch (e) {}
  }
  function forgetBattle() {
    try { localStorage.removeItem("jee_arena_battle"); } catch (e) {}
  }

  /* ---------- create / join ---------- */
  async function createBattle(name, settings) {
    battle = { busy: true, error: null };
    render();
    try {
      const d = await api("/api/create", { name, settings });
      battle = { code: d.code, playerId: d.playerId, token: d.token, st: d.state, skew: 0, chosen: null };
      rememberBattle(d.code);
      connectBattleStream();
      render();
    } catch (e) {
      battle = { error: e.message };
      render();
    }
  }

  async function joinBattle(code, name) {
    const existing = (() => {
      try { return JSON.parse(localStorage.getItem("jee_arena_battle") || "null"); } catch (e) { return null; }
    })();
    const payload = { code, name };
    if (existing && existing.code === code.toUpperCase()) {
      payload.playerId = existing.playerId;
      payload.token = existing.token;
    }
    battle = { busy: true, error: null };
    render();
    try {
      const d = await api("/api/join", payload);
      battle = { code: d.code, playerId: d.playerId, token: d.token, st: d.state, skew: 0, chosen: null };
      rememberBattle(d.code);
      try {
        const keep = new URLSearchParams(location.search);
        keep.delete("battle");
        const qs = keep.toString();
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
      } catch (e) {}
      connectBattleStream();
      render();
    } catch (e) {
      battle = { error: e.message, joinCode: code, needsJoin: true, peek: battle && battle.peek };
      render();
    }
  }

  function connectBattleStream() {
    if (battle.es) { try { battle.es.close(); } catch (e) {} }
    const url = "/api/events?code=" + encodeURIComponent(battle.code) +
      "&pid=" + encodeURIComponent(battle.playerId) + "&token=" + encodeURIComponent(battle.token);
    const es = new EventSource(url);
    es.onmessage = (ev) => {
      if (!battle) return;
      try {
        const st = JSON.parse(ev.data);
        battle.st = st;
        battle.skew = st.serverNow - Date.now();
        if (st.state !== "question") battle.chosen = null;
        render();
      } catch (e) {}
    };
    es.onerror = () => {
      if (battle && battle.st && battle.st.state !== "finished") {
        const chip = $("#connChip");
        if (chip) chip.textContent = "reconnecting…";
      }
    };
    battle.es = es;
  }

  function leaveBattle() {
    if (battle && battle.code && battle.playerId) {
      api("/api/leave", { code: battle.code, playerId: battle.playerId, token: battle.token }).catch(() => {});
    }
    if (battle && battle.es) { try { battle.es.close(); } catch (e) {} }
    clearInterval(battleTicker); battleTicker = null;
    battle = null;
    forgetBattle();
    render();
  }

  /* ---------- helpers ---------- */
  function serverRemaining() {
    if (!battle || !battle.st || !battle.st.endsAt) return 0;
    return Math.max(0, battle.st.endsAt - (Date.now() + (battle.skew || 0)));
  }
  const otherPlayer = (st) => st.players.find((p) => p.id !== st.you.id) || null;
  const playerById = (st, id) => st.players.find((p) => p.id === id) || null;

  /* ---------- views ---------- */
  function renderBattleHome() {
    const pre = esc(battleName || state.profiles[state.current].name || "Player");
    const err = battle && battle.error ? `<div class="banner bad">⚠ ${esc(battle.error)}</div>` : "";
    const busy = battle && battle.busy;

    if (!battleSupported()) {
      return `<div class="card">
        <div class="card-title">Battle needs the server</div>
        <p class="small muted" style="margin:0 0 12px">This page is open as a local file, so it can't reach the battle server.
        Start the server on one computer (or deploy it), then open the link it prints on both phones.</p>
        <pre class="codeblock">cd jee-arena
node server.js
# then open  http://&lt;your-computer-ip&gt;:3000  on both phones</pre>
      </div>`;
    }

    return `${err}
      <div class="card">
        <div class="card-title">Play a live battle <small>two phones · same questions · first to answer scores more</small></div>

        <div class="field">
          <div class="field-label">Your name</div>
          <input id="bName" class="text-input" placeholder="e.g. Aarav" value="${pre}" maxlength="20" />
        </div>

        <div class="field">
          <div class="field-label">Battle settings <small style="font-weight:500;letter-spacing:0;text-transform:none">— you can change these in the lobby</small></div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
            <label class="mini-field">Questions
              <select id="bCount">
                <option value="5">5</option><option value="10" selected>10</option>
                <option value="15">15</option><option value="20">20</option>
              </select>
            </label>
            <label class="mini-field">Seconds / question
              <select id="bTimer">
                <option value="15">15 s</option><option value="25" selected>25 s</option>
                <option value="45">45 s</option><option value="60">60 s</option>
              </select>
            </label>
            <label class="mini-field">Difficulty
              <select id="bLevels">
                <option value="all" selected>All levels</option>
                <option value="2,3">Main + Advanced</option>
                <option value="3">Advanced only</option>
                <option value="1">Warm-up only</option>
              </select>
            </label>
          </div>
          <div class="pill-row" style="margin-top:10px">
            <button class="pill on" id="bAllSubj">All three subjects</button>
            <button class="pill" id="bPyq">PYQ only</button>
          </div>
        </div>

        <div class="btn-row" style="margin-top:20px">
          <button class="btn primary" id="bCreate" ${busy ? "disabled" : ""}>${busy ? "Creating…" : "Create battle & get invite link"}</button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Or join a friend's battle</div>
        <div class="btn-row" style="align-items:flex-end">
          <div style="flex:1;min-width:150px">
            <div class="field-label">Battle code</div>
            <input id="bCode" class="text-input code-input" placeholder="ABC12" maxlength="5"
              value="${esc((battle && battle.joinCode) || new URLSearchParams(location.search).get("battle") || "")}" />
          </div>
          <button class="btn" id="bJoin">Join battle</button>
        </div>
        <p class="small muted" style="margin:12px 0 0">Or just open the invite link your friend sent you — it fills this in automatically.</p>
      </div>

      <div class="card">
        <div class="card-title">How a battle works</div>
        <ol class="small muted" style="margin:0;padding-left:18px;line-height:1.9">
          <li>One of you hits <b>Create battle</b> and sends the invite link (WhatsApp, anywhere).</li>
          <li>Your friend opens the link on their phone, types their name, and both hit <b>Ready</b>.</li>
          <li>Same question appears on both phones at once, with a countdown. Fastest correct answer scores most.</li>
          <li><b>100 points</b> for a correct answer plus up to <b>50 speed bonus</b> — then the answer is revealed and the next question loads.</li>
          <li>After the last question, the winner is announced. Then you can rematch instantly.</li>
        </ol>
      </div>`;
  }

  function wireBattleHome(view) {
    const nameInput = $("#bName", view);
    if (nameInput) nameInput.addEventListener("input", () => {
      battleName = nameInput.value;
      try { localStorage.setItem("jee_arena_name", battleName); } catch (e) {}
    });

    const pyqBtn = $("#bPyq", view);
    let pyqOnly = false;
    if (pyqBtn) pyqBtn.addEventListener("click", () => {
      pyqOnly = !pyqOnly;
      pyqBtn.classList.toggle("on", pyqOnly);
      $("#bAllSubj", view).classList.toggle("on", !pyqOnly);
    });

    const createBtn = $("#bCreate", view);
    if (createBtn) createBtn.addEventListener("click", () => {
      const name = (nameInput.value || "").trim() || "Player";
      const levelsRaw = $("#bLevels", view).value;
      createBattle(name, {
        subjects: ["Physics", "Chemistry", "Maths"],
        levels: levelsRaw === "all" ? [1, 2, 3] : levelsRaw.split(",").map(Number),
        count: Number($("#bCount", view).value),
        timer: Number($("#bTimer", view).value),
        pyqOnly
      });
    });

    const joinBtn = $("#bJoin", view);
    if (joinBtn) joinBtn.addEventListener("click", () => {
      const code = ($("#bCode", view).value || "").trim().toUpperCase();
      if (code.length < 4) { toast("Enter the 5-character battle code", "bad"); return; }
      const name = (nameInput.value || "").trim() || "Player";
      joinBattle(code, name);
    });
    const codeInput = $("#bCode", view);
    if (codeInput) codeInput.addEventListener("keydown", (e) => { if (e.key === "Enter") joinBtn.click(); });
  }

  /* ---------- lobby ---------- */
  function renderLobby() {
    const st = battle.st;
    const isHost = st.you.id === st.hostId;
    const other = otherPlayer(st);
    const link = inviteLink();
    const bothIn = st.players.length === 2;
    const s = st.settings;

    return `
      <div class="card">
        <div class="card-title" style="justify-content:space-between">
          <span>Lobby — battle code <span class="chip violet" style="font-family:ui-monospace,monospace;letter-spacing:2px">${esc(st.code)}</span></span>
          <button class="btn ghost sm" id="bLeave">✕ Leave</button>
        </div>

        <div class="field">
          <div class="field-label">Invite link — send this to your friend</div>
          <div class="invite-row">
            <input class="text-input" id="inviteLink" readonly value="${esc(link)}" onclick="this.select()" />
            <button class="btn primary sm" id="copyLink">Copy link</button>
          </div>
          <div class="btn-row" style="margin-top:8px">
            <button class="btn sm ghost" id="shareBtn">Share…</button>
            <span class="small muted" style="align-self:center">or tell them the code <b style="font-family:ui-monospace,monospace;letter-spacing:2px">${esc(st.code)}</b></span>
          </div>
        </div>

        <div class="field" style="margin-bottom:0">
          <div class="field-label">Players</div>
          ${st.players.map((p) => `<div class="lobby-player ${p.id === st.you.id ? "me" : ""}">
            <div class="avatar">${esc((p.name || "?").slice(0, 1).toUpperCase())}</div>
            <div style="flex:1;min-width:0">
              <div style="font-weight:650">${esc(p.name)} ${p.id === st.you.id ? `<span class="chip violet" style="padding:1px 7px;font-size:10px">you</span>` : ""} ${p.isHost ? `<span class="chip" style="padding:1px 7px;font-size:10px">host</span>` : ""}</div>
              <div class="small muted">${p.connected ? (p.ready ? "✅ Ready" : "waiting…") : "offline"}</div>
            </div>
            <span class="chip ${p.connected ? "good" : "bad"}">${p.connected ? "online" : "offline"}</span>
          </div>`).join("")}
          ${!bothIn ? `<div class="lobby-player waiting">
            <div class="avatar" style="background:rgba(255,255,255,.08)">?</div>
            <div style="flex:1"><div style="font-weight:650;color:var(--muted)">Waiting for your friend…</div>
            <div class="small muted">They join automatically when they open the invite link.</div></div>
          </div>` : ""}
        </div>
      </div>

      <div class="card">
        <div class="card-title">Battle rules ${isHost ? "" : `<small>only the host can change these</small>`}</div>
        <div class="pill-row">
          <span class="chip">${s.count} questions</span>
          <span class="chip">${s.timer} s per question</span>
          <span class="chip">${s.levels.map((l) => LEVEL_LABELS[l]).join(" · ")}</span>
          <span class="chip">${s.subjects.join(" · ")}</span>
          ${s.pyqOnly ? `<span class="chip gold">PYQ only</span>` : ""}
        </div>
        ${isHost ? `
        <hr class="sep" />
        <div class="field">
          <div class="field-label">Questions</div>
          <div class="pill-row" id="lobbyCount">
            ${[5, 10, 15, 20].map((c) => `<button class="pill ${s.count === c ? "on" : ""}" data-lcount="${c}">${c}</button>`).join("")}
          </div>
        </div>
        <div class="field">
          <div class="field-label">Seconds per question</div>
          <div class="pill-row" id="lobbyTimer">
            ${[15, 25, 45, 60].map((t) => `<button class="pill ${s.timer === t ? "on" : ""}" data-ltimer="${t}">${t} s</button>`).join("")}
          </div>
        </div>
        <div class="field" style="margin-bottom:0">
          <div class="field-label">Question set</div>
          <div class="pill-row">
            <button class="pill ${!s.pyqOnly ? "on" : ""}" id="lobbyAll">Everything</button>
            <button class="pill ${s.pyqOnly ? "on" : ""}" id="lobbyPyq">PYQ only</button>
          </div>
        </div>` : ""}
      </div>

      <div class="card" style="text-align:center">
        ${bothIn
          ? `<button class="btn primary big" id="readyBtn">${st.players.find((p) => p.id === st.you.id).ready ? "✅ Ready — waiting for your friend" : "I'm ready"}</button>
             <p class="small muted" style="margin:12px 0 0">${st.players.filter((p) => p.ready).length} of 2 ready. The battle starts the moment both of you are ready.</p>`
          : `<button class="btn primary big" disabled>Waiting for your friend to join…</button>
             <p class="small muted" style="margin:12px 0 0">Send them the link above. The page updates the second they join.</p>`}
      </div>`;
  }

  function wireLobby(view) {
    const copyBtn = $("#copyLink", view);
    if (copyBtn) copyBtn.addEventListener("click", async () => {
      const link = inviteLink();
      try {
        await navigator.clipboard.writeText(link);
        toast("Invite link copied", "good");
      } catch (e) {
        const inp = $("#inviteLink", view);
        inp.select();
        document.execCommand && document.execCommand("copy");
        toast("Invite link selected — copy it", "good");
      }
    });

    const shareBtn = $("#shareBtn", view);
    if (shareBtn) shareBtn.addEventListener("click", async () => {
      const data = { title: "JEE Arena battle", text: "Join my JEE battle on JEE Arena — code " + battle.code, url: inviteLink() };
      if (navigator.share) { try { await navigator.share(data); } catch (e) {} }
      else { copyBtn.click(); }
    });

    const leave = $("#bLeave", view);
    if (leave) leave.addEventListener("click", leaveBattle);

    const ready = $("#readyBtn", view);
    if (ready) ready.addEventListener("click", async () => {
      const meP = battle.st.players.find((p) => p.id === battle.st.you.id);
      try {
        await api("/api/ready", { code: battle.code, playerId: battle.playerId, token: battle.token, ready: !meP.ready });
      } catch (e) { toast(e.message, "bad"); }
    });

    // host settings
    const patch = async (settings) => {
      try {
        await api("/api/settings", { code: battle.code, playerId: battle.playerId, token: battle.token, settings: Object.assign({}, battle.st.settings, settings) });
      } catch (e) { toast(e.message, "bad"); }
    };
    const lc = $("#lobbyCount", view);
    if (lc) lc.addEventListener("click", (e) => { const b = e.target.closest("[data-lcount]"); if (b) patch({ count: +b.dataset.lcount }); });
    const lt = $("#lobbyTimer", view);
    if (lt) lt.addEventListener("click", (e) => { const b = e.target.closest("[data-ltimer]"); if (b) patch({ timer: +b.dataset.ltimer }); });
    const la = $("#lobbyAll", view);
    if (la) la.addEventListener("click", () => patch({ pyqOnly: false }));
    const lp = $("#lobbyPyq", view);
    if (lp) lp.addEventListener("click", () => patch({ pyqOnly: true }));
  }

  /* ---------- countdown ---------- */
  function renderCountdown() {
    const ms = serverRemaining();
    const n = Math.max(1, Math.ceil(ms / 1000));
    const st = battle.st;
    return `<div class="card" style="text-align:center;padding:38px 20px">
      <div class="countdown-num">${n}</div>
      <h2 style="margin:6px 0 4px">Get ready!</h2>
      <p class="small muted" style="margin:0">${st.total} questions · ${st.settings.timer} s each · both phones in sync</p>
      <div class="lobby-players-mini">
        ${st.players.map((p) => `<span class="chip ${p.id === st.you.id ? "violet" : ""}">${esc(p.name)}${p.id === st.you.id ? " (you)" : ""}</span>`).join("")}
      </div>
    </div>`;
  }

  /* ---------- live question ---------- */
  function renderBattleQuestion() {
    const st = battle.st;
    const q = st.question;
    const meta = SUBJECT_META[q.s];
    const remaining = serverRemaining();
    const pct = Math.max(0, Math.min(100, (remaining / (st.settings.timer * 1000)) * 100));
    const letters = ["A", "B", "C", "D"];
    const mine = st.you;
    const other = otherPlayer(st);
    const revealed = st.state === "reveal";
    const rr = st.roundResult;

    const opts = q.o.map((text, i) => {
      let cls = "opt";
      if (revealed && rr) {
        cls += " locked";
        if (i === rr.correctIndex) cls += " correct";
        else if (mine.choice === i) cls += " wrong";
        else cls += " dim";
      } else if (mine.answered) {
        cls += " locked";
        if (mine.choice === i) cls += " sel";
        else cls += " dim";
      }
      return `<button class="${cls}" data-bopt="${i}" ${mine.answered || revealed ? "disabled" : ""}>
          <span class="letter">${letters[i]}</span><span>${esc(text)}</span>
        </button>`;
    }).join("");

    const myScore = playerById(st, st.you.id);
    const oppScore = other ? other.score : 0;
    const oppAnswered = other && other.answered;

    let status = "";
    if (revealed && rr) {
      const myR = rr.per[st.you.id] || {};
      const opR = other ? (rr.per[other.id] || {}) : {};
      status = `<div class="round-verdict ${myR.correct ? "good" : "bad"}">
        <b>${myR.correct ? "✓ Correct" : (myR.choice === null ? "⏱ You ran out of time" : "✗ Wrong")}
        ${myR.points ? ` · +${myR.points} points` : ""}</b>
        <span>${other ? `${esc(other.name)}: ${opR.correct ? `✓ correct, +${opR.points || 0}` : (opR.choice === null ? "no answer" : "✗ wrong")}` : ""}</span>
      </div>`;
    } else if (mine.answered) {
      status = `<div class="round-verdict wait"><b>Answer locked in ⏳</b><span>${oppAnswered ? "Revealing…" : "Waiting for " + esc(other ? other.name : "opponent") + " to answer…"}</span></div>`;
    }

    const revealBlock = revealed && rr ? `<div class="explain"><b>${esc(q.s)} · ${esc(q.c)}${q.pyq ? " · PYQ " + (q.yr || "") : ""}</b>${esc(rr.explanation)}</div>` : "";

    return `
      <div class="battle-hud">
        <div class="hud-side ${st.you.id === st.players[0].id ? "left" : "right"}">
          <div class="hud-name">${esc(myScore.name)} <span class="chip violet" style="padding:1px 6px;font-size:9.5px">you</span></div>
          <div class="hud-score">${myScore.score}</div>
        </div>
        <div class="hud-mid">
          <div class="chip">Q ${st.round + 1} / ${st.total}</div>
          <div class="hud-timer ${remaining < 6000 ? "low" : ""}">${(remaining / 1000).toFixed(1)}s</div>
        </div>
        <div class="hud-side right">
          <div class="hud-name">${other ? esc(other.name) : "Waiting…"}</div>
          <div class="hud-score">${oppScore}</div>
        </div>
      </div>
      <div class="progress-track battle-track"><div class="progress-fill ${remaining < 6000 ? "low" : ""}" id="timerBar" style="width:${pct}%"></div></div>

      <div class="card">
        <div class="quiz-meta" style="margin-bottom:14px">
          <span class="chip" style="color:${meta.color};border-color:${meta.color}44;background:${meta.color}14">${meta.icon} ${esc(q.s)} · ${esc(q.c)}</span>
          <span class="chip">${LEVEL_LABELS[q.lvl]}</span>
          ${q.pyq ? `<span class="chip gold">PYQ ${q.yr ? "· " + esc(q.yr) : ""}</span>` : ""}
        </div>
        <p class="q-text">${esc(q.q)}</p>
        <div class="opts" id="bopts">${opts}</div>
        ${status}
        ${revealBlock}
      </div>`;
  }

  /* ---------- finished ---------- */
  function renderBattleResult() {
    const st = battle.st;
    const sorted = st.players.slice().sort((a, b) => b.score - a.score);
    const meP = playerById(st, st.you.id);
    const other = otherPlayer(st);
    const iWon = st.winner && st.winner.ids.includes(st.you.id);
    const tie = st.winner && st.winner.tie;
    const headline = tie ? "It's a tie!" : iWon ? "🏆 You win!" : `😤 ${other ? esc(other.name) : "Opponent"} wins`;
    const sub = tie ? "Perfectly matched. Rematch to settle it."
      : iWon ? `You beat ${other ? esc(other.name) : "your friend"} by ${Math.abs(meP.score - (other ? other.score : 0))} points.`
      : `${other ? esc(other.name) : "Opponent"} beat you by ${Math.abs((other ? other.score : 0) - meP.score)} points. Rematch?`;

    const recap = (st.history || []).map((h, i) => {
      const mine = h.per[st.you.id] || {};
      const op = other ? (h.per[other.id] || {}) : {};
      return `<div class="recap-row">
        <div class="recap-no ${mine.correct ? "ok" : "no"}">${mine.correct ? "✓" : "✗"}</div>
        <div style="flex:1;min-width:0">
          <div class="small" style="font-weight:600">${i + 1}. ${esc(h.question.q)}</div>
          <div class="small muted">${esc(h.question.s)} · ${esc(h.question.c)}${h.question.pyq ? " · PYQ" : ""}</div>
        </div>
        <div class="recap-pts">
          <div class="small" style="color:${mine.correct ? "#6ee7b7" : "#fda4af"}">you ${mine.points ? "+" + mine.points : "0"}</div>
          <div class="small muted">${other ? esc(other.name) + " " + (op.points ? "+" + op.points : "0") : ""}</div>
        </div>
      </div>`;
    }).join("");

    return `
      <div class="card" style="text-align:center">
        <div class="result-emoji">${tie ? "🤝" : iWon ? "🏆" : "💪"}</div>
        <h2 style="margin:6px 0 6px;font-size:24px">${tie ? "It's a tie!" : iWon ? "You win!" : (other ? esc(other.name) + " wins" : "Game over")}</h2>
        <p class="muted" style="margin:0 0 20px">${sub}</p>
        <div class="final-scores">
          ${sorted.map((p) => `<div class="final-score ${p.id === st.you.id ? "me" : ""} ${st.winner.ids.includes(p.id) ? "win" : ""}">
            <div class="avatar">${esc((p.name || "?").slice(0, 1).toUpperCase())}</div>
            <div class="fs-name">${esc(p.name)}${p.id === st.you.id ? " (you)" : ""}</div>
            <div class="fs-pts">${p.score}</div>
          </div>`).join("")}
        </div>
        <div class="btn-row" style="justify-content:center;margin-top:22px">
          <button class="btn primary" id="rematchBtn">🔁 Rematch</button>
          <button class="btn" id="bLeave2">Leave battle</button>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Question-by-question recap</div>
        ${recap || `<p class="small muted" style="margin:0">No rounds recorded.</p>`}
      </div>`;
  }

  /* ---------- router for the battle view ---------- */
  function renderBattle() {
    if (!battle) return renderBattleHome();
    if (battle.needsJoin) return renderJoinScreen();
    if (battle.busy) return `<div class="card" style="text-align:center;padding:40px"><div class="countdown-num" style="font-size:34px">⚔</div><p class="muted">Setting up the battle…</p></div>`;
    if (battle.error && !battle.st) return renderBattleHome();
    const st = battle.st;
    const home = `<button class="btn ghost sm" id="bHome">← Back</button>`;
    let inner = "";
    if (st.state === "lobby") inner = renderLobby();
    else if (st.state === "countdown") inner = renderCountdown();
    else if (st.state === "question" || st.state === "reveal") inner = renderBattleQuestion();
    else if (st.state === "finished") inner = renderBattleResult();
    else inner = `<div class="card"><p class="muted">Connecting…</p></div>`;
    const opponentOffline = st.state !== "lobby" && st.state !== "finished" && otherPlayer(st) && !otherPlayer(st).connected
      ? `<div class="banner warn">⚠ ${esc(otherPlayer(st).name)} went offline — the battle will keep moving.</div>` : "";
    return opponentOffline + inner;
  }

  function wireBattle(view) {
    if (battle && battle.needsJoin) return wireJoinScreen(view);
    if (!battle || battle.busy || !battle.st) return wireBattleHome(view);

    const home = $("#bHome", view);
    if (home) home.addEventListener("click", leaveBattle);
    const leave2 = $("#bLeave2", view);
    if (leave2) leave2.addEventListener("click", leaveBattle);

    if (battle.st.state === "lobby") wireLobby(view);

    const opts = $("#bopts", view);
    if (opts) opts.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-bopt]"); if (!b || b.disabled) return;
      const choice = +b.dataset.bopt;
      battle.chosen = choice;
      try {
        await api("/api/answer", { code: battle.code, playerId: battle.playerId, token: battle.token, choice });
      } catch (err) { toast(err.message, "bad"); battle.chosen = null; }
    });

    const rematch = $("#rematchBtn", view);
    if (rematch) rematch.addEventListener("click", async () => {
      try { await api("/api/rematch", { code: battle.code, playerId: battle.playerId, token: battle.token }); }
      catch (e) { toast(e.message, "bad"); }
    });

    // keep the timer + countdown smooth between server messages
    clearInterval(battleTicker);
    if (battle.st.state === "question" || battle.st.state === "countdown" || battle.st.state === "reveal") {
      battleTicker = setInterval(() => {
        if (!battle || !battle.st) return;
        const rem = serverRemaining();
        const bar = $("#timerBar");
        if (bar) {
          const pct = Math.max(0, Math.min(100, (rem / (battle.st.settings.timer * 1000)) * 100));
          bar.style.width = pct + "%";
          bar.classList.toggle("low", rem < 6000);
        }
        const timerEl = document.querySelector(".hud-timer");
        if (timerEl) {
          timerEl.textContent = (rem / 1000).toFixed(1) + "s";
          timerEl.classList.toggle("low", rem < 6000);
        }
        const cd = document.querySelector(".countdown-num");
        if (cd) {
          const n = Math.max(1, Math.ceil(rem / 1000));
          if (cd.textContent !== String(n)) cd.textContent = String(n);
        }
        if (rem <= 0) clearInterval(battleTicker);
      }, 100);
    }
  }

  /* ---------- invite link on load ---------- */
  function maybeJoinFromLink() {
    const params = new URLSearchParams(location.search);
    const code = params.get("battle");
    if (!code) return false;
    state.view = "battle";
    battle = { joinCode: code.toUpperCase(), needsJoin: true, peek: null, error: null };
    if (battleSupported()) {
      fetch("/api/peek?code=" + encodeURIComponent(code))
        .then((r) => r.json())
        .then((d) => {
          if (battle && battle.needsJoin) { battle.peek = d && !d.error ? d : null; if (d && d.error) battle.error = d.error; render(); }
        })
        .catch(() => {});
    }
    return true;
  }

  /* rejoin a battle after a reload / dropped connection */
  function maybeRejoinSaved() {
    if (new URLSearchParams(location.search).get("battle")) return false;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("jee_arena_battle") || "null"); } catch (e) {}
    if (!saved || !saved.code || !saved.playerId || !battleSupported()) return false;
    state.view = "battle";
    battle = { busy: true, code: saved.code };
    render();
    const nm = battleName || state.profiles[state.current].name || "Player";
    api("/api/join", { code: saved.code, playerId: saved.playerId, token: saved.token, name: nm })
      .then((d) => {
        battle = { code: d.code, playerId: d.playerId, token: d.token, st: d.state, skew: 0, chosen: null };
        rememberBattle(d.code);
        connectBattleStream();
        render();
      })
      .catch(() => {
        forgetBattle();
        battle = null;
        state.view = "battle";
        render();
      });
    return true;
  }

  function renderJoinScreen() {
    const pre = esc(battleName || state.profiles[state.current].name || "");
    const pk = battle.peek;
    const info = pk
      ? `<div class="join-info">
           <div class="avatar" style="width:44px;height:44px;font-size:17px;flex:0 0 44px">${esc((pk.host || "?").slice(0, 1).toUpperCase())}</div>
           <div>
             <div style="font-weight:700;font-size:16px">${esc(pk.host)} invited you to a battle</div>
             <div class="small muted">${pk.settings.count} questions · ${pk.settings.timer} s each${pk.settings.pyqOnly ? " · PYQ only" : ""} · code <b style="font-family:ui-monospace,monospace;letter-spacing:2px">${esc(pk.code)}</b></div>
           </div>
         </div>`
      : `<p class="small muted" style="margin:0 0 14px">Battle code <b style="font-family:ui-monospace,monospace;letter-spacing:2px">${esc(battle.joinCode || "")}</b></p>`;

    const err = battle.error ? `<div class="banner bad">⚠ ${esc(battle.error)}</div>` : "";
    const full = pk && pk.full;

    return `<div class="card">
        <div class="card-title">You're invited to a JEE battle</div>
        ${info}
        ${err}
        ${full
          ? `<p class="small muted" style="margin:12px 0 0">This battle is already full or in progress. Ask your friend to create a new one.</p>
             <div class="btn-row" style="margin-top:16px"><button class="btn" onclick="location.href=location.pathname">Go to the app</button></div>`
          : `<div class="field" style="margin-top:18px">
               <div class="field-label">Your name</div>
               <input id="jName" class="text-input" placeholder="e.g. Meera" maxlength="20" value="${pre}" />
             </div>
             <button class="btn primary big" id="jJoin" style="width:100%">Join the battle</button>
             <p class="small muted" style="margin:12px 0 0;text-align:center">You'll both see the same questions at the same time. Fastest correct answer wins more points.</p>`}
      </div>`;
  }

  function wireJoinScreen(view) {
    const nameEl = $("#jName", view);
    if (nameEl) nameEl.addEventListener("input", () => {
      battleName = nameEl.value;
      try { localStorage.setItem("jee_arena_name", battleName); } catch (e) {}
    });
    const btn = $("#jJoin", view);
    if (btn) btn.addEventListener("click", () => {
      const nm = ((nameEl && nameEl.value) || "").trim() || "Player";
      battleName = nm;
      try { localStorage.setItem("jee_arena_name", nm); } catch (e) {}
      joinBattle(battle.joinCode, nm);
    });
    if (nameEl) nameEl.addEventListener("keydown", (e) => { if (e.key === "Enter") btn.click(); });
  }

  /* ============================================================
     ROUTER / RENDER
     ============================================================ */
  function render() {
    const view = $("#view");
    $$("#nav .nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === state.view);
    });

    if (state.view === "practice" || state.view === "test") {
      if (quiz && quiz.results) { view.innerHTML = renderResults(); wireResults(view); }
      else if (quiz) { view.innerHTML = renderQuiz(); wireQuiz(view); }
      else { view.innerHTML = renderSetup(state.view); wireSetup(view, state.view); }
    } else if (state.view === "leaderboard") {
      view.innerHTML = renderLeaderboard();
    } else if (state.view === "progress") {
      view.innerHTML = renderProgress();
    } else if (state.view === "bank") {
      view.innerHTML = renderBank(); wireBank(view);
    } else if (state.view === "battle") {
      view.innerHTML = renderBattle(); wireBattle(view);
    }
    renderChrome();
  }

  $$("#nav .nav-btn").forEach((b) => b.addEventListener("click", () => {
    if (quiz && !quiz.done && state.view !== b.dataset.view) {
      if (!confirm("You have a session in progress. Leave it?")) return;
      clearInterval(quiz.timerId);
      quiz = null;
    }
    state.view = b.dataset.view;
    if (state.view === "test" && quiz && quiz.mode === "practice") quiz = null;
    if (state.view === "practice" && quiz && quiz.mode === "test") quiz = null;
    render();
  }));

  document.addEventListener("keydown", (e) => {
    if (!quiz || quiz.results || quiz.done) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (["1", "2", "3", "4"].includes(e.key)) {
      const i = +e.key - 1;
      pickOption(i);
    } else if (e.key === "Enter") {
      if (quiz.mode === "test") {
        if (quiz.idx < quiz.items.length - 1) nextQuestion();
      } else nextQuestion();
    } else if (e.key === "ArrowLeft" && quiz.mode === "test") prevQuestion();
    else if (e.key === "ArrowRight" && quiz.mode === "test") nextQuestion();
  });

  /* ---------- boot ---------- */
  load();
  if (!maybeJoinFromLink()) {
    if (!maybeRejoinSaved()) render();
  } else render();
})();
