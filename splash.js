/* ============================================================
   JEE Arena — 18-second 3D motivational short film
   A tiny software-3D engine (perspective projection, painter's
   algorithm, point clouds, boxes, quads) rendered on a 2D canvas.
   Cinematic cut: letterbox bars, film grain, crossfades, push-in
   camera, title card, flash-frame beats. Six scenes, 18.0 seconds,
   then the CTA hands over to the app.
   No libraries, no network, no assets — works offline.
   ============================================================ */
(function () {
  "use strict";

  // Global replay hook (Settings → Replay intro). Defined first so it
  // exists even when the splash auto-skips as already-seen.
  window.JEESplashReplay = function () {
    try { sessionStorage.removeItem("jee_arena_splash_seen"); } catch (e) {}
    location.reload();
  };

  const splash = document.getElementById("splash");
  if (!splash) return;
  const canvas = document.getElementById("splashCanvas");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);

  const elBadge = $("splashBadge");
  const elAct = $("storyAct");
  const elTitle = $("storyTitle");
  const elSub = $("storySub");
  const elBar = $("storyBar");
  const elDots = $("storyDots");
  const elCta = $("storyCta");
  const elEnter = $("storyEnter");
  const elSkip = $("splashSkip");

  const params = new URLSearchParams(location.search);
  const invited = !!params.get("battle");           // friend opening an invite link → keep it short
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Skip automatically if already seen in this browser session
  try {
    if (sessionStorage.getItem("jee_arena_splash_seen") === "1") {
      splash.classList.add("gone");
      return;
    }
    sessionStorage.setItem("jee_arena_splash_seen", "1");
  } catch (e) {}

  /* ---------------- screen + camera ---------------- */
  let W = 0, H = 0, DPR = 1, CX = 0, CY = 0, FOCAL = 700, baseFOCAL = 700, camY = 0, roll = 0;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    CX = W / 2; CY = H / 2; FOCAL = Math.max(460, Math.min(W, H) * (W > 900 ? 0.95 : 0.98)); baseFOCAL = FOCAL;
  }
  resize();
  window.addEventListener("resize", resize);

  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // world: x right, y up, z into the screen (camera at origin). screen y is down.
  function proj(x, y, z) {
    if (z < 0.6) return null;
    const s = FOCAL / z;
    return { x: CX + x * s, y: CY - (y - camY) * s, s, z };
  }

  /* ---------------- palette ---------------- */
  const P = {
    violet: [124, 92, 255], cyan: [34, 211, 238], gold: [251, 191, 36],
    green: [52, 211, 153], rose: [251, 113, 133], white: [255, 255, 255], blue: [96, 165, 250]
  };
  const rgba = (c, a) => "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";

  /* ---------------- 3D starfield (space dust + warp streaks) ---------------- */
  const STAR_N = 260;
  let stars = [];
  function spawnStar(initial) {
    const ang = Math.random() * TAU;
    const rad = Math.sqrt(Math.random()) * 1700;
    return {
      x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * 0.72,
      z: initial ? rnd(40, 2600) : rnd(2400, 2800),
      t: Math.random(), big: Math.random() < 0.14
    };
  }
  function initStars() { stars = []; for (let i = 0; i < STAR_N; i++) stars.push(spawnStar(true)); }
  initStars();

  function drawStars(dt, speed, alphaMul) {
    const streak = 2.5 + speed * 0.05;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < STAR_N; i++) {
      const st = stars[i];
      const prevZ = st.z;
      st.z -= speed * dt;
      if (st.z < 6) { Object.assign(st, spawnStar(false)); continue; }
      const a = proj(st.x, st.y, st.z);
      if (!a) continue;
      const b = proj(st.x, st.y, prevZ + streak);
      const fade = clamp(1 - st.z / 2600, 0.05, 1) * alphaMul;
      const col = st.t < 0.5 ? P.violet : st.t < 0.82 ? P.cyan : P.gold;
      if (!b || Math.abs(a.x - b.x) < 0.6 && Math.abs(a.y - b.y) < 0.6) {
        ctx.fillStyle = rgba(col, 0.55 * fade);
        const r = Math.max(0.7, (st.big ? 3.2 : 1.9) * a.s * 1.5);
        ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, TAU); ctx.fill();
      } else {
        ctx.strokeStyle = rgba(col, 0.5 * fade);
        ctx.lineWidth = Math.max(0.8, (st.big ? 2.6 : 1.5) * a.s * 1.4);
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(a.x, a.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ---------------- primitives ---------------- */
  function glow(x, y, r, col, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.4, rgba(col, a * 0.45));
    g.addColorStop(1, rgba(col, 0));
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function pathPoly(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
  }

  // 3D box: centre (cx,cy,cz), size (w,h,d), rotation ry (about Y) + rx (about X)
  const BOX_FACES = [
    [0, 1, 2, 3, 0.55], [7, 6, 5, 4, 1.0], [0, 3, 7, 4, 0.72],
    [1, 5, 6, 2, 0.8], [3, 2, 6, 7, 1.18], [0, 4, 5, 1, 0.42]
  ];
  function drawBox(cx0, cy0, cz0, w, h, d, ry, rx, col, alpha, edgeCol, glowEdge) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const corners = [
      [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],
      [-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]
    ].map(function (p) {
      let x = p[0], y = p[1], z = p[2];
      if (ry) { const c = Math.cos(ry), s = Math.sin(ry); const nx = x * c + z * s; z = -x * s + z * c; x = nx; }
      if (rx) { const c = Math.cos(rx), s = Math.sin(rx); const ny = y * c - z * s; z = y * s + z * c; y = ny; }
      return proj(cx0 + x, cy0 + y, cz0 + z);
    });
    if (corners.some((c) => !c)) return;
    const faces = BOX_FACES.map(function (f) {
      const pts = [corners[f[0]], corners[f[1]], corners[f[2]], corners[f[3]]];
      return { pts: pts, z: (pts[0].z + pts[1].z + pts[2].z + pts[3].z) / 4, shade: f[4] };
    }).sort((a, b) => b.z - a.z);

    ctx.save();
    for (const f of faces) {
      const sh = f.shade;
      ctx.fillStyle = rgba(col.map((v) => Math.round(v * sh)), alpha);
      pathPoly(f.pts); ctx.fill();
      if (edgeCol) {
        ctx.strokeStyle = rgba(edgeCol, alpha * (glowEdge ? 0.95 : 0.5));
        ctx.lineWidth = glowEdge ? 1.6 : 1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // billboard quad facing the camera at world (cx,cy,cz) with half-sizes (hw,hh), rotated by rot (radians)
  function drawCard(cx0, cy0, cz0, hw, hh, rot, col, alpha, label, labelCol) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const off = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(function (p) {
      const x = p[0] * c - p[1] * s, y = p[0] * s + p[1] * c;
      return proj(cx0 + x, cy0 + y, cz0);
    });
    if (off.some((p) => !p)) return;
    const g = ctx.createLinearGradient(off[0].x, off[0].y, off[2].x, off[2].y);
    g.addColorStop(0, rgba(col, alpha * 0.9));
    g.addColorStop(1, rgba(P.violet, alpha * 0.55));
    ctx.save();
    pathPoly(off); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = rgba(P.white, alpha * 0.55); ctx.lineWidth = 1.2; ctx.stroke();
    if (label) {
      const mid = proj(cx0, cy0, cz0);
      if (mid) {
        const size = Math.max(10, 96 * mid.s * Math.min(hw, hh) / 120);
        ctx.font = "800 " + size + "px ui-sans-serif,system-ui,sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = rgba(labelCol || P.white, alpha * 0.95);
        ctx.fillText(label, mid.x, mid.y);
      }
    }
    ctx.restore();
  }

  /* ============================================================
     SCENES
     ============================================================ */
  let scene = {};

  /* ---------- 01 · THE DREAM — a glowing sphere of light (the seat) ---------- */
  function buildDream() {
    const pts = [];
    for (let i = 0; i < 240; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * TAU, r = Math.sqrt(1 - u * u);
      pts.push([r * Math.cos(th), u, r * Math.sin(th)]);
    }
    const ring = [];
    for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; ring.push([Math.cos(a), 0, Math.sin(a)]); }
    scene = { pts: pts, ring: ring, z: 1750, a: 0, speed: 70 };
  }
  function drawDream(dt, t) {
    let sp = scene.speed + t * 26;
    drawStars(dt, sp, 0.5);
    scene.z -= (40 + t * 42) * dt;
    scene.a += dt * 0.55;
    const R = 330 + t * 26, z = scene.z;
    const core = proj(0, 0, z);
    if (!core) return;
    glow(core.x, core.y, Math.max(60, R * core.s * 1.9), P.violet, 0.5);
    glow(core.x, core.y, Math.max(30, R * core.s * 0.9), P.cyan, 0.45);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const p of scene.pts) {
      // rotate about Y by a, then tilt about X slightly
      const c = Math.cos(scene.a), s = Math.sin(scene.a);
      let x = p[0] * c + p[2] * s, zz = -p[0] * s + p[2] * c, y = p[1];
      const tx = 0.28, tc = Math.cos(tx), ts = Math.sin(tx);
      const y2 = y * tc - zz * ts, z3 = y * ts + zz * tc;
      const q = proj(x * R, y2 * R, z + z3 * R);
      if (!q) continue;
      const depth = (z3 + 1) / 2;                       // 0 back .. 1 front
      const col = depth > 0.62 ? P.cyan : depth > 0.3 ? P.violet : P.blue;
      ctx.fillStyle = rgba(col, 0.22 + depth * 0.72);
      const r = Math.max(0.7, 6.4 * q.s * (0.7 + depth * 0.6));
      ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill();
    }
    // orbiting ring
    for (const p of scene.ring) {
      const a = scene.a * 1.6, c = Math.cos(a), s = Math.sin(a);
      let x = p[0] * c + p[2] * s, zz = -p[0] * s + p[2] * c;
      const tilt = 0.85 + Math.sin(t * 0.8) * 0.12;
      const y = zz * Math.sin(tilt) * 1.25, z2 = zz * Math.cos(tilt);
      const q = proj(x * R * 1.7, y * R * 1.7, z + z2 * R * 1.7);
      if (!q) continue;
      ctx.fillStyle = rgba(P.gold, 0.75);
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.9, 7 * q.s), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 02 · THE TRAP — the phone ---------- */
  function buildDistract() {
    const cards = [];
    const cols = [P.rose, P.gold, P.cyan, P.green, P.violet];
    for (let i = 0; i < 9; i++) {
      cards.push({ a: (i / 9) * TAU, r: rnd(360, 620), z: rnd(0, 360), s: rnd(0.5, 1.1), ph: rnd(0, TAU), col: cols[i % cols.length] });
    }
    scene = { z: 980, cards: cards, kick: 0 };
  }
  function drawDistract(dt, t) {
    drawStars(dt, 26, 0.42);
    const rejected = t > 2.45;
    if (rejected) scene.kick += dt;
    let z = scene.z - 150 * Math.min(t, 2.45) + (rejected ? scene.kick * scene.kick * 1650 : 0);
    const alpha = rejected ? clamp(1 - scene.kick * 2.6, 0, 1) : 1;
    const ry = Math.sin(t * 1.25) * 0.42 + 0.16;
    const rx = 0.1 + Math.sin(t * 0.9) * 0.08;

    // orbiting "reels" thumbnails
    scene.cards.forEach(function (cd) {
      const ang = cd.a + t * 0.55 * cd.s;
      const x = Math.cos(ang) * cd.r, y = Math.sin(ang) * cd.r * 0.62;
      const q = proj(x, y, z + cd.z);
      if (!q) return;
      drawCard(x, y, z + cd.z, 118, 168, Math.sin(cd.ph + t * 1.4) * 0.35, cd.col, (0.32 + 0.3 * Math.sin(cd.ph + t * 2) ** 2) * alpha, "");
    });

    // phone body
    const w = 210, h = 400, d = 26;
    drawBox(0, 0, z, w, h, d, ry, rx, [34, 42, 68], alpha, P.rose, true);
    // glowing screen (a card just in front of the body's front face)
    const c = Math.cos(ry), s = Math.sin(ry);
    const front = z + d / 2 * Math.abs(c) + 4;
    const scr = proj(0, 0, front);
    if (scr) {
      const sw = 88 * scr.s, sh = 176 * scr.s;
      ctx.save();
      ctx.translate(scr.x, scr.y); ctx.rotate(ry * 0.35);
      const g = ctx.createLinearGradient(0, -sh, 0, sh);
      g.addColorStop(0, rgba(P.cyan, 0.62 * alpha));
      g.addColorStop(0.55, rgba(P.violet, 0.5 * alpha));
      g.addColorStop(1, rgba(P.rose, 0.62 * alpha));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(-sw, -sh, sw * 2, sh * 2, 14 * scr.s / 0.9); ctx.fill();
      // play triangle (reels)
      ctx.fillStyle = rgba(P.white, (0.72 + Math.sin(t * 7) * 0.2) * alpha);
      const tri = sw * 0.42;
      ctx.beginPath(); ctx.moveTo(-tri * 0.55, -tri); ctx.lineTo(tri * 0.8, 0); ctx.lineTo(-tri * 0.55, tri); ctx.closePath(); ctx.fill();
      ctx.restore();
      glow(scr.x, scr.y, sw * 1.9, P.rose, 0.28 * alpha);
    }
    // "5 min bas…" tiny floating dots = time wasted, flying away
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const ph = i * 0.7;
      const x = Math.sin(ph * 1.3 + t * 1.1) * 520, y = 250 + ((t * 90 + i * 34) % 520);
      const q = proj(x, -y + 250, z + 200 + (i % 5) * 60);
      if (!q) continue;
      ctx.fillStyle = rgba(P.rose, 0.35 * alpha);
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.8, 5 * q.s), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- 03 · THE CHOICE — warp tunnel of subjects ---------- */
  function buildChoice() {
    const rings = [], cards = [], letters = ["P", "C", "M", "∫", "⚛", "∑", "π", "λ"];
    for (let i = 0; i < 16; i++) rings.push({ z: 240 + i * 190, rot: rnd(0, TAU), col: i % 2 ? P.violet : P.cyan });
    for (let i = 0; i < 22; i++) {
      const ang = rnd(0, TAU), rad = rnd(190, 600);
      cards.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * 0.66, z: rnd(260, 3600), rot: rnd(-0.45, 0.45), txt: letters[i % letters.length], col: [P.violet, P.cyan, P.gold, P.green][i % 4], sc: rnd(0.62, 0.9) });
    }
    scene = { rings: rings, cards: cards, speed: 300, roll: 0 };
  }
  function drawChoice(dt, t) {
    camY = -26;
    const p = clamp(t / 3.6, 0, 1);
    const speed = 300 + 1500 * Math.pow(p, 1.7);
    scene.roll += dt * 0.1 * (0.4 + p);
    roll = Math.sin(scene.roll) * 0.16;
    drawStars(dt, speed, 0.85);

    // tunnel rings
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const r of scene.rings) {
      r.z -= speed * dt;
      if (r.z < 24) { r.z += 16 * 190; r.rot = rnd(0, TAU); }
      const fade = clamp(1 - r.z / 3400, 0.06, 1);
      const hw = 620, hh = 420, c = Math.cos(r.rot + t * 0.25), s = Math.sin(r.rot + t * 0.25);
      const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(function (q) {
        const x = q[0] * c - q[1] * s, y = q[0] * s + q[1] * c;
        return proj(x, y, r.z);
      });
      if (corners.some((q) => !q)) continue;
      ctx.strokeStyle = rgba(r.col, 0.30 * fade);
      ctx.lineWidth = Math.min(5, Math.max(0.8, 2.4 * corners[0].s));
      pathPoly(corners); ctx.stroke();
    }
    ctx.restore();

    // subjects flying past
    const order = scene.cards.slice().sort((a, b) => b.z - a.z);
    for (const cd of order) {
      cd.z -= speed * dt;
      if (cd.z < 34) { cd.z += 3300; cd.rot = rnd(-0.45, 0.45); }
      const near = clamp((cd.z - 34) / 420, 0, 1);           // fade out as it whooshes past
      const far = clamp(1 - cd.z / 3700, 0.05, 1);
      drawCard(cd.x, cd.y, cd.z, 96 * cd.sc, 62 * cd.sc, cd.rot, cd.col, 0.5 * near * far + 0.12, cd.txt, P.white);
    }
  }

  /* ---------- 04 · THE WALL — mock test score, then shatter ---------- */
  function buildWall() {
    const cols = 9, rows = 7, cell = 104, gap = 10;
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      cells.push({
        x: (c - (cols - 1) / 2) * (cell + gap), y: (r - (rows - 1) / 2) * (cell + gap),
        z: 0, vz: 0, vx: 0, vy: 0, rx: 0, ry: 0, w: cell, h: cell, seed: Math.random()
      });
    }
    const cracks = [];
    for (let i = 0; i < 5; i++) {
      const pts = []; let x = rnd(-320, 320), y = rnd(-250, 250);
      for (let k = 0; k < 9; k++) { pts.push([x, y]); x += rnd(-130, 130); y += rnd(-110, 110); }
      cracks.push(pts);
    }
    scene = { cells: cells, cracks: cracks, z: 1320, broken: false, flash: 0, wallX: 0, wallY: 0 };
  }
  function drawWall(dt, t) {
    camY = -78;
    const BREAK = 2.35;
    if (!scene.broken && t < BREAK) {
      drawStars(dt, 40, 0.4);
      scene.z -= 55 * dt;
      const zW = scene.z;
      // shake grows as it cracks
      const shake = clamp((t - 1.3) / 1.0, 0, 1) * 7;
      const ox = Math.sin(t * 46) * shake, oy = Math.cos(t * 53) * shake;

      // the wall
      const zb = zW;
      for (const c of scene.cells) {
        const q = [[c.x - c.w / 2, c.y - c.h / 2], [c.x + c.w / 2, c.y - c.h / 2], [c.x + c.w / 2, c.y + c.h / 2], [c.x - c.w / 2, c.y + c.h / 2]]
          .map((p) => proj(p[0] + ox, p[1] + oy, zb));
        if (q.some((p) => !p)) continue;
        pathPoly(q);
        const low = c.seed < 0.34;                            // a few "red" cells = wrong answers
        ctx.fillStyle = low ? "rgba(120,36,58,0.82)" : "rgba(22,31,58,0.86)";
        ctx.fill();
        ctx.strokeStyle = low ? rgba(P.rose, 0.55) : rgba(P.violet, 0.32);
        ctx.lineWidth = 1.1; ctx.stroke();
      }
      // cracks growing
      const cp = clamp((t - 1.15) / (BREAK - 1.15), 0, 1);
      if (cp > 0) {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        for (const pts of scene.cracks) {
          const upto = Math.ceil(pts.length * cp);
          ctx.beginPath();
          for (let i = 0; i < upto; i++) {
            const q = proj(pts[i][0] + ox, pts[i][1] + oy, zb - 3);
            if (!q) continue;
            if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
          }
          ctx.strokeStyle = rgba(P.cyan, 0.75 * cp); ctx.lineWidth = 3.2 * cp; ctx.stroke();
        }
        ctx.restore();
      }
      // glowing score in the middle
      const mid = proj(0 + ox, 0 + oy, zb - 10);
      if (mid) {
        const size = Math.max(22, 190 * mid.s * 0.9);
        ctx.save();
        ctx.font = "900 " + size + "px ui-sans-serif,system-ui,sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = rgba(P.rose, 0.92);
        ctx.shadowColor = rgba(P.rose, 0.9); ctx.shadowBlur = 26;
        ctx.fillText("42", mid.x, mid.y - size * 0.12);
        ctx.font = "700 " + size * 0.3 + "px ui-sans-serif,system-ui,sans-serif";
        ctx.fillStyle = rgba(P.white, 0.75); ctx.shadowBlur = 8;
        ctx.fillText("/ 300", mid.x, mid.y + size * 0.62);
        ctx.restore();
      }
      return;
    }

    // ---- shatter ----
    if (!scene.broken) {
      scene.broken = true; scene.flash = 1;
      scene.cells.forEach(function (c) {
        c.vx = rnd(-70, 70); c.vy = rnd(-40, 90);
        c.vz = -rnd(520, 1250);
        c.rx = rnd(-3.2, 3.2); c.ry = rnd(-3.2, 3.2);
      });
    }
    scene.flash = Math.max(0, scene.flash - dt * 3.4);
    const post = t - BREAK;
    drawStars(dt, 520 + post * 700, 0.9);

    const list = scene.cells.slice().sort((a, b) => b.z - a.z);
    for (const c of list) {
      c.z += c.vz * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rx += dt * 0.5; c.ry += dt * 0.6;
      const zz = scene.z + c.z;
      if (zz < 40) continue;
      const q = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(function (p) {
        let x = p[0] * c.w, y = p[1] * c.h;
        const cr = Math.cos(c.ry), sr = Math.sin(c.ry);
        let nx = x * cr, nz = x * sr, ny = y;
        const cx2 = Math.cos(c.rx), sx2 = Math.sin(c.rx);
        const ny2 = ny * cx2 - nz * sx2, nz2 = ny * sx2 + nz * cx2;
        return proj(c.x + nx, c.y + ny2, zz + nz2);
      });
      if (q.some((p) => !p)) continue;
      pathPoly(q);
      const low = c.seed < 0.34;
      ctx.fillStyle = low ? "rgba(150,48,72,0.9)" : "rgba(30,42,78,0.9)";
      ctx.fill();
      ctx.strokeStyle = low ? rgba(P.rose, 0.7) : rgba(P.cyan, 0.5);
      ctx.lineWidth = 1.3; ctx.stroke();
    }
    if (scene.flash > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, Math.max(W, H) * 0.7);
      g.addColorStop(0, "rgba(255,255,255," + (0.5 * scene.flash) + ")");
      g.addColorStop(0.5, "rgba(34,211,238," + (0.25 * scene.flash) + ")");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }

  /* ---------- 05 · THE CLIMB — endless staircase of discipline ---------- */
  const STEP_N = 12, STEP_UP = 46, STEP_Z = 165, STEP_X = 205;
  const STEP_LABELS = ["DAY 1", "DAY 10", "DAY 30", "DAY 60", "DAY 90", "DAY 180", "MOCKS", "REVISION", "EXAM DAY", "RANK 1"];
  function buildClimb() {
    const steps = [];
    for (let i = 0; i < STEP_N; i++) {
      steps.push({ lane: i % 2 ? 1 : -1, y: 40 + i * STEP_UP, z: 150 + i * STEP_Z, li: i % STEP_LABELS.length });
    }
    scene = { steps: steps, travel: 0 };
  }
  function drawClimb(dt, t) {
    const speed = 150 + Math.min(t * 40, 150);
    scene.travel += speed * dt;
    // camera rises with the staircase → you keep climbing, steps flow past
    camY = 150 + scene.travel * (STEP_UP / STEP_Z);
    roll = Math.sin(t * 0.7) * 0.018;
    drawStars(dt, speed * 0.55, 0.42);

    for (const st of scene.steps) {
      st.z -= speed * dt;
      if (st.z < 40) { st.z += STEP_N * STEP_Z; st.y += STEP_N * STEP_UP; st.li = (st.li + STEP_N) % STEP_LABELS.length; }
    }
    const order = scene.steps.slice().sort((a, b) => b.z - a.z);

    ctx.save();
    for (const st of order) {
      const x = st.lane * STEP_X;
      drawBox(x, st.y, st.z, 300, 26, 120, 0, 0, [52, 68, 128], 0.46, P.cyan, false);
      const top = proj(x, st.y + 14, st.z - 62);
      if (top && st.z > 260) {
        glow(top.x, top.y, Math.max(8, 90 * top.s), st.lane > 0 ? P.violet : P.cyan, 0.20);
        const size = 26 * top.s;
        if (st.z > 520 && st.z < 1250 && size > 8 && size < 30) {
          ctx.font = "800 " + size.toFixed(1) + "px ui-sans-serif,system-ui,sans-serif";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillStyle = rgba(P.white, 0.46);
          ctx.fillText(STEP_LABELS[st.li], top.x, top.y - 16 * top.s);
        }
      }
    }
    ctx.restore();

    // the runner: a golden orb with a spark trail, weaving up the stairs
    const rz = 430;
    const rx = Math.sin(t * 1.15) * 190;
    const ry = camY + 96 + Math.sin(t * 3.4) * 12;
    const rp = proj(rx, ry, rz);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 13; i >= 0; i--) {
      const lag = i * 0.05;
      const q = proj(Math.sin((t - lag) * 1.15) * 190, camY + 96 + Math.sin((t - lag) * 3.4) * 12, rz + i * 16);
      if (!q) continue;
      ctx.fillStyle = rgba(P.gold, 0.3 * (1 - i / 14));
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1, (15 - i) * q.s * 1.1), 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (rp) {
      glow(rp.x, rp.y, 46 * rp.s * 1.6, P.gold, 0.55);
      glow(rp.x, rp.y, 15 * rp.s * 1.6, P.white, 0.95);
    }
  }

  /* ---------- 06 · THE RANK — the trophy moment ---------- */
  function buildRank() {
    const orbit = [], conf = [], orb = [];
    for (let i = 0; i < 110; i++) { const a = (i / 110) * TAU; orbit.push([Math.cos(a), Math.sin(a) * 0.36, Math.sin(a)]); }
    for (let i = 0; i < 240; i++) {
      const a = rnd(0, TAU), sp = rnd(120, 520);
      conf.push({ x: rnd(-90, 90), y: rnd(-60, 60), z: rnd(520, 760), vx: Math.cos(a) * sp, vy: rnd(180, 620), vz: -rnd(60, 320), rot: rnd(0, TAU), vr: rnd(-6, 6), col: [P.gold, P.cyan, P.violet, P.green, P.rose, P.white][i % 6], s: rnd(7, 15) });
    }
    for (let i = 0; i < 200; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * TAU, r = Math.sqrt(1 - u * u);
      orb.push([r * Math.cos(th), u, r * Math.sin(th)]);
    }
    scene = { orbit: orbit, conf: conf, orb: orb, t0: 0, burst: false };
  }
  function drawRank(dt, t) {
    camY = -46;
    drawStars(dt, 46, 0.55);
    const R = 250 + Math.min(t, 2) * 70;
    const Z = 760;
    // halo
    const c = proj(0, 20, Z);
    if (c) {
      glow(c.x, c.y, Math.max(120, R * c.s * 3.4), P.gold, 0.42 + Math.sin(t * 3) * 0.06);
      glow(c.x, c.y, Math.max(60, R * c.s * 1.7), P.white, 0.34);
    }
    // rings of orbiting light
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const p of scene.orb) {
      const a = t * 0.55;
      let x = p[0] * Math.cos(a) + p[2] * Math.sin(a), zz = -p[0] * Math.sin(a) + p[2] * Math.cos(a), y = p[1];
      const q = proj(x * R * 0.95, 20 + y * R * 0.95, Z + zz * R * 0.95);
      if (!q) continue;
      const d = (zz + 1) / 2;
      ctx.fillStyle = rgba(d > 0.5 ? P.gold : P.violet, 0.25 + d * 0.6);
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.8, 6 * q.s * R / 300), 0, TAU); ctx.fill();
    }
    for (const p of scene.orbit) {
      const a = t * 1.25, ca = Math.cos(a), sa = Math.sin(a);
      const x = p[0] * ca - p[2] * sa, zz = p[0] * sa + p[2] * ca;
      const q = proj(x * R * 1.75, 20 + p[1] * R * 1.75 * 2.2, Z + zz * R * 1.75);
      if (!q) continue;
      ctx.fillStyle = rgba(P.cyan, 0.7);
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.9, 7.5 * q.s), 0, TAU); ctx.fill();
    }
    ctx.restore();

    // the star (3D star polygon, billboarded, spinning)
    const spin = t * 0.6;
    const spikes = 12, outer = 215, inner = 88;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * TAU + spin;
      const r = i % 2 ? inner : outer;
      const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
      const z2 = Math.sin(ang * 0.5 + spin) * 26;          // slight wobble for 3D feel
      pts.push(proj(x, 20 + y, Z + z2 + 18));
    }
    if (!pts.some((p) => !p)) {
      ctx.save();
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, outer * c.s * 1.15);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.4, "rgba(253,224,71,0.95)");
      g.addColorStop(1, "rgba(251,146,60,0.86)");
      ctx.fillStyle = g; ctx.shadowColor = "rgba(251,191,36,0.9)"; ctx.shadowBlur = 46;
      pathPoly(pts); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.restore();
    }

    // confetti burst (3D, falls past the camera)
    if (!scene.burst) { scene.burst = true; }
    ctx.save();
    for (const cf of scene.conf) {
      cf.x += cf.vx * dt; cf.y += cf.vy * dt; cf.z += cf.vz * dt; cf.vy -= 520 * dt; cf.rot += cf.vr * dt;
      if (cf.z < 60) { cf.z = rnd(780, 1500); cf.x = rnd(-600, 600); cf.y = rnd(-100, 600); cf.vx = rnd(-200, 200); cf.vy = rnd(80, 420); }
      const q = proj(cf.x, cf.y, cf.z);
      if (!q) continue;
      const w = cf.s * q.s * 1.6, h = w * 0.5;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(cf.rot);
      ctx.fillStyle = rgba(cf.col, clamp(1 - cf.z / 1700, 0.1, 0.95));
      ctx.fillRect(-w, -h, w * 2, h * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ============================================================
     STORY TIMELINE
     ============================================================ */
  // DIRECTOR'S CUT — 18.0 seconds total (2.6+2.6+3.0+3.2+3.2+3.4)
  const ACTS = [
    { dur: 2.6, tag: "SCENE 01 · THE DREAM", title: "EK SAPNA: IIT.",              sub: "Ek seat. Ek rank. Ek nayi zindagi.",          build: buildDream,    draw: drawDream },
    { dur: 2.6, tag: "SCENE 02 · THE TRAP",  title: "PHONE. REELS. “5 MIN BAS.”",  sub: "Yahin rank girta hai — roz, thoda-thoda.",     build: buildDistract, draw: drawDistract },
    { dur: 3.0, tag: "SCENE 03 · THE CHOICE", title: "BOOK KHOLO. PEN UTHAO.",     sub: "Ek decision — aur poori kahaani badal jaati hai.", build: buildChoice,  draw: drawChoice },
    { dur: 3.2, tag: "SCENE 04 · THE WALL",  title: "MOCK: 42 / 300.",             sub: "Har ranker yahin girta hai. Aur yahin se uthta hai.", build: buildWall, draw: drawWall },
    { dur: 3.2, tag: "SCENE 05 · THE CLIMB", title: "4 GHANTE. 50 SAWAL. ROZ.",    sub: "Consistency hi asli syllabus hai.",             build: buildClimb,   draw: drawClimb },
    { dur: 3.4, tag: "SCENE 06 · THE RANK",  title: "RANK 1? BAN SAKTA HAI.",      sub: "Aaj se. Abhi se. Isi second se.",               build: buildRank,    draw: drawRank }
  ];

  const playActs = invited ? [ACTS[5]] : ACTS;
  if (invited) { playActs[0] = Object.assign({}, ACTS[5], { dur: 2.0, title: "RANK 1? BAN SAKTA HAI.", tag: "JEE BATTLE · ENTER" }); }
  const TOTAL = playActs.reduce((a, b) => a + b.dur, 0);
  try { window.__JEE_SPLASH_TOTAL__ = TOTAL; } catch (e) {}

  /* ---------------- DOM state ---------------- */
  const now = new Date();
  const sessionYear = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0);
  if (elBadge) elBadge.textContent = "🔥 JEE " + sessionYear + " · LOCK IN";
  if (elDots) {
    elDots.innerHTML = playActs.map(() => "<i></i>").join("");
  }

  let actIdx = 0, actT = 0, totalT = 0, last = 0, running = false, closed = false;
  let ctaShown = false, ctaTimer = null, guardTimer = null;
  let flash = 0;               // white flash-frame energy (1 → 0)
  let barsT = 0;               // letterbox slide-in progress (0 → 1)

  /* ---------------- cinematic grade: fades, flash, letterbox, grain, title ---------------- */
  function drawFilmGrade(dt, a) {
    // crossfade through black between scenes
    const fadeIn = clamp(actT / 0.35, 0, 1);
    const fadeOut = clamp((a.dur - actT) / 0.30, 0, 1);
    const blk = 1 - Math.min(fadeIn, fadeOut);
    // flash frames decay fast
    if (flash > 0) {
      ctx.fillStyle = "rgba(255,255,255," + (flash * 0.5).toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 6);
    }
    if (blk > 0.003) {
      ctx.fillStyle = "rgba(2,3,8," + blk.toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
    }
    // opening title card over scene 1
    if (!invited && actIdx === 0 && actT < 1.6) {
      const ta = actT < 0.25 ? actT / 0.25 : clamp((1.6 - actT) / 0.5, 0, 1);
      if (ta > 0.01) {
        ctx.save();
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        try { ctx.letterSpacing = "8px"; } catch (e) {}
        ctx.fillStyle = "rgba(196,181,253," + (ta * 0.95).toFixed(3) + ")";
        ctx.font = "800 " + Math.max(13, Math.min(20, W * 0.022)) + "px ui-sans-serif,system-ui,sans-serif";
        ctx.fillText("A  J E E  A R E N A  F I L M", CX, CY - Math.min(H * 0.16, 130));
        try { ctx.letterSpacing = "0px"; } catch (e) {}
        ctx.restore();
      }
    }
    // letterbox bars slide in during the first second
    barsT = Math.min(1, barsT + dt * 1.4);
    const ease = 1 - Math.pow(1 - barsT, 3);
    const bh = Math.round(H * 0.062 * ease);
    if (bh > 0) {
      ctx.fillStyle = "#010204";
      ctx.fillRect(0, 0, W, bh);
      ctx.fillRect(0, H - bh, W, bh);
      ctx.fillStyle = "rgba(124,92,255,.28)";
      ctx.fillRect(0, bh, W, 1);
      ctx.fillRect(0, H - bh - 1, W, 1);
    }
    // 35mm grain: a whisper of dancing specks
    ctx.fillStyle = "rgba(255,255,255,.06)";
    for (let g = 0; g < 70; g++) {
      ctx.fillRect(Math.random() * W, bh + Math.random() * (H - bh * 2), 1.3, 1.3);
    }
  }

  function updateCaption() {
    const a = playActs[actIdx];
    if (!a) return;
    if (elAct) elAct.textContent = a.tag;
    if (elTitle) elTitle.textContent = a.title;
    if (elSub) elSub.textContent = a.sub;
    // re-trigger the 3D CSS caption animation
    [elTitle, elSub, elAct].forEach(function (el) {
      if (!el) return;
      el.classList.remove("pop");
      void el.offsetWidth;
      el.classList.add("pop");
    });
    if (elDots) Array.from(elDots.children).forEach((d, i) => d.classList.toggle("on", i === actIdx));
  }

  function startAct(i) {
    actIdx = i; actT = 0;
    camY = 0; roll = 0;
    if (i === 2) flash = 1;        // THE CHOICE hits like lightning
    if (i === playActs.length - 1 && playActs.length > 1) flash = Math.max(flash, 0.7); // THE RANK ignites
    playActs[i].build();
    updateCaption();
  }

  function showCta() {
    if (ctaShown) return;
    ctaShown = true;
    splash.classList.add("cta-on");
    if (elCta) {
      elCta.classList.add("show");
      // end-credit card (injected once, styled inline — no CSS dependency)
      if (!elCta.querySelector("[data-film-credit]") && document.createElement) {
        try {
          const credit = document.createElement("div");
          credit.setAttribute("data-film-credit", "1");
          credit.style.cssText = "margin-top:16px;font-size:11px;font-weight:800;letter-spacing:3px;color:#67e8f9;opacity:.85";
          credit.textContent = "★ STARRING: YOU · DIRECTED BY CONSISTENCY ★";
          elCta.appendChild(credit);
        } catch (e) {}
      }
    }
    clearTimeout(ctaTimer);
    ctaTimer = setTimeout(close, invited ? 1300 : 6000);
  }

  function close() {
    if (closed) return;
    closed = true; running = false;
    clearTimeout(guardTimer); clearTimeout(ctaTimer);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", resize);
    splash.classList.add("leaving");
    document.body.style.overflow = "";
    setTimeout(function () { splash.classList.add("gone"); }, 620);
  }
  function onKey(e) {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); close(); }
  }

  function frame(ts) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000 || 0.016));
    last = ts;
    actT += dt; totalT += dt;
    const a = playActs[actIdx];

    // slow push-in: focal length breathes +5% across each scene
    FOCAL = baseFOCAL * (1 + 0.05 * clamp(actT / a.dur, 0, 1));
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (roll) { ctx.translate(CX, CY); ctx.rotate(roll); ctx.translate(-CX, -CY); }
    if (!invited && actIdx === 3) ctx.translate(rnd(-3, 3), rnd(-2, 2)); // handheld shake on THE WALL
    camY = 0;
    try { a.draw(dt, actT); } catch (err) { /* never let a frame kill the splash */ }
    ctx.restore();
    FOCAL = baseFOCAL;
    drawFilmGrade(dt, a);

    if (elBar) elBar.style.width = clamp((totalT / TOTAL) * 100, 0, 100) + "%";

    if (actT >= a.dur) {
      if (actIdx < playActs.length - 1) startAct(actIdx + 1);
      else showCta();
    }
    if (running) requestAnimationFrame(frame);
  }

  /* ---------------- static fallback for reduced motion ---------------- */
  function staticVersion() {
    if (elBadge) elBadge.textContent = "🔥 JEE " + sessionYear + " · LOCK IN";
    const a = ACTS[ACTS.length - 1];
    if (elAct) elAct.textContent = a.tag;
    if (elTitle) elTitle.textContent = a.title;
    if (elSub) elSub.textContent = a.sub;
    if (elDots) Array.from(elDots.children).forEach((d) => d.classList.add("on"));
    if (elBar) elBar.style.width = "100%";
    splash.classList.add("cta-on");
    if (elCta) elCta.classList.add("show");
    // draw one still frame of the final scene
    try { camY = 0; buildRank(); drawRank(0.016, 1.6); } catch (e) {}
    document.addEventListener("keydown", onKey);
    guardTimer = setTimeout(close, 4200);
  }

  /* ---------------- boot ---------------- */
  document.body.style.overflow = "hidden";
  document.addEventListener("keydown", onKey);
  splash.addEventListener("click", function (e) {
    if (e.target.closest("#storyEnter") || e.target.closest("#splashSkip")) return;
    close();
  });
  if (elEnter) elEnter.addEventListener("click", function (e) { e.stopPropagation(); close(); });
  if (elSkip) elSkip.addEventListener("click", function (e) { e.stopPropagation(); close(); });

  guardTimer = setTimeout(close, invited ? 8000 : 28000);

  if (reduced) {
    staticVersion();
  } else {
    startAct(0);
    running = true;
    requestAnimationFrame(function (ts) { last = ts; frame(ts); });
  }
})();
