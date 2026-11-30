/* Caudilla — motion layer: intro, smooth scroll, reveals, parallax, kinetic marquee,
 * counters, embers, pinned gallery, tilt, menu peek, cursor. Everything degrades to static. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const B = window.CAUDILLA;
  const root = document.documentElement;
  const scrollers = [];

  /* ---------- intro curtain ---------- */
  const intro = $("#intro");
  if (intro) {
    if (!root.classList.contains("intro-on")) intro.classList.add("gone");
    else {
      setTimeout(() => {
        intro.classList.add("out"); root.classList.remove("intro-on");
        try { sessionStorage.setItem("introSeen", "1"); } catch {}
        setTimeout(() => intro.classList.add("gone"), 1200);
      }, 1750);
    }
  }

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduced && window.Lenis && fine) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, anchors: { offset: -70 } });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // stop page scroll while overlays are open
    const mo = new MutationObserver(() => {
      const open = $("#chat.on, #drawer.on, #mnav.open");
      if (open && fine && innerWidth > 760 && !$("#mnav.open")) return; // chat panel on desktop: page can still scroll
      open ? lenis.stop() : lenis.start();
    });
    ["#chat", "#drawer", "#mnav"].forEach((s) => $(s) && mo.observe($(s), { attributes: true, attributeFilter: ["class"] }));
  }

  /* ---------- split headings into words ---------- */
  function splitWords(el) {
    if (el.dataset.split) return; el.dataset.split = "1";
    let i = 0;
    const wrap = (node) => {
      const w = document.createElement("span"); w.className = "w";
      const inner = document.createElement("span"); inner.style.setProperty("--i", i++);
      w.appendChild(inner); inner.appendChild(node); return w;
    };
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part, idx) => {
          if (!part) return;
          // punctuation glued to the previous word (", desde") stays with that word
          const prev = n.previousSibling;
          if (idx === 0 && prev && prev.nodeType === 1 && prev.classList.contains("w") && /^[,.;:!?…)]/.test(part)) {
            const m = part.match(/^[,.;:!?…)]+/)[0];
            prev.firstChild.appendChild(document.createTextNode(m));
            part = part.slice(m.length); if (!part) return;
          }
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(" "));
          else frag.appendChild(wrap(document.createTextNode(part)));
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== "BR") {
        const ph = document.createComment(""); el.replaceChild(ph, n); el.replaceChild(wrap(n), ph);
      }
    }
    el.classList.add("split");
  }

  /* ---------- reveal observer ---------- */
  const io = !reduced && "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .18, rootMargin: "0px 0px -8% 0px" }) : null;
  function arm(el) { if (io) io.observe(el); else el.classList.add("in"); }
  $$(".display, .foot__sign").forEach((h) => { if (!h.closest(".hero")) { splitWords(h); arm(h); } });
  // clip-path hides the element itself from IntersectionObserver, so watch its parent
  const clipIO = !reduced && "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.querySelectorAll(":scope > .cliprev").forEach((c) => c.classList.add("in")); clipIO.unobserve(e.target); }
  }), { threshold: .12 }) : null;
  $$(".grill__photo .arch, .story__photo .arch, .visit__map, .bar__pics figure").forEach((el) => {
    el.classList.add("cliprev");
    if (clipIO) clipIO.observe(el.parentElement); else el.classList.add("in");
  });

  /* ---------- counters ---------- */
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.countTo), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || "";
    const from = el.dataset.plain != null ? to - 60 : 0;
    if (reduced) { el.textContent = to.toFixed(dec) + suf; return; }
    const t0 = performance.now(), dur = 1800;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 4);
      el.textContent = (from + (to - from) * k).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .5 });
  $$("[data-count-to]").forEach((el) => {
    if (el.dataset.catalog != null && B) el.dataset.countTo = Object.keys(B.catalog()).length;
    cio.observe(el);
  });

  /* ---------- pinned horizontal gallery ---------- */
  const SHOTS = [
    { img: "assets/img/ig/dinner.webp", w: 640, h: 640, p: "70% 50%", t: "Dinner, the Caudilla way", s: "Carnes a la parrilla" },
    { img: "assets/img/cena.webp", w: 900, h: 1350, t: "La mesa puesta", s: "Kale · asado de tira" },
    { img: "assets/img/asado-de-tira.webp", w: 900, h: 1350, t: "Asado de tira", s: "Carnes a la parrilla" },
    { img: "assets/img/brindis.webp", w: 900, h: 1350, p: "50% 30%", t: "Shaken or stirred?", s: "Bar" },
    { word: "Lo bueno siempre se comparte." },
    { img: "assets/img/ig/espresso-martini.webp", w: 640, h: 640, p: "45% 50%", t: "Espresso martini", s: "Bar" },
    { img: "assets/img/sando-caudilla.webp", w: 900, h: 1026, p: "50% 50%", t: "Sando Caudilla", s: "Para compartir" },
    { img: "assets/img/steak-fries.webp", w: 900, h: 1350, t: "Steak & Fries", s: "Comfort food" },
    { img: "assets/img/taquitos.webp", w: 900, h: 1084, p: "40% 50%", t: "Se come con las manos", s: "Taquitos" },
    { img: "assets/img/ensalada-palermo.webp", w: 900, h: 1350, t: "Ensalada Palermo", s: "Ensaladas" },
    { img: "assets/img/salon.webp", w: 1200, h: 1200, p: "18% 50%", t: "El salón", s: "Green Tower · Equipetrol" },
    { img: "assets/img/ig/salon-luz.webp", w: 640, h: 640, p: "50% 50%", t: "Bienvenidos a Caudilla", s: "Green Tower · Torre II" },
    { img: "assets/img/ensalada-kale.webp", w: 900, h: 1350, t: "Ensalada de kale", s: "Ensaladas" },
    { img: "assets/img/barra.webp", w: 1400, h: 788, p: "62% 50%", t: "Te esperamos", s: "Torre II · planta baja" },
  ];
  const track = $("#nightTrack"), night = $("#noche");
  if (track && night) {
    track.innerHTML = SHOTS.map((s) => s.word
      ? `<figure class="shot shot--word"><div><img src="/assets/brand/horse-copper.png" width="579" height="404" alt="" loading="lazy"><p>${s.word}</p></div></figure>`
      : `<figure class="shot" data-cursor="Ver"><img src="/${s.img}" width="${s.w}" height="${s.h}" alt="${s.t}" loading="lazy" decoding="async"${s.p ? ` style="--p:${s.p}"` : ""}><figcaption><small>${s.s}</small><b>${s.t}</b></figcaption></figure>`).join("");
    const photos = SHOTS.filter((s) => !s.word).length;
    const pinned = () => !reduced && innerWidth > 760;
    let dist = 0;
    const size = () => {
      if (!pinned()) { night.style.height = ""; return; }
      dist = Math.max(0, track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft));
      night.style.height = `${innerHeight + dist}px`;
    };
    const onScroll = () => {
      if (!pinned()) return;
      const r = night.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      track.style.transform = `translate3d(${-dist * p}px,0,0)`;
      $("#nightBar").style.transform = `scaleX(${p})`;
      $("#nightCount").textContent = `${String(Math.min(photos, 1 + Math.round(p * (photos - 1)))).padStart(2, "0")} / ${photos}`;
    };
    addEventListener("resize", () => { size(); onScroll(); });
    addEventListener("load", () => { size(); onScroll(); });
    size(); scrollers.push(onScroll);
    // swipe mode (phones / reduced motion): count the photo cards as they snap into place
    const count = $("#nightCount"); count.textContent = `01 / ${photos}`;
    track.addEventListener("scroll", () => {
      if (pinned()) return;
      const figs = [...track.children], x = track.scrollLeft + 24;
      const at = figs.findIndex((f) => f.offsetLeft + f.offsetWidth / 2 > x);
      const n = figs.slice(0, Math.max(0, at) + 1).filter((f) => !f.classList.contains("shot--word")).length;
      count.textContent = `${String(Math.min(photos, Math.max(1, n))).padStart(2, "0")} / ${photos}`;
    }, { passive: true });
  }

  /* ---------- kinetic marquee + parallax (one rAF loop) ---------- */
  const rows = $$("[data-marq]").map((el) => ({ el, dir: +el.dataset.marq, x: 0, w: 0 }));
  rows.forEach((r) => { r.el.innerHTML += r.el.innerHTML; });
  const measure = () => rows.forEach((r) => (r.w = r.el.scrollWidth / 2));
  measure(); addEventListener("resize", measure); addEventListener("load", measure);
  let lastY = scrollY, vel = 0;
  const heroPhotos = $$(".slide__photo"), hero = $(".hero");
  function loop() {
    const y = scrollY; vel = vel * .9 + (y - lastY) * .1; lastY = y;
    if (!reduced) {
      for (const r of rows) {
        r.x += r.dir * (0.6 + Math.min(14, Math.abs(vel) * .6));
        if (r.w) { if (r.x <= -r.w) r.x += r.w; if (r.x > 0) r.x -= r.w; }
        r.el.style.transform = `translate3d(${r.x}px,0,0)`;
      }
      if (hero && y < innerHeight * 1.2) {
        const k = y / innerHeight;
        heroPhotos.forEach((p) => (p.style.transform = `translate3d(${mx * -14}px, ${y * .28 + my * -10}px, 0)`));
        const copy = $(".slide.is-active .slide__copy"); if (copy) { copy.style.transform = `translate3d(0, ${y * -.12}px, 0)`; copy.style.opacity = String(Math.max(0, 1 - k * 1.3)); }
      }
    }
    scrollers.forEach((f) => f());
    requestAnimationFrame(loop);
  }
  let mx = 0, my = 0;
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  requestAnimationFrame(loop);

  /* ---------- embers over the grill ---------- */
  const cv = $("#embers");
  if (cv && !reduced) {
    const ctx = cv.getContext("2d"); let W = 0, H = 0, on = false; const dpr = Math.min(2, devicePixelRatio || 1);
    const P = [];
    const spawn = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: .6 + Math.random() * 2.2, vy: .35 + Math.random() * 1.1, vx: (Math.random() - .5) * .4, a: .25 + Math.random() * .75, ph: Math.random() * 6.28, life: 0 });
    const resize = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); P.length = 0; const n = Math.round(Math.min(110, W / 12)); for (let i = 0; i < n; i++) P.push(spawn(true)); };
    resize(); addEventListener("resize", resize);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) draw(); }).observe(cv);
    function draw() {
      if (!on) return;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < P.length; i++) {
        const p = P[i]; p.life++; p.ph += .03;
        p.y -= p.vy; p.x += p.vx + Math.sin(p.ph) * .35;
        const fade = Math.min(1, p.y / (H * .35)) * p.a * (.7 + .3 * Math.sin(p.life * .2));
        if (p.y < -10 || fade <= 0) { P[i] = spawn(false); continue; }
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(255,200,120,${fade})`); g.addColorStop(.35, `rgba(240,120,50,${fade * .6})`); g.addColorStop(1, "rgba(200,60,20,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(draw);
    }
  }

  /* ---------- tilt ---------- */
  if (fine && !reduced) {
    const targets = () => $$(".scard, .bar__pics figure, .opt, .shot--word");
    const bind = (el) => {
      if (el.dataset.tiltOn) return; el.dataset.tiltOn = "1"; el.setAttribute("data-tilt", "");
      const base = getComputedStyle(el).transform === "none" ? "" : getComputedStyle(el).transform;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `${base} perspective(900px) rotateY(${x * 9}deg) rotateX(${y * -9}deg) translateZ(0)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = base));
    };
    targets().forEach(bind);
    new MutationObserver(() => targets().forEach(bind)).observe($("#sigRail") || document.body, { childList: true });
  }

  /* ---------- menu peek (dish photo follows the cursor) ---------- */
  const peek = $("#peek");
  if (peek && fine && !reduced) {
    const pimg = peek.querySelector("img"); let px = 0, py = 0, tx = 0, ty = 0, showing = false;
    const markItems = () => {
      const CAT = B.catalog();
      $$("#mlist .mitem, #cuts .cut").forEach((li) => {
        const id = (li.querySelector("[data-add]") || {}).dataset?.add; const img = id && CAT[id] && CAT[id].img;
        if (img) { li.classList.add("has-img"); li.dataset.img = img; }
      });
    };
    markItems(); new MutationObserver(markItems).observe($("#mlist"), { childList: true });
    document.addEventListener("pointerover", (e) => {
      const li = e.target.closest("[data-img]");
      if (li) { if (pimg.getAttribute("src") !== "/" + li.dataset.img) pimg.src = "/" + li.dataset.img; peek.classList.add("on"); showing = true; }
      else if (showing) { peek.classList.remove("on"); showing = false; }
    });
    addEventListener("pointermove", (e) => { tx = e.clientX + 150; ty = e.clientY; }, { passive: true });
    const follow = () => { px += (tx - px) * .14; py += (ty - py) * .14; peek.style.left = px + "px"; peek.style.top = py + "px"; requestAnimationFrame(follow); };
    follow();
  }

  /* ---------- cursor ---------- */
  if (fine && !reduced) {
    const dot = $(".cur"), ring = $(".cur-ring");
    if (dot && ring) {
      root.classList.add("has-cursor");
      let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
      addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate3d(${x}px,${y}px,0)`; }, { passive: true });
      const ringLoop = () => { rx += (x - rx) * .18; ry += (y - ry) * .18; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(ringLoop); };
      ringLoop();
      document.addEventListener("pointerover", (e) => {
        const big = e.target.closest("[data-cursor]");
        const link = e.target.closest("a, button, select, input, label, summary");
        ring.classList.toggle("big", !!big); ring.textContent = big ? big.dataset.cursor : "";
        ring.classList.toggle("link", !big && !!link);
      });
      document.addEventListener("pointerleave", () => { dot.style.opacity = ring.style.opacity = "0"; });
      document.addEventListener("pointerenter", () => { dot.style.opacity = ring.style.opacity = ""; });
    }
  }
})();
