/* Caudilla — site runtime: rendering, carousel, cart, WhatsApp funnel, live hours, assistant UI + voice. */
(function () {
  "use strict";
  const B = window.CAUDILLA, CFG = window.CAUDILLA_CONFIG || {};
  const C = B.config, CAT = B.catalog();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  const money = (n) => `${C.currency} ${Number(n).toLocaleString("es-BO")}`;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const ss = { get(k, d) { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const waUrl = (text, num = C.whatsapp) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
  const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  /* ---------------- time / hours ---------------- */
  function nowLocal() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: C.timezone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    const h = Number(p.hour) % 24, m = Number(p.minute);
    return { wd, min: h * 60 + m, hhmm: `${String(h).padStart(2, "0")}:${p.minute}`, y: +p.year, mo: +p.month, d: +p.day };
  }
  const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  function status() {
    const n = nowLocal(), today = B.hours[n.wd] || [];
    for (const [o, c] of today) {
      if (n.min >= toMin(o) && n.min < toMin(c)) return { open: true, soon: toMin(c) - n.min <= 30, until: c, n };
    }
    const next = today.find(([o]) => toMin(o) > n.min);
    if (next) return { open: false, text: `Abrimos hoy a las ${next[0]}`, n };
    const tw = (n.wd + 1) % 7;
    return { open: false, text: `Volvemos ${tw === 0 ? "el domingo" : "mañana"} desde las ${B.hours[tw][0][0]}`, n };
  }
  function paintStatus() {
    const s = status();
    const label = s.open ? (s.soon ? `Abierto · cierra ${s.until}` : `Abierto ahora · hasta ${s.until}`) : s.text;
    const cls = s.open ? (s.soon ? "dot dot--soon" : "dot dot--on") : "dot";
    $$("[data-status-chip],[data-status-line]").forEach((el) => { el.querySelector(".dot").className = cls; el.lastElementChild.textContent = label; });
    const ck = $("[data-clock]");
    if (ck) { ck.querySelector(".dot").className = cls; ck.lastElementChild.innerHTML = `${esc(s.n.hhmm)} en Santa Cruz · <b>${esc(label)}</b>`; }
    $$("#hours li").forEach((li) => li.classList.toggle("today", li.dataset.days.split(",").map(Number).includes(s.n.wd)));
  }

  /* ---------------- nav / header ---------------- */
  const NAV = [["#signatures", "Signatures"], ["#parrilla", "Parrilla"], ["#carta", "Carta"], ["#bar", "Bar & vino"], ["#reservas", "Reservas"], ["#visita", "Ubicación"], ["#historia", "Historia"]];
  function renderNav() {
    const li = NAV.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join("") + `<li><button class="pill__ai" data-open-chat>Caudil·IA ✨</button></li>`;
    $$("[data-nav]").forEach((u) => (u.innerHTML = li));
    $("[data-nav-m]").innerHTML = li;
    const hs = B.hoursText.map(([d, h]) => `${d}: ${h}`).join(" · ");
    $$("[data-hours-short]").forEach((e) => (e.textContent = hs));
  }
  function setupHeader() {
    const hdr = $("#hdr"), tick = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tick")) || 44;
    const onScroll = () => hdr.classList.toggle("solid", scrollY > tick());
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const mnav = $("#mnav"), burger = $("#burger");
    const setM = (on) => { mnav.classList.toggle("open", on); mnav.inert = !on; burger.setAttribute("aria-expanded", on); document.body.style.overflow = on ? "hidden" : ""; if (on) $("#mnavClose").focus(); };
    burger.addEventListener("click", () => setM(true));
    $("#mnavClose").addEventListener("click", () => { setM(false); burger.focus(); });
    mnav.addEventListener("click", (e) => { if (e.target.closest("a,button[data-open-chat]")) setM(false); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && mnav.classList.contains("open")) setM(false); });
  }

  /* ---------------- ticker ---------------- */
  function renderTicker() {
    const star = `<svg aria-hidden="true"><use href="#i-star"/></svg>`;
    const sf = CAT["steak-fries"], tab = CAT["tablita-caudilla"];
    const items = [
      `Steak & Fries · <b>${money(sf.price)}</b> · escogé tu salsa`,
      `Reservas & pickup · <b>+591 622 44716</b>`,
      `Tablita Caudilla · corte del día & asado de tira · <b>${money(tab.price)}</b>`,
      `Shaken or stirred? <b>Olive or twist?</b>`,
      `Nuevo concepto de <b>El Arriero</b> · desde 1989`,
    ].map((t) => `<span class="ticker__item">${t}${star}</span>`).join("");
    $("#ticker").innerHTML = items + items.replace(/<span class="ticker__item">/g, '<span class="ticker__item" aria-hidden="true">');
  }

  /* ---------------- hero carousel ---------------- */
  function renderHero() {
    const slides = B.banners.map((b, i) => {
      const it = b.ref ? CAT[b.ref] : null;
      const price = it ? it.price : b.from;
      const cta = it ? `<button class="btn btn--accent btn--lg" data-add="${esc(it.id)}">Pedir para llevar</button><a class="btn btn--ghost btn--lg" href="#reservas" data-goto-funnel>Reservar mesa</a>`
        : b.cat ? `<a class="btn btn--accent btn--lg" href="#carta" data-tab="${esc(b.cat)}">Ver taquitos</a><a class="btn btn--ghost btn--lg" href="#reservas" data-goto-funnel>Reservar mesa</a>`
        : `<a class="btn btn--accent btn--lg" href="#reservas" data-goto-funnel>Reservar mi mesa</a><a class="btn btn--ghost btn--lg" data-reserve-link target="_blank" rel="noopener">Reserva online ↗</a>`;
      const lock = price != null ? `<div class="lockup">${b.from ? `<span class="lockup__from">desde</span>` : ""}<span class="lockup__cur">Bs</span><span class="lockup__num">${price}</span><span class="lockup__desc">${esc(b.line)}</span></div>` : `<p class="lockup__desc" style="font-size:1.15rem;margin:0 0 30px">${esc(b.line)}</p>`;
      const sticker = i === 0 ? `<div class="sticker" aria-hidden="true"><div class="sticker__disc"></div><svg class="sticker__ring" viewBox="0 0 132 132"><defs><path id="cp" d="M66 66m-50 0a50 50 0 1 1 100 0a50 50 0 1 1-100 0"/></defs><text><textPath href="#cp">El Arriero · Desde 1989 · the Caudilla way ·</textPath></text></svg><div class="sticker__mid"><span><b>1989</b><small>EST.</small></span></div></div>` : "";
      return `<article class="slide${i === 0 ? " is-active" : ""}" data-tone="${b.tone}" aria-roledescription="slide" aria-label="${i + 1} de ${B.banners.length}: ${esc(b.title.join(" "))}" ${i ? "inert" : ""} style="--sbg:${b.bg}${b.mpos ? `;--mpos:${b.mpos}` : ""}">
        <div class="slide__bg"><img src="${b.img}" alt="" width="40" height="60" ${i ? 'loading="lazy"' : ""}></div>
        <div class="slide__photo" data-parallax><picture>${b.mimg ? `<source media="(max-width: 860px)" srcset="${b.mimg}">` : ""}<img src="${b.img}" alt="${esc(it ? it.name : b.title.join(" "))}" width="1200" height="1800" style="object-position:${b.pos}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></picture></div>
        <div class="slide__shade"></div><div class="grain"></div>
        <div class="wrap slide__in">
          <div class="slide__copy">
            <span class="kicker">${esc(b.kicker)}</span>
            <h2 class="slide__title" aria-label="${esc(b.title.join(" "))}">${b.title.map((t) => { let k = 0; return `<span aria-hidden="true">${t.split(" ").map((w) => `<em class="w">${[...w].map((ch) => `<i style="--d:${k++}">${esc(ch)}</i>`).join("")}</em>`).join(`<i style="--d:${k++}">&nbsp;</i>`)}</span>`; }).join("")}</h2>
            ${lock}
            <div class="ctas">${cta}</div>
          </div>
          <div class="slide__media">${sticker}<span class="slide__no" aria-hidden="true">0${i + 1}<small>/0${B.banners.length}</small></span></div>
        </div></article>`;
    }).join("");
    $("#slides").innerHTML = slides;
    $("#dots").innerHTML = B.banners.map((b, i) => `<button role="tab" aria-selected="${i === 0}" aria-label="${esc(b.title.join(" "))}"></button>`).join("");
    const S = $$(".slide"), D = $$("#dots button"), hero = $(".hero");
    let cur = 0, timer = null, hovering = false, focused = false, visible = true;
    const go = (i) => {
      i = (i + S.length) % S.length; if (i === cur) return;
      S[cur].classList.remove("is-active"); S[cur].inert = true; D[cur].setAttribute("aria-selected", "false");
      cur = i; S[cur].classList.add("is-active"); S[cur].inert = false; D[cur].setAttribute("aria-selected", "true");
      $("#hdr").classList.toggle("on-light", S[cur].dataset.tone === "light");
    };
    const play = () => { stop(); if (!reduced && !hovering && !focused && visible && !document.hidden) { timer = setInterval(() => go(cur + 1), 6500); hero.classList.remove("paused"); } };
    const stop = () => { clearInterval(timer); hero.classList.add("paused"); };
    D.forEach((d, i) => { d.addEventListener("click", () => { go(i); play(); }); d.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { go(cur + 1); D[cur].focus(); } if (e.key === "ArrowLeft") { go(cur - 1); D[cur].focus(); } }); });
    hero.addEventListener("mouseenter", () => { hovering = true; stop(); });
    hero.addEventListener("mouseleave", () => { hovering = false; play(); });
    hero.addEventListener("focusin", () => { focused = true; stop(); });
    hero.addEventListener("focusout", () => { focused = false; play(); });
    document.addEventListener("visibilitychange", play);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }, { threshold: .2 }).observe(hero);
    let x0 = null;
    hero.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    hero.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) { go(cur + (dx < 0 ? 1 : -1)); play(); } x0 = null; });
    play();
    try { if (sessionStorage.getItem("qrHidden")) $("#qrcard").remove(); } catch {}
    $("#qrX")?.addEventListener("click", () => { $("#qrcard").remove(); try { sessionStorage.setItem("qrHidden", "1"); } catch {} });
  }

  /* ---------------- signatures ---------------- */
  function renderSignatures() {
    // 5:4 photo window above the text; pos = which part of the photo stays in frame
    const photo = (src, alt, pos) => `<div class="scard__ph"><img src="/${src.replace(/^\//, "")}" alt="${esc(alt)}" width="640" height="512" loading="lazy" decoding="async"${pos ? ` style="object-position:${pos}"` : ""}></div>`;
    const cards = B.featured.map((f) => {
      const it = CAT[f.ref]; const img = f.img || it.img;
      return `<article class="scard${img ? " scard--photo" : " scard--type"}">
        ${img ? photo(img, it.name, f.pos) : `<img class="scard__horse" src="/assets/brand/horse-copper.png" alt="" width="579" height="404" loading="lazy">`}
        <span class="scard__tag">${esc(f.tag)}</span>
        <p class="scard__q">“${esc(f.quote)}”</p>
        <h3 class="scard__n">${esc(it.name)}</h3>
        <p style="margin:0 0 14px;font-size:.88rem;opacity:.75">${esc(it.desc)}</p>
        <div class="scard__row"><span class="price">${money(it.price)}</span><button class="plus" data-add="${esc(it.id)}" aria-label="Agregar ${esc(it.name)}"><svg><use href="#i-plus"/></svg></button></div>
      </article>`;
    });
    // add the Ensalada Palermo & Kale photo cards (real photos of real items)
    for (const id of ["ensalada-palermo", "ensalada-kale"]) {
      const it = CAT[id];
      cards.push(`<article class="scard scard--photo">${photo(it.img, it.name, "50% 55%")}<span class="scard__tag">${esc(it.catName)}</span><h3 class="scard__n">${esc(it.name)}</h3><p style="margin:0 0 14px;font-size:.88rem;opacity:.75">${esc(it.desc || "Carnes a la parrilla.")}</p><div class="scard__row"><span class="price">${money(it.price)}</span><button class="plus" data-add="${esc(it.id)}" aria-label="Agregar ${esc(it.name)}"><svg><use href="#i-plus"/></svg></button></div></article>`);
    }
    const rail = $("#sigRail"); rail.innerHTML = cards.join("");
    const [prev, next] = $$("[data-rail]");
    const upd = () => { prev.disabled = rail.scrollLeft < 10; next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 10; };
    $$("[data-rail]").forEach((b) => b.addEventListener("click", () => rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * .8, behavior: "smooth" })));
    rail.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
  }

  /* ---------------- parrilla ---------------- */
  function renderGrill() {
    const carnes = B.menu.find((c) => c.id === "carnes").items;
    $("#cuts").innerHTML = carnes.map((it) => `<li class="cut"><span class="cut__n">${esc(it.name)}${it.desc ? `<em>${esc(it.desc)}</em>` : ""}</span><span class="cut__dots"></span><span class="price">${money(it.price)}</span><button data-add="${esc(it.id)}" aria-label="Agregar ${esc(it.name)}"><svg><use href="#i-plus"/></svg></button></li>`).join("");
    const sides = B.menu.find((c) => c.id === "acompanar").items;
    $("#sides").innerHTML = sides.map((it) => `<button class="chip" data-add="${esc(it.id)}">${esc(it.name)} <span class="price">${it.price}</span></button>`).join("");
  }

  /* ---------------- menu ---------------- */
  let curTab = "compartir", expanded = false;
  function renderMenu() {
    $("#tabs").innerHTML = B.menu.map((c) => `<button class="tab" role="tab" data-cat="${c.id}" aria-selected="${c.id === curTab}">${esc(c.name)}</button>`).join("");
    const cat = B.menu.find((c) => c.id === curTab);
    const list = $("#mlist");
    list.innerHTML = cat.items.map((it) => `<li class="mitem">
      <span class="mitem__n">${esc(it.name)}${it.hot ? '<span class="tagb tagb--new">Favorito</span>' : ""}${it.veg ? '<span class="tagb tagb--veg">Sin carne</span>' : ""}${it.spicy ? '<span class="tagb tagb--hot">Picante</span>' : ""}</span>
      ${it.desc ? `<p class="mitem__d">${esc(it.desc)}</p>` : ""}
      <span class="price">${money(it.price)}</span>
      <button class="plus" data-add="${esc(it.id)}" aria-label="Agregar ${esc(it.name)}"><svg><use href="#i-plus"/></svg></button></li>`).join("");
    list.classList.toggle("clip", !expanded && cat.items.length > 6);
    const mb = $("#moreBtn"); mb.classList.toggle("show", !expanded && cat.items.length > 6); mb.textContent = `Ver los ${cat.items.length} ↓`;
  }
  function setupMenu() {
    $("#tabs").addEventListener("click", (e) => { const t = e.target.closest("[data-cat]"); if (!t) return; curTab = t.dataset.cat; expanded = false; renderMenu(); });
    $("#tabs").addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const ids = B.menu.map((c) => c.id); let i = ids.indexOf(curTab) + (e.key === "ArrowRight" ? 1 : -1);
      curTab = ids[(i + ids.length) % ids.length]; renderMenu(); $(`[data-cat="${curTab}"]`).focus();
    });
    $("#moreBtn").addEventListener("click", () => { expanded = true; renderMenu(); });
    document.addEventListener("click", (e) => { const t = e.target.closest("[data-tab]"); if (!t) return; curTab = t.dataset.tab; expanded = false; renderMenu(); });
    renderMenu();
  }

  /* ---------------- cart ---------------- */
  let cart = ls.get("caudilla.cart", {});
  for (const k of Object.keys(cart)) if (!CAT[k]) delete cart[k];
  const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = () => Object.entries(cart).reduce((a, [k, q]) => a + CAT[k].price * q, 0);
  function setCart(next, silent) {
    cart = {}; for (const [k, q] of Object.entries(next || {})) if (CAT[k] && q > 0) cart[k] = Math.min(50, Math.round(q));
    ls.set("caudilla.cart", cart); paintCart(!silent);
  }
  function addToCart(id, q = 1) {
    if (!CAT[id]) return;
    setCart({ ...cart, [id]: (cart[id] || 0) + q });
    toast(`<b>+1</b> ${esc(CAT[id].name)} agregado`);
  }
  function paintCart(bump) {
    const n = cartCount();
    $$("[data-count]").forEach((b) => { b.hidden = !n; b.textContent = n; if (bump) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } });
    const body = $("#cartBody");
    body.innerHTML = n ? Object.entries(cart).map(([k, q]) => `<div class="line"><span class="line__n">${esc(CAT[k].name)}</span><span class="price">${money(CAT[k].price * q)}</span>
      <div class="qty"><button data-q="${k}" data-d="-1" aria-label="Quitar uno">−</button><span>${q}</span><button data-q="${k}" data-d="1" aria-label="Agregar uno">+</button></div></div>`).join("")
      : `<div class="empty"><img src="/assets/brand/horse-sage.png" width="579" height="404" alt=""><p>Tu pedido está vacío.<br>Explorá la carta y tocá <b>+</b>.</p><a class="btn btn--outline btn--sm" href="#carta" data-close-cart>Ver la carta</a></div>`;
    $("#cartTotal").textContent = money(cartTotal());
    $("#cartGo").disabled = !n;
    const mc = $("#mbarCart"); mc.classList.toggle("show", !!n); mc.setAttribute("aria-label", n ? `Tu pedido: ${n} · ${money(cartTotal())}` : "Tu pedido"); $("#mbarN").textContent = n || "";
    if (fstate.step === 2) renderStep2(); updatePreview();
  }
  const drawer = $("#drawer"), scrim = $("#scrim");
  let lastFocus = null;
  function openCart() { lastFocus = document.activeElement; drawer.classList.add("on"); drawer.inert = false; scrim.classList.add("on"); $("[data-close-cart]", drawer).focus(); mbarVis(); }
  function closeCart() { drawer.classList.remove("on"); drawer.inert = true; scrim.classList.remove("on"); lastFocus?.focus?.(); mbarVis(); }
  function setupCart() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-add]"); if (a) { e.preventDefault(); addToCart(a.dataset.add); return; }
      if (e.target.closest("[data-open-cart]")) { openCart(); return; }
      if (e.target.closest("[data-close-cart]")) { closeCart(); return; }
      const q = e.target.closest("[data-q]"); if (q) { const k = q.dataset.q; setCart({ ...cart, [k]: (cart[k] || 0) + Number(q.dataset.d) }, true); }
    });
    scrim.addEventListener("click", closeCart);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("on")) closeCart(); });
    $("#cartGo").addEventListener("click", () => { closeCart(); startFunnel("pickup", 2); });
    paintCart(false);
  }

  /* ---------------- toast ---------------- */
  let tt;
  function toast(html) { const t = $("#toast"); t.innerHTML = html; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2400); }

  /* ---------------- WhatsApp funnel ---------------- */
  const fstate = { step: 1, intent: null, guests: 2, occasion: "", topic: "", date: "", time: "" };
  const INTENT = { reserva: "Reservar mesa", pickup: "Pickup", evento: "Evento o grupo", consulta: "Consulta" };
  function dateOptions() {
    const n = nowLocal(); const out = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(Date.UTC(n.y, n.mo - 1, n.d + i, 12));
      const wd = d.getUTCDay(), iso = d.toISOString().slice(0, 10);
      const label = i === 0 ? "Hoy" : i === 1 ? "Mañana" : `${DAYS[wd][0].toUpperCase() + DAYS[wd].slice(1)} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
      out.push({ iso, wd, label, today: i === 0 });
    }
    return out;
  }
  function timeOptions(wd, today, intent) {
    const n = nowLocal(); const out = [];
    if (intent === "pickup" && today && status().open) out.push({ v: "asap", l: "Lo antes posible" });
    for (const [o, c] of B.hours[wd]) {
      for (let m = toMin(o) + (intent === "pickup" ? 30 : 0); m <= toMin(c) - (intent === "pickup" ? 15 : 60); m += 30) {
        if (today && m < n.min + 30) continue;
        const v = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; out.push({ v, l: v });
      }
    }
    return out;
  }
  function fillDates() {
    const ds = dateOptions().filter((d) => d.today ? timeOptions(d.wd, true, fstate.intent).length : true);
    $("#fDate").innerHTML = ds.map((d) => `<option value="${d.iso}" data-wd="${d.wd}" data-today="${d.today}">${d.label}</option>`).join("");
    if (fstate.date && ds.some((d) => d.iso === fstate.date)) $("#fDate").value = fstate.date;
    fillTimes();
  }
  function fillTimes() {
    const o = $("#fDate").selectedOptions[0]; if (!o) return;
    const ts = timeOptions(+o.dataset.wd, o.dataset.today === "true", fstate.intent);
    $("#fTime").innerHTML = ts.map((t) => `<option value="${t.v}">${t.l}</option>`).join("") || `<option value="">Sin horarios ese día</option>`;
    if (fstate.time && ts.some((t) => t.v === fstate.time)) $("#fTime").value = fstate.time;
    fstate.date = $("#fDate").value; fstate.time = $("#fTime").value; updatePreview();
  }
  function renderStep2() {
    const box = $("[data-s2]"), title = $("[data-s2-title]"); const it = fstate.intent;
    if (it === "pickup") {
      title.textContent = "Armá tu pedido";
      const lines = Object.entries(cart);
      box.innerHTML = `<div class="fcart">${lines.length ? lines.map(([k, q]) => `<div class="fcart__row"><span>${q} × ${esc(CAT[k].name)}</span><span>${money(CAT[k].price * q)}</span></div>`).join("") + `<div class="fcart__row fcart__tot"><span>Total</span><span class="price">${money(cartTotal())}</span></div>` : `<p style="margin:0;opacity:.7">Todavía no agregaste nada. Elegí abajo o desde la carta.</p>`}</div>
        <label class="flabel" for="miniQ">Buscar en la carta</label><input class="field" id="miniQ" placeholder="Ej: ojo de bife, papa frita, crème brûlée">
        <div class="mini" id="mini"></div>`;
      const paint = (q = "") => { const qq = q.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, ""); $("#mini").innerHTML = Object.values(CAT).filter((x) => !qq || x.name.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(qq)).slice(0, 40).map((x) => `<div class="mini__row"><span>${esc(x.name)}</span><span class="price">${x.price}</span><button type="button" data-add="${x.id}" aria-label="Agregar ${esc(x.name)}">+</button></div>`).join(""); };
      paint(); $("#miniQ").addEventListener("input", (e) => paint(e.target.value));
    } else if (it === "reserva" || it === "evento") {
      title.textContent = it === "reserva" ? "Tu mesa" : "Tu evento";
      const g = it === "reserva" ? [1, 2, 3, 4, 5, 6, 8] : [8, 10, 12, 15, 20, 30];
      if (!g.includes(fstate.guests)) fstate.guests = g[1];
      const occ = ["Cena", "Almuerzo", "Cumpleaños", "Aniversario", "Negocios", "Celebración"];
      box.innerHTML = `<p class="flabel">¿Cuántos son?</p><div class="chips" data-guests>${g.map((n) => `<button type="button" class="chip" aria-pressed="${n === fstate.guests}" data-g="${n}">${n}${n === g[g.length - 1] ? "+" : ""} ${n === 1 ? "persona" : "personas"}</button>`).join("")}</div>
        <p class="flabel" style="margin-top:20px">Ocasión</p><div class="chips" data-occ>${occ.map((o) => `<button type="button" class="chip" aria-pressed="${o === fstate.occasion}" data-o="${o}">${o}</button>`).join("")}</div>
        ${cartCount() ? `<p style="margin-top:18px;opacity:.75;font-size:.9rem">También vamos a mencionar lo que elegiste de la carta (${cartCount()} ítems).</p>` : ""}`;
      box.querySelector("[data-guests]").addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (!b) return; fstate.guests = +b.dataset.g; renderStep2(); updatePreview(); });
      box.querySelector("[data-occ]").addEventListener("click", (e) => { const b = e.target.closest("[data-o]"); if (!b) return; fstate.occasion = fstate.occasion === b.dataset.o ? "" : b.dataset.o; renderStep2(); updatePreview(); });
    } else {
      title.textContent = "Tu consulta";
      const topics = ["Carta de vinos", "Horarios", "Menú y precios", "Alergias", "Eventos", "Otro"];
      box.innerHTML = `<div class="chips" data-topic>${topics.map((t) => `<button type="button" class="chip" aria-pressed="${t === fstate.topic}" data-t="${t}">${t}</button>`).join("")}</div>
        <p style="margin-top:20px;opacity:.8">¿Preferís una respuesta al toque? <button type="button" class="btn btn--sm btn--cream" data-open-chat>Preguntale a Caudil·IA ✨</button></p>`;
      box.querySelector("[data-topic]").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (!b) return; fstate.topic = b.dataset.t; renderStep2(); updatePreview(); });
    }
  }
  function normPhone(v) { const d = String(v || "").replace(/\D/g, "").replace(/^591/, ""); return /^[67]\d{7}$/.test(d) ? d : null; }
  function buildMessage() {
    const name = $("#fName").value.trim(), phone = normPhone($("#fPhone").value);
    const dOpt = $("#fDate").selectedOptions[0], when = fstate.time === "asap" ? "lo antes posible" : `${dOpt ? dOpt.textContent : ""} a las ${fstate.time || "—"}`;
    const L = [`Hola Caudilla 🍸🐎`, ``, `*${INTENT[fstate.intent] || "Consulta"}*`];
    if (fstate.intent === "reserva" || fstate.intent === "evento") { L.push(`👥 ${fstate.guests} personas`); if (fstate.occasion) L.push(`✨ ${fstate.occasion}`); L.push(`📅 ${when}`); }
    if (fstate.intent === "pickup") L.push(`🕐 Retiro: ${when}`);
    if (fstate.intent === "consulta" && fstate.topic) L.push(`Tema: ${fstate.topic}`);
    const lines = Object.entries(cart);
    if (lines.length && fstate.intent === "pickup") { L.push("", "*Pedido*"); for (const [k, q] of lines) L.push(`• ${q} × ${CAT[k].name} — ${money(CAT[k].price * q)}`); L.push(`*Total: ${money(cartTotal())}*`); }
    L.push("");
    if (name) L.push(`A nombre de: ${name}`);
    if (phone) L.push(`WhatsApp: +591 ${phone}`);
    const note = $("#fNote").value.trim(); if (note) L.push(`Nota: ${note}`);
    return L.join("\n");
  }
  function updatePreview() { const p = $("#waPreview"); if (p) p.innerHTML = esc(buildMessage()) + "<time>ahora</time>"; }
  function validStep(s) {
    const msg = $("#fmsg"); msg.textContent = "";
    if (s === 1 && !fstate.intent) { msg.textContent = "Elegí una opción para seguir."; return false; }
    if (s === 2 && fstate.intent === "pickup" && !cartCount()) { msg.textContent = "Agregá al menos un plato a tu pedido."; return false; }
    if (s === 3) {
      if (!$("#fName").value.trim()) { msg.textContent = "¿A nombre de quién?"; $("#fName").focus(); return false; }
      if (!normPhone($("#fPhone").value)) { msg.textContent = "Tu WhatsApp boliviano: 8 dígitos, empieza con 6 o 7."; $("#fPhone").focus(); return false; }
      if (fstate.intent !== "consulta" && !fstate.time) { msg.textContent = "Elegí un día con horarios disponibles."; return false; }
    }
    return true;
  }
  function showStep(n) {
    fstate.step = n;
    $$(".fstep").forEach((s) => s.classList.toggle("on", +s.dataset.step === n));
    $$(".steps li").forEach((li, i) => li.classList.toggle("done", i < n));
    $("#fBack").hidden = n === 1; $("#fNext").hidden = n === 1;
    $("#fNext").textContent = n === 4 ? "Enviar por WhatsApp →" : "Siguiente →";
    $("#fNext").classList.toggle("btn--wa", n === 4);
    if (n === 2) renderStep2();
    if (n === 3) fillDates();
    if (n === 4) $("[data-review]").innerHTML = `<div class="fcart" style="white-space:pre-wrap;font-size:.95rem">${esc(buildMessage())}</div>`;
    updatePreview();
  }
  function startFunnel(intent, step) {
    if (intent) { fstate.intent = intent; $$(".opt").forEach((o) => o.setAttribute("aria-pressed", o.dataset.intent === intent)); }
    showStep(step || 1);
    $("#reservas").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
  function setupFunnel() {
    $$(".opt").forEach((o) => o.addEventListener("click", () => { fstate.intent = o.dataset.intent; $$(".opt").forEach((x) => x.setAttribute("aria-pressed", x === o)); showStep(2); }));
    $("#fBack").addEventListener("click", () => showStep(Math.max(1, fstate.step - 1)));
    $("#fNext").addEventListener("click", () => {
      if (!validStep(fstate.step)) return;
      if (fstate.step < 4) { showStep(fstate.step + (fstate.step === 2 || fstate.intent !== "consulta" ? 1 : 1)); return; }
      const text = buildMessage();
      saveMyOrder();
      window.open(waUrl(text), "_blank", "noopener");
      $("[data-review]").innerHTML = `<div class="success"><img src="/assets/brand/horse-copper.png" width="120" height="84" alt="" style="margin:0 auto"><h3>¡Listo, te esperamos!</h3><p>Se abrió WhatsApp con tu mensaje. El equipo de Caudilla te confirma por ahí.</p><a class="btn btn--wa" href="${esc(waUrl(text))}" target="_blank" rel="noopener">Abrir WhatsApp de nuevo</a></div>`;
      $("#fNext").hidden = true;
    });
    ["#fName", "#fPhone", "#fNote"].forEach((s) => $(s).addEventListener("input", updatePreview));
    $("#fDate").addEventListener("change", () => { fstate.time = ""; fillTimes(); });
    $("#fTime").addEventListener("change", () => { fstate.time = $("#fTime").value; updatePreview(); });
    document.addEventListener("click", (e) => { const g = e.target.closest("[data-goto-funnel]"); if (g) { e.preventDefault(); startFunnel(null, 1); } });
    // order box
    let obSvc = "reserva";
    $$("#orderbox [data-svc]").forEach((b) => b.addEventListener("click", () => { obSvc = b.dataset.svc; $$("#orderbox [data-svc]").forEach((x) => x.setAttribute("aria-pressed", x === b)); fillOb(); }));
    const fillOb = () => { fstate.intent = obSvc; const ds = dateOptions().slice(0, 7).filter((d) => !d.today || timeOptions(d.wd, true, obSvc).length); $("#obWhen").innerHTML = ds.map((d) => `<option value="${d.iso}">${d.label}</option>`).join(""); };
    fillOb();
    $("#orderbox").addEventListener("submit", (e) => { e.preventDefault(); fstate.date = $("#obWhen").value; startFunnel(obSvc, 2); });
    showStep(1);
  }
  function saveMyOrder() {
    const h = ls.get("caudilla.myorders", []);
    h.unshift({ at: Date.now(), service: fstate.intent, cart: { ...cart } });
    ls.set("caudilla.myorders", h.slice(0, 3));
  }

  /* ---------------- visit / story / feed / footer ---------------- */
  function renderRest() {
    const dayMap = [[1, 2, 3], [4, 5, 6], [0]];
    $("#hours").innerHTML = B.hoursText.map(([d, h], i) => `<li data-days="${dayMap[i].join(",")}"><span>${esc(d)}</span><b>${esc(h)}</b></li>`).join("");
    const st = B.story;
    $("#story").innerHTML = `<p class="eyebrow" style="color:var(--mustard)">${esc(st.eyebrow)}</p><h2 class="display" id="stT">${esc(st.title.replace("El Arriero", ""))}<span class="hl">El Arriero</span></h2>${st.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}<ol class="timeline">${st.timeline.map((t) => `<li><b>${esc(t.year)}</b><span>${esc(t.text)}</span></li>`).join("")}</ol><p style="margin-top:30px"><a class="btn btn--ghost" href="${C.parentInstagram}" target="_blank" rel="noopener">Conocé @elarriero.bo ↗</a></p>`;
    const feedEl = $("#feed"); if (feedEl) feedEl.innerHTML = B.gallery.map((g) => `<a href="${g.url}" target="_blank" rel="noopener" aria-label="${esc(g.alt)} (Instagram)"><img src="${g.img}" alt="${esc(g.alt)}" width="900" height="1125" loading="lazy"></a>`).join("");
    $("#quotes").innerHTML = B.posts.map((p) => `<a class="igpost" href="${p.url}" target="_blank" rel="noopener" aria-label="${esc(p.caption)} (Instagram)"><img src="/${p.img.replace(/^\//, "")}" alt="" width="640" height="640" loading="lazy" decoding="async"><span>“${esc(p.caption)}”<small>Ver en Instagram ↗</small></span></a>`).join("");
    const groups = [
      ["Carta", B.menu.map((c) => [`#carta`, c.name, c.id])],
      ["Reservas", [["#reservas", "Reservar mesa"], [C.reservations, "Reserva online ↗"], ["#reservas", "Pickup"], ["#reservas", "Eventos"]]],
      ["Visitanos", [["#visita", "Horario"], [C.maps, "Cómo llegar ↗"], ["tel:+59162244716", "+591 622 44716"], [`mailto:${C.email}`, C.email]]],
      ["Caudilla", [["#historia", "Historia"], ["#bar", "Bar & vino"], [C.instagram, "Instagram ↗"], [C.facebook, "Facebook ↗"]]],
    ];
    $("#fgroups").innerHTML = groups.map(([t, ls2]) => `<details><summary>${esc(t)}</summary><ul>${ls2.map(([h, l, tab]) => `<li><a href="${esc(h)}"${tab ? ` data-tab="${tab}"` : ""}${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ""}>${esc(l)}</a></li>`).join("")}</ul></details>`).join("");
    const ds = $$("#fgroups details");
    ds.forEach((d) => d.addEventListener("toggle", () => { if (d.open && innerWidth > 860) ds.forEach((o) => o !== d && (o.open = false)); }));
    document.addEventListener("click", (e) => { if (!e.target.closest("#fgroups") && innerWidth > 860) ds.forEach((d) => (d.open = false)); });
    $$("[data-year]").forEach((e) => (e.textContent = new Date().getFullYear()));
    $$("[data-reserve-link]").forEach((a) => (a.href = C.reservations));
    $("#mbarWa").href = waUrl("Hola Caudilla 🐎 Quiero reservar una mesa.");
    $$("[data-maps]").forEach((a) => (a.href = C.maps));
    $$("[data-wa]").forEach((a) => (a.href = waUrl("Hola Caudilla 🍸🐎")));
    $$("[data-wa-wine]").forEach((a) => (a.href = waUrl("Hola Caudilla 🍸🐎 ¿Me pasan la carta de vinos?")));
  }

  /* ---------------- reveal + mobile bar ---------------- */
  function setupReveal() {
    if (reduced || !("IntersectionObserver" in window)) { $$(".reveal").forEach((r) => r.classList.add("in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
    $$(".reveal").forEach((r) => io.observe(r));
  }
  const vis = { hero: true, funnel: false, foot: false };
  function mbarVis() {
    const chatOn = $("#chat").classList.contains("on"), cartOn = drawer.classList.contains("on");
    $("#mbar").classList.toggle("hide", vis.hero || vis.funnel || vis.foot || chatOn || cartOn);
    $("#aifab").classList.toggle("hide", vis.foot || vis.funnel || vis.ob || chatOn);
    $("#toast").classList.toggle("lift", chatOn);
  }
  function setupMbar() {
    const watch = (el, key) => new IntersectionObserver(([e]) => { vis[key] = e.isIntersecting; mbarVis(); }, { threshold: 0.05 }).observe(el);
    watch($(".hero"), "hero"); watch($("#reservas"), "funnel"); watch($("#orderbox"), "ob"); watch($("footer"), "foot");
  }

  /* =================================================================
     Assistant: Caudil·IA
     ================================================================= */
  const chat = $("#chat"), log = $("#chatLog");
  let history = ss.get("caudilla.chat", []); // [{role, content}]
  let state = ss.get("caudilla.state", null);
  let busy = false;
  function chatState() {
    const s = state || { cart: {}, order: {}, stage: "browsing", upsold: false, history: [] };
    s.cart = { ...cart }; s.history = ls.get("caudilla.myorders", []).slice(0, 3);
    return s;
  }
  function openChat() {
    chat.classList.add("on"); chat.inert = false; mbarVis();
    if (!log.children.length) bootChat();
    setTimeout(() => $("#chatInput").focus(), 200);
  }
  function closeChat() { chat.classList.remove("on"); chat.inert = true; stopVoice(); mbarVis(); }
  function md(t) {
    const e = esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<b>$1</b>");
    const blocks = e.split(/\n{2,}/).map((b) => {
      const ls2 = b.split("\n");
      if (ls2.every((l) => /^\s*[-•]\s/.test(l))) return `<ul>${ls2.map((l) => `<li>${l.replace(/^\s*[-•]\s/, "")}</li>`).join("")}</ul>`;
      return `<p>${ls2.join("<br>")}</p>`;
    });
    return blocks.join("");
  }
  function addMsg(role, text) { const d = document.createElement("div"); d.className = `msg msg--${role === "user" ? "me" : "bot"}`; d.innerHTML = md(text); log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function addEl(html) { const d = document.createElement("div"); d.innerHTML = html; const el = d.firstElementChild; log.appendChild(el); log.scrollTop = log.scrollHeight; return el; }
  function chips(opts) {
    const el = addEl(`<div class="qr">${opts.map((o) => `<button type="button">${esc(o)}</button>`).join("")}</div>`);
    el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; el.remove(); send(b.textContent); });
  }
  function bootChat() {
    if (history.length) { history.slice(-20).forEach((m) => addMsg(m.role, m.content)); return; }
    const hi = ["¡Hola! Soy Caudil·IA 🐎 Te ayudo a reservar, armar un pickup o elegir tu corte.", "Bienvenido a Caudilla 🍸 ¿Mesa para hoy, pickup o una consulta?"];
    addMsg("bot", hi[Math.floor(Math.random() * hi.length)]);
    const opts = ["Quiero reservar", "Quiero pedir pickup", "¿Qué cortes tienen?", "Opciones sin carne"];
    if (ls.get("caudilla.myorders", []).some((o) => Object.keys(o.cart || {}).length)) opts.unshift("🐎 Lo de siempre");
    chips(opts);
  }
  const ALLOWED_URL = (u) => typeof u === "string" && (u.startsWith("https://wa.me/") || u === C.reservations || u.startsWith("https://maps.app.goo.gl/"));
  function cartCard(c) {
    const ent = Object.entries(c || {}).filter(([k]) => CAT[k]);
    if (!ent.length) return `<div class="ccard"><h4>Tu pedido</h4><div class="row">Vacío</div></div>`;
    const tot = ent.reduce((a, [k, q]) => a + CAT[k].price * q, 0);
    return `<div class="ccard"><h4>Tu pedido</h4>${ent.map(([k, q]) => `<div class="row"><span>${q} × ${esc(CAT[k].name)}</span><span>${money(CAT[k].price * q)}</span></div>`).join("")}<div class="row tot"><span>Total</span><span>${money(tot)}</span></div></div>`;
  }
  async function send(text) {
    text = String(text || "").trim(); if (!text || busy) return;
    busy = true; setMic("thinking");
    addMsg("user", text); history.push({ role: "user", content: text });
    const typing = addEl(`<div class="msg msg--bot typing" aria-label="Escribiendo"><i></i><i></i><i></i></div>`);
    let bubble = null, acc = "", full = "", cartEl = null;
    try {
      const res = await fetch(CFG.aiEndpoint || "/api/caudilia", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-16), state: chatState(), channel: voice.active ? "voice" : "text" }) });
      if (!res.ok || !res.body) throw Object.assign(new Error("http"), { status: res.status });
      const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue;
          let ev; try { ev = JSON.parse(line); } catch { continue; }
          typing.remove();
          if (ev.type === "text") { if (!bubble) bubble = addMsg("bot", ""); acc += ev.text; bubble.innerHTML = md(acc); log.scrollTop = log.scrollHeight; }
          else if (ev.type === "cart") {
            setCart(ev.cart, false);
            const html = cartCard(ev.cart);
            if (cartEl && cartEl.isConnected) { const t = document.createElement("div"); t.innerHTML = html; const nn = t.firstElementChild; cartEl.replaceWith(nn); cartEl = nn; }
            else cartEl = addEl(html);
            if (acc) { full += acc + "\n\n"; acc = ""; bubble = null; }
          }
          else if (ev.type === "options") chips(ev.options || []);
          else if (ev.type === "readback") { const s = ev.summary || {}; addEl(`<div class="ccard"><h4>Revisá tu ${s.service === "pickup" ? "pedido" : "reserva"}</h4>${(s.lines || []).map((l) => `<div class="row"><span>${esc(l)}</span></div>`).join("")}${s.total ? `<div class="row tot"><span>Total</span><span>${money(s.total)}</span></div>` : ""}</div>`); chips(["Sí, confirmar", "Cambiar algo"]); }
          else if (ev.type === "order" && ALLOWED_URL(ev.url)) { addEl(`<div class="ccard ccard--ok"><h4>${esc(ev.title || "¡Listo!")}</h4><div class="row">Tocá para enviarlo al equipo de Caudilla.</div><a class="btn btn--wa btn--block" href="${esc(ev.url)}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>`); if (ev.entry) { const h = ls.get("caudilla.myorders", []); h.unshift(ev.entry); ls.set("caudilla.myorders", h.slice(0, 3)); } }
          else if (ev.type === "handoff" && ALLOWED_URL(ev.url)) addEl(`<div><a class="btn btn--wa btn--sm" href="${esc(ev.url)}" target="_blank" rel="noopener">Hablar con una persona</a></div>`);
          else if (ev.type === "link" && ALLOWED_URL(ev.url)) addEl(`<div><a class="btn btn--sm" href="${esc(ev.url)}" target="_blank" rel="noopener">${esc(ev.label || "Abrir")}</a></div>`);
          else if (ev.type === "state") { state = ev.state; ss.set("caudilla.state", state); }
          else if (ev.type === "error") throw Object.assign(new Error("ev"), { status: ev.kind === "not_configured" ? 503 : 500 });
        }
      }
      typing.remove();
      full = (full + acc).trim();
      if (full) history.push({ role: "assistant", content: full });
      ss.set("caudilla.chat", history.slice(-20));
      if (voice.active && full) speak(full); else setMic("idle");
    } catch (err) {
      typing.remove(); history.pop(); ss.set("caudilla.chat", history.slice(-20));
      const s = err.status;
      const m = [503, 404, 501, 405].includes(s) ? "Estoy terminando de prepararme 🛠️ Mientras tanto, reservá por WhatsApp o mirá la carta."
        : s === 429 ? "Muchas preguntas seguidas 🙈 Esperá un minuto y seguimos."
        : "Se cortó la conexión. Probá de nuevo en un momento.";
      addEl(`<div class="msg msg--bot"><p>${m}</p><p><a href="#carta">Ver la carta</a> · <a href="#reservas">Reservar en 4 pasos</a></p></div>`);
      setMic("idle");
    } finally { busy = false; }
  }
  function setupChat() {
    document.addEventListener("click", (e) => { if (e.target.closest("[data-open-chat]")) { e.preventDefault(); openChat(); } });
    $("#chatClose").addEventListener("click", closeChat);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && chat.classList.contains("on")) closeChat(); });
    $("#chatForm").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#chatInput"); const v = i.value; i.value = ""; send(v); });
    log.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (a) closeChat(); });
    setupVoice();
  }

  /* ---------------- voice (Web Speech API) ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voice = { active: false, rec: null, lock: null };
  function setMic(st) {
    const b = $("#micBtn"); if (!b) return; b.dataset.state = st;
    $("#vstatus").textContent = { idle: "Tocá el micrófono y hablá", listening: "Escuchando…", thinking: "Pensando…", speaking: "Hablando… tocá para interrumpir" }[st];
  }
  function cleanSpeech(t) { return t.replace(/https?:\S+/g, "").replace(/[*_#>`]/g, "").replace(/\p{Extended_Pictographic}/gu, "").replace(/Bs\.?\s?(\d+)/g, "$1 bolivianos").replace(/\s+/g, " ").trim(); }
  function speak(t) {
    if (!("speechSynthesis" in window)) { setMic("idle"); return; }
    const u = new SpeechSynthesisUtterance(cleanSpeech(t)); u.lang = "es-BO";
    const vs = speechSynthesis.getVoices(); u.voice = vs.find((v) => v.lang === "es-BO") || vs.find((v) => /^es-(419|US|MX|AR)/.test(v.lang)) || vs.find((v) => v.lang.startsWith("es")) || null;
    u.onend = () => { setMic("idle"); if ($("#handsfree").checked && voice.active && chat.classList.contains("on")) listen(); };
    setMic("speaking"); speechSynthesis.speak(u);
  }
  async function listen() {
    if (!SR) return;
    try { if ("wakeLock" in navigator && !voice.lock) voice.lock = await navigator.wakeLock.request("screen"); } catch {}
    const r = new SR(); voice.rec = r; voice.active = true;
    r.lang = "es-BO"; r.interimResults = true; r.maxAlternatives = 1;
    let final = "";
    r.onresult = (e) => { let t = ""; for (const res of e.results) { t += res[0].transcript; if (res.isFinal) final = t; } $("#chatInput").value = t; };
    r.onerror = (e) => { setMic("idle"); if (e.error === "not-allowed") addMsg("bot", "No tengo permiso para el micrófono. Escribime y seguimos 🙂"); };
    r.onend = () => { if (final.trim()) { $("#chatInput").value = ""; send(final); } else if ($("#micBtn").dataset.state === "listening") setMic("idle"); };
    setMic("listening"); r.start();
  }
  function stopVoice() { try { speechSynthesis.cancel(); } catch {} try { voice.rec?.abort(); } catch {} voice.active = false; voice.lock?.release?.(); voice.lock = null; setMic("idle"); }
  function setupVoice() {
    if (!SR) return;
    $("#micBtn").hidden = false; $("#vbar").hidden = false;
    $("#micBtn").addEventListener("click", () => {
      const st = $("#micBtn").dataset.state;
      if (st === "speaking") { speechSynthesis.cancel(); listen(); return; }
      if (st === "listening") { voice.rec?.stop(); return; }
      if (st === "idle") listen();
    });
  }

  /* ---------------- boot ---------------- */
  renderNav(); setupHeader(); renderTicker(); renderHero(); renderSignatures(); renderGrill(); setupMenu();
  renderRest(); setupFunnel(); setupCart(); setupReveal(); setupMbar(); setupChat();
  paintStatus(); setInterval(paintStatus, 60000);
})();
