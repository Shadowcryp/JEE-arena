/* Scroll story: hook lift → pillar track → gate → Day 001–640 → floor picker */
(function () {
  const old = document.getElementById("splash"); if (old) old.remove();
  const force = new URLSearchParams(location.search).has("story");
  try {
    if (new URLSearchParams(location.search).get("battle") || localStorage.getItem("jee_arena_battle")) return;
    if (!force && sessionStorage.getItem("jee_story_seen")) return;
    sessionStorage.setItem("jee_story_seen", "1");
  } catch (e) {}

  const count = (s) => QUESTIONS.filter((q) => q.s === s).length;
  const CARDS = [["Physics", count("Physics"), "questions"], ["Chemistry", count("Chemistry"), "questions"], ["Maths", count("Maths"), "questions"],
    ["1v1 Battles", 100, "points per correct answer, plus speed bonus"], ["Mistake Notebook", "↻", "retry what you got wrong"], ["Mocks", "+4 / −1", "exam-style marking"]];
  const LEVELS = ["Kinematics", "Rotational Motion", "Electrostatics", "Organic Chemistry Basics", "Integration"];

  const css = `
  @import url(https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@900&display=swap);
  #story{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:#070b15;color:#eef2ff}
  #story .stage{position:sticky;top:0;height:100vh;height:100dvh;overflow:hidden}
  #story canvas,#story .l{position:absolute;inset:0;width:100%;height:100%}
  #story .l{visibility:hidden;pointer-events:none}
  #story h1,#story .big{font-family:'Big Shoulders Display',Impact,sans-serif;font-weight:900;margin:0;line-height:1}
  #story h1{position:absolute;top:52%;width:100%;text-align:center;font-size:clamp(64px,17vw,190px);white-space:nowrap}
  #story h1 i{font-style:normal;visibility:hidden}
  #story .hint{position:absolute;bottom:7%;width:100%;text-align:center;color:#9aa6c7}
  #story .skip{position:fixed;right:14px;top:calc(14px + env(safe-area-inset-top,0px));z-index:2;background:#ffc53d;color:#1b1300;border:0;border-radius:6px;padding:10px 16px;font-weight:700;cursor:pointer}
  #story .track{top:50%;height:50%;background:#0c1322;border-top:2px solid #7c5cff;overflow:hidden}
  #story .rail{display:flex;gap:16px;padding:24px;width:max-content;height:100%;box-sizing:border-box}
  #story .scard{width:min(70vw,300px);border-left:3px solid #22d3ee;padding:8px 18px}
  #story .big{font-size:clamp(40px,10.5vw,64px);text-shadow:0 2px 14px #000;color:#ffc53d;font-variant-numeric:tabular-nums}
  #story .mid{text-shadow:0 2px 10px #000;position:absolute;top:8%;width:100%;text-align:center}
  #story .dark{background:#000;opacity:0;pointer-events:none}
  #story .fl{position:absolute;left:50%;transform:translate(-50%,-50%);width:min(94vw,460px);display:flex;gap:8px;align-items:center;padding:8px 10px;box-sizing:border-box;background:#070b15cc;border:1px solid #22d3ee66;pointer-events:auto}
  #story .fl:hover,#story .fl:focus-within{border-color:#ffc53d;box-shadow:0 0 22px #ffc53d99}
  #story .fl span{flex:1;font-size:13px}
  #story .fl button{background:#7c5cff;color:#fff;border:0;border-radius:4px;padding:8px 10px;cursor:pointer}`;

  const root = document.createElement("div");
  root.id = "story"; root.tabIndex = -1;
  root.innerHTML = `<style>${css}</style><button class="skip">Skip to Arena →</button>
  <div class="stage"><canvas></canvas>
    <div class="l hero"><h1>JEE <i>A</i>RENA</h1><div class="hint">Scroll to lock in</div></div>
    <div class="l track"><div class="rail">${CARDS.map((c) => `<div class="scard"><h2>${c[0]}</h2><div class="big">${c[1]}</div><p>${c[2]}</p></div>`).join("")}</div></div>
    <div class="l gate"><div class="mid big">Enter the arena</div></div>
    <div class="l day"><div class="mid"><div class="big num"></div><h2 class="phase"></h2></div></div>
    <div class="l floors"><div class="mid big">Pick your floor</div>${LEVELS.map((c, i) => `<div class="fl" data-c="${c}"><span>Level 0${i + 1}: ${c}</span><button data-m="practice">Practice</button><button data-m="battle">Battle</button></div>`).join("")}</div>
    <div class="l dark" style="visibility:visible"></div>
  </div><div style="height:800vh"></div>`;
  document.body.appendChild(root); root.focus();

  let raf = 0, renderer;
  function done() { cancelAnimationFrame(raf); if (renderer) renderer.dispose(); root.remove(); }
  root.querySelector(".skip").onclick = done;
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-m]"); if (!b) return;
    const chapter = b.parentNode.dataset.c; done(); window.openChapter(chapter, b.dataset.m);
  });

  const lib = document.createElement("script");
  lib.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  lib.onerror = done;
  lib.onload = () => { if (!root.isConnected) return; try { start(); } catch (e) { console.warn("Story disabled:", e); done(); } };
  document.head.appendChild(lib);

  function start() {
    const T = THREE, $ = (s) => root.querySelector(s);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp = (v) => Math.min(1, Math.max(0, v)), lerp = (a, b, t) => a + (b - a) * t;
    const seg = (p, a, b) => clamp((p - a) / (b - a));
    renderer = new T.WebGLRenderer({ canvas: $("canvas"), antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, 0.1, 100);
    scene.background = new T.Color("#070b15");
    const sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(3, 5, 6);
    scene.add(sun, new T.AmbientLight(0x8899cc, 0.6));
    const mat = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, metalness: 0.6, roughness: 0.3, emissive: color, emissiveIntensity: 0.25 }, o));
    const box = (g, m, w, h, d, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x || 0, y || 0, z || 0); g.add(b); return b; };
    const group = (parent) => { const g = new T.Group(); (parent || scene).add(g); return g; };

    // 1. the letter A on a cable
    const gold = mat(0xffc53d, { metalness: 0.3, emissiveIntensity: 0.6 }), steel = mat(0x8a96b8);
    const pivot = group(), cable = box(pivot, steel, 0.03, 1, 0.03), load = group(pivot);
    box(load, gold, 0.18, 1.05, 0.25, -0.155).rotation.z = -0.3;
    box(load, gold, 0.18, 1.05, 0.25, 0.155).rotation.z = 0.3;
    box(load, gold, 0.3, 0.14, 0.25, 0, -0.16);
    const hook = new T.Mesh(new T.TorusGeometry(0.11, 0.03, 8, 20, 4.7), steel); hook.position.y = 0.58; load.add(hook);

    // 2. gears and forward-moving rings
    const track = group();
    const gears = [[-1.5, 1], [0.2, 0.65], [1.55, 0.6]].map(([x, r]) => {
      const g = group(track); g.position.set(x, 1.8, 0);
      g.add(new T.Mesh(new T.TorusGeometry(r, 0.12, 10, 40), mat(0x7c5cff)));
      for (let i = 0; i < 4; i++) box(g, steel, r * 2, 0.08, 0.08).rotation.z = i * Math.PI / 4;
      g.userData.r = r; return g;
    });
    const rings = [0, 1, 2, 3, 4, 5].map(() => { const m = new T.Mesh(new T.TorusGeometry(3, 0.03, 8, 6), mat(0x22d3ee)); m.position.y = 1.8; track.add(m); return m; });

    // 3. gate
    const gate = group(), violet = mat(0x7c5cff, { emissiveIntensity: 0.8 }), slab = mat(0x1a2340);
    box(gate, violet, 0.25, 4.6, 0.4, -1.65); box(gate, violet, 0.25, 4.6, 0.4, 1.65); box(gate, violet, 3.55, 0.25, 0.4, 0, 2.3);
    const doors = [-1, 1].map((s) => { const d = group(gate); d.position.x = s * 1.5; box(d, slab, 1.48, 4.4, 0.15, -s * 0.75); box(d, gold, 0.07, 0.6, 0.25, -s * 1.3); return d; });

    // 4. one monument, five looks
    const looks = [[0x22d3ee, { wireframe: true }], [0x54628c, {}], [0x7c5cff, { emissiveIntensity: 0.7 }], [0xffc53d, { emissiveIntensity: 0.5 }], [0x7fdcea, { emissiveIntensity: 0.3 }]];
    const layers = looks.map(([c, o], k) => {
      const g = group(), m = mat(c, Object.assign({ transparent: true, depthWrite: false }, o));
      for (let i = 0; i < 5; i++) box(g, m, 3.4 - i * 0.4, 0.92, 1.2, 0, -2.6 + i * 1.05);
      if (k >= 3) { const halo = new T.Mesh(new T.TorusGeometry(1.3, 0.04, 8, 48), m); halo.position.y = 2.6; g.add(halo); }
      if (k === 4) { box(g, m, 0.08, 4, 0.08, 0, 4); for (let i = 0; i < 60; i++) box(g, m, 0.04, 0.04, 0.04, Math.sin(i * 12.9) * 6, Math.sin(i * 7.3) * 4, -3); }
      g.userData.m = m; g.position.y = -0.6; return g;
    });
    const skies = ["#061426", "#131c38", "#1c0f3a", "#2e1705", "#032630"].map((c) => new T.Color(c));

    const rail = $(".rail"), nums = [...root.querySelectorAll(".scard .big")], hole = $("h1 i"), floors = [...root.querySelectorAll(".fl")];
    let p = 0;
    const show = (s, on) => { $(s).style.visibility = on ? "visible" : "hidden"; };
    function frame(ms) {
      raf = requestAnimationFrame(frame);
      const W = root.clientWidth, H = root.clientHeight, time = ms / 1000;
      if (renderer.domElement.width !== Math.floor(W * renderer.getPixelRatio()) || cam.aspect !== W / H) { renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
      p += (root.scrollTop / Math.max(1, root.scrollHeight - H) - p) * (calm ? 1 : 0.12);
      const world = 8.284 / H; // units per pixel at z = 0
      const inHero = p < 0.18, inTrack = p >= 0.18 && p < 0.45, inGate = p >= 0.45 && p < 0.6, inTower = p >= 0.6;
      show(".hero", inHero); show(".track", inTrack); show(".gate", p >= 0.45 && p < 0.53); show(".day", inTower && p < 0.85); show(".floors", p >= 0.85);
      pivot.visible = inHero; track.visible = inTrack; gate.visible = inGate;

      if (inHero) {
        const r = hole.getBoundingClientRect(), h = r.height * 0.7 * world;
        const x = (r.left + r.width / 2 - W / 2) * world, y = (H / 2 - r.top - r.height / 2) * world, top = 4.4;
        const long = top - y - 0.64 * h, len = lerp(long - 0.9 * h, long, seg(p, 0, 0.14));
        pivot.position.set(x, top, 0); load.scale.setScalar(h);
        cable.scale.y = len; cable.position.y = -len / 2; load.position.y = -len - 0.64 * h;
        pivot.rotation.z = calm ? 0 : Math.sin(time * 2) * 0.03 * (1 - 0.85 * seg(p, 0, 0.14)); // settles as it lands
      }
      if (inTrack) {
        track.scale.setScalar(Math.min(1, 1.55 * W / H)); // keep gears on screen on phones
        const q = seg(p, 0.19, 0.44), px = q * Math.max(0, rail.scrollWidth - W);
        rail.style.transform = `translateX(${-px}px)`;
        gears.forEach((g) => { g.rotation.z = -px * world / g.userData.r; });
        rings.forEach((m, i) => { m.position.z = ((i * 3 + px * world) % 18) - 14; });
        nums.forEach((n, i) => { const v = CARDS[i][1]; if (typeof v === "number") n.textContent = Math.round(v * clamp(q * 2.5 - i * 0.2)); });
      }
      const g = seg(p, 0.45, 0.6);
      gate.position.y = W < H ? -0.7 : -0.45; // clear the heading
      doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * seg(g, 0.05, 0.55) * 110 * Math.PI / 180; });
      cam.position.z = inGate ? lerp(10, -2, seg(g, 0.35, 1) ** 2) : 10;
      $(".dark").style.opacity = p < 0.6 ? seg(p, 0.555, 0.595) : 1 - seg(p, 0.605, 0.64); // scenes swap while black

      const t = seg(p, 0.62, 0.83), x = t * 4;
      layers.forEach((l, k) => { const w = inTower ? clamp(1 - Math.abs(k - x)) : 0; l.visible = w > 0.001; l.userData.m.opacity = w; });
      const i = Math.min(3, Math.floor(x));
      if (inTower) scene.background.copy(skies[i]).lerp(skies[i + 1], x - i); else scene.background.set("#070b15");
      const day = Math.round(1 + t * 639);
      $(".num").textContent = "Day " + String(day).padStart(3, "0");
      $(".phase").textContent = day < 161 ? "Foundation" : day < 321 ? "Problem solving" : day < 481 ? "Mock grind" : "Exam ready";
      floors.forEach((f, k) => { f.style.top = (H / 2 - (-3.2 + k * 1.05) / world) + "px"; });
      renderer.render(scene, cam);
    }
    raf = requestAnimationFrame(frame);
  }
})();
