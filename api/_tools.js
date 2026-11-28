/* Caudil·IA deterministic tools. The model proposes; this file validates and executes.
 * Every price, total, opening hour and order message is computed here from js/data.js. */
"use strict";
const crypto = require("crypto");
const B = require("../js/data.js");
const C = B.config;
const CAT = B.catalog();
const IDS = Object.keys(CAT);
const money = (n) => `${C.currency} ${n}`;
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/* ---------- text helpers ---------- */
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ\s&]/g, " ").replace(/\s+/g, " ").trim();
const words = (s) => norm(s).split(" ").filter(Boolean);

// local / English / slang → menu words. Multi-word keys consume their words.
const SYNONYMS = {
  "ribeye": "ojo bife", "rib eye": "ojo bife", "bife ancho": "ojo bife",
  "strip": "bife chorizo", "new york": "bife chorizo", "sirloin": "bife chorizo",
  "skirt": "entrana", "skirt steak": "entrana",
  "short ribs": "asado tira", "costilla": "asado tira", "costillas": "asado tira", "tira": "asado tira",
  "picanha": "picana", "rump": "picana",
  "tenderloin": "filet", "lomo": "filet", "filete": "filet", "fillet": "filet",
  "marrow": "tuetano", "bone marrow": "tuetano", "sweetbreads": "mollejas",
  "steak": "steak", "bistec": "steak",
  "fries": "papa frita", "french fries": "papa frita", "papas fritas": "papa frita", "papas": "papa", "chips": "papa frita",
  "mashed": "pure", "pure de papas": "pure",
  "burger": "hamburguesa", "hamburgesa": "hamburguesa", "hamburguer": "hamburguesa",
  "chicken": "pollo", "salmon": "salmon", "fish": "trucha salmon", "pescado": "trucha salmon",
  "dessert": "postres", "postre": "postres", "dulce": "postres",
  "salad": "ensalada", "ensaladas": "ensalada",
  "taco": "taquitos", "tacos": "taquitos", "taquito": "taquitos",
  "sandwich": "sando", "sanduche": "sando", "sandwiche": "sando",
  "sausage": "chorizo", "blood sausage": "morcilla", "avocado": "palta", "aguacate": "palta",
  "cheese": "queso", "provoleta": "provolone",
  "rice": "arroz", "cassava": "yuca", "mandioca": "yuca",
  "cauliflower": "coliflor", "eggplant": "berenjena",
  "milanga": "milanesa", "milanesas": "milanesa", "schnitzel": "milanesa",
  "fried chicken": "kfc", "pollo frito": "kfc", "korean": "kfc",
  "corte": "carnes", "cortes": "carnes", "carne": "carnes", "parrilla": "carnes", "asado": "asado",
  "entrada": "compartir", "entradas": "compartir", "picar": "compartir", "starters": "compartir", "appetizer": "compartir",
  "guarnicion": "acompanar", "guarniciones": "acompanar", "sides": "acompanar", "side": "acompanar", "acompanamiento": "acompanar", "acompanamientos": "acompanar",
};
const VEG_WORDS = ["vegetariano", "vegetariana", "veggie", "vegetarian", "vegano", "vegan"];
const STOP = new Set(["de", "la", "el", "los", "las", "un", "una", "con", "y", "a", "al", "en", "para", "quiero", "me", "tienen", "hay", "que", "algo", "dame", "por", "favor", "the", "a", "some", "i", "want", "do", "you", "have"]);
const CAT_WORDS = { carnes: "carnes", compartir: "compartir", ensalada: "ensaladas", acompanar: "acompanar", postres: "postres", comfort: "comfort" };
const KIND_RANK = { main: 0, starter: 1, salad: 2, side: 3, dessert: 4 };

function expandQuery(q) {
  let w = words(q), out = [], exclude = [], veg = false, spicy = false;
  for (let i = 0; i < w.length; i++) {
    const two = w[i] + " " + (w[i + 1] || ""), three = two + " " + (w[i + 2] || "");
    if ((w[i] === "sin" || w[i] === "without" || w[i] === "no") && w[i + 1]) {
      const nx = w[i + 1] === "carne" || w[i + 1] === "meat" ? null : w[i + 1];
      if (!nx) veg = true; else exclude.push(SYNONYMS[nx] || nx);
      i++; continue;
    }
    if (VEG_WORDS.includes(w[i])) { veg = true; continue; }
    if (w[i] === "picante" || w[i] === "spicy" || w[i] === "picoso") { spicy = true; continue; }
    if (SYNONYMS[three.trim()] && w[i + 2]) { out.push(...SYNONYMS[three.trim()].split(" ")); i += 2; continue; }
    if (SYNONYMS[two.trim()] && w[i + 1]) { out.push(...SYNONYMS[two.trim()].split(" ")); i += 1; continue; }
    if (SYNONYMS[w[i]]) { out.push(...SYNONYMS[w[i]].split(" ")); continue; }
    if (!STOP.has(w[i])) out.push(w[i]);
  }
  return { terms: [...new Set(out)], exclude: exclude.flatMap((e) => e.split(" ")), veg, spicy };
}
const hasPrefix = (hay, t) => words(hay).some((w) => w.startsWith(t));

function search(query, limit = 8) {
  const { terms, exclude, veg, spicy } = expandQuery(query);
  const scored = [];
  for (const it of Object.values(CAT)) {
    if (veg && !it.veg) continue;
    if (spicy && !it.spicy) continue;
    const hay = `${it.name} ${it.desc}`;
    if (exclude.some((x) => hasPrefix(hay, x))) continue;
    let s = 0;
    for (const t of terms) {
      if (CAT_WORDS[t] && CAT_WORDS[t] === it.cat) s += 2;
      else if (CAT_WORDS[t] === "ensaladas" && it.cat === "ensaladas") s += 2;
      if (hasPrefix(it.name, t)) s += 3; else if (hasPrefix(it.desc, t)) s += 1;
    }
    if (!terms.length && (veg || spicy)) s = 1;
    if (s > 0) scored.push({ it, s });
  }
  scored.sort((a, b) => b.s - a.s || KIND_RANK[a.it.kind] - KIND_RANK[b.it.kind] || a.it.price - b.it.price);
  return scored.slice(0, limit).map(({ it }) => it);
}
const pub = (it) => ({ id: it.id, name: it.name, price: it.price, category: it.catName, desc: it.desc || undefined, sin_carne: it.veg || undefined, picante: it.spicy || undefined, favorito: it.hot || undefined });

function resolveItem(ref) {
  if (!ref) return { error: "Falta el plato." };
  const r = String(ref).trim();
  if (CAT[r]) return { item: CAT[r] };
  const n = norm(r);
  const exact = Object.values(CAT).find((x) => norm(x.name) === n);
  if (exact) return { item: exact };
  const res = search(r, 6);
  if (res.length === 1) return { item: res[0] };
  if (res.length > 1) {
    // a clearly better match (all query terms in the name) wins
    const { terms } = expandQuery(r);
    const full = res.filter((x) => terms.length && terms.every((t) => hasPrefix(x.name, t)));
    if (full.length === 1) return { item: full[0] };
    return { ambiguous: res.slice(0, 4).map(pub) };
  }
  return { error: `No encontré "${r}" en la carta.` };
}

/* ---------- time ---------- */
function localNow(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: C.timezone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" }).formatToParts(date).map((x) => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  const h = Number(p.hour) % 24, m = Number(p.minute);
  return { wd, min: h * 60 + m, hhmm: `${String(h).padStart(2, "0")}:${p.minute}`, iso: `${p.year}-${p.month}-${p.day}` };
}
const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const wdOf = (iso) => new Date(iso + "T12:00:00Z").getUTCDay();
function addDays(iso, n) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function hoursStatus(now) {
  const today = B.hours[now.wd] || [];
  for (const [o, c] of today) if (now.min >= toMin(o) && now.min < toMin(c)) return { open: true, closing_soon: toMin(c) - now.min <= 30, until: c };
  const next = today.find(([o]) => toMin(o) > now.min);
  if (next) return { open: false, opens: `hoy a las ${next[0]}` };
  const tw = (now.wd + 1) % 7;
  return { open: false, opens: `${tw === 0 ? "el domingo" : "mañana"} desde las ${B.hours[tw][0][0]}` };
}
function parseDate(v, now) {
  if (!v) return null;
  const s = norm(v);
  if (s === "hoy" || s === "today") return now.iso;
  if (s === "manana" || s === "tomorrow") return addDays(now.iso, 1);
  if (s === "pasado manana") return addDays(now.iso, 2);
  const di = DAYS.map(norm).indexOf(s.replace(/^el /, "").replace(/^este /, ""));
  if (di >= 0) { let d = (di - now.wd + 7) % 7; return addDays(now.iso, d); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = s.match(/^(\d{1,2}) (\d{1,2})$/) || String(v).match(/^(\d{1,2})\/(\d{1,2})$/);
  if (m) { const y = Number(now.iso.slice(0, 4)); let iso = `${y}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`; if (iso < now.iso) iso = `${y + 1}${iso.slice(4)}`; return iso; }
  return null;
}
function parseTime(v) {
  if (!v) return null;
  const s = norm(v);
  if (["asap", "ya", "ahora", "lo antes posible", "cuanto antes"].includes(s)) return "asap";
  const m = String(v).trim().toLowerCase().match(/^(\d{1,2})(?:[:h.](\d{2}))?\s*(am|pm|hrs|hs)?$/);
  if (!m) return null;
  let h = Number(m[1]); const mi = Number(m[2] || 0);
  if (m[3] === "pm" && h < 12) h += 12;
  if (h > 23 || mi > 59) return null;
  return hhmm(h * 60 + mi);
}
function slotOk(iso, time, service, now) {
  const wd = wdOf(iso), svcs = B.hours[wd] || [];
  if (iso < now.iso) return "Esa fecha ya pasó.";
  if (iso > addDays(now.iso, 60)) return "Solo tomamos reservas hasta 60 días adelante.";
  if (time === "asap") {
    if (service !== "pickup") return "Para reservar necesito una hora concreta.";
    if (iso !== now.iso) return "\"Lo antes posible\" solo vale para hoy.";
    const st = hoursStatus(now); return st.open ? null : `Ahora estamos cerrados; abrimos ${st.opens}.`;
  }
  const t = toMin(time);
  if (iso === now.iso && t < now.min + 20) return "Esa hora ya pasó o está muy encima; elegí al menos 20 minutos más tarde.";
  const lastBuffer = service === "pickup" ? 15 : 60;
  const ok = svcs.some(([o, c]) => t >= toMin(o) && t <= toMin(c) - lastBuffer);
  if (!ok) return `El ${DAYS[wd]} atendemos ${svcs.map(([o, c]) => `${o}–${c}`).join(" y ")}${service === "pickup" ? "" : " (la última reserva, una hora antes del cierre)"}.`;
  return null;
}
const normPhone = (v) => { const d = String(v || "").replace(/\D/g, "").replace(/^591/, ""); return /^[67]\d{7}$/.test(d) ? d : null; };

/* ---------- state ---------- */
function freshState() { return { cart: {}, prevCart: null, order: {}, stage: "browsing", token: null, upsold: false, history: [] }; }
function sanitizeState(s) {
  const out = freshState();
  if (!s || typeof s !== "object") return out;
  if (s.cart && typeof s.cart === "object") {
    let n = 0;
    for (const [k, q] of Object.entries(s.cart)) { if (CAT[k] && Number.isFinite(+q) && +q > 0 && n < 30) { out.cart[k] = Math.min(50, Math.max(1, Math.round(+q))); n++; } }
  }
  if (s.prevCart && typeof s.prevCart === "object") { out.prevCart = {}; for (const [k, q] of Object.entries(s.prevCart)) if (CAT[k] && +q > 0) out.prevCart[k] = Math.min(50, Math.round(+q)); }
  const o = s.order || {};
  if (o.service === "reserva" || o.service === "pickup") out.order.service = o.service;
  if (typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date)) out.order.date = o.date;
  if (o.time === "asap" || (typeof o.time === "string" && /^\d{2}:\d{2}$/.test(o.time))) out.order.time = o.time;
  if (Number.isInteger(o.guests) && o.guests >= 1 && o.guests <= 60) out.order.guests = o.guests;
  for (const k of ["name", "occasion", "notes"]) if (typeof o[k] === "string") out.order[k] = o[k].slice(0, 120);
  if (normPhone(o.phone)) out.order.phone = normPhone(o.phone);
  if (["browsing", "awaiting_confirmation", "placed"].includes(s.stage)) out.stage = s.stage;
  if (typeof s.token === "string" && /^[a-f0-9]{16}$/.test(s.token)) out.token = s.token;
  out.upsold = !!s.upsold;
  if (typeof s.lastCode === "string" && /^CD-[A-Z0-9]{5}$/.test(s.lastCode)) out.lastCode = s.lastCode;
  if (Array.isArray(s.history)) {
    out.history = s.history.slice(0, 3).map((h) => {
      const c = {}; for (const [k, q] of Object.entries((h && h.cart) || {})) if (CAT[k] && +q > 0) c[k] = Math.min(50, Math.round(+q));
      return { at: Number(h && h.at) || 0, service: h && (h.service === "pickup" || h.service === "reserva") ? h.service : undefined, cart: c };
    });
  }
  if (out.stage !== "browsing" && !out.token) out.stage = "browsing";
  return out;
}
const cartTotal = (cart) => Object.entries(cart).reduce((a, [k, q]) => a + CAT[k].price * q, 0);
const cartView = (cart) => ({ lines: Object.entries(cart).map(([k, q]) => ({ id: k, name: CAT[k].name, qty: q, unit: CAT[k].price, line_total: CAT[k].price * q })), total: cartTotal(cart), currency: C.currency });
const tokenOf = (st) => crypto.createHash("sha256").update(JSON.stringify([Object.entries(st.cart).sort(), Object.entries(st.order).sort()])).digest("hex").slice(0, 16);
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const codeOf = (tok) => "CD-" + [0, 2, 4, 6, 8].map((i) => ALPHA[parseInt(tok.slice(i, i + 2), 16) % ALPHA.length]).join("");
const waUrl = (text, num = C.whatsapp) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
function dateLabel(iso, now) {
  if (iso === now.iso) return "hoy";
  if (iso === addDays(now.iso, 1)) return "mañana";
  const [y, m, d] = iso.split("-").map(Number); return `${DAYS[wdOf(iso)]} ${d}/${m}`;
}

/* ---------- tool schemas (provider-neutral JSON Schema) ---------- */
const S = (props, req = []) => ({ type: "object", properties: props, required: req, additionalProperties: false });
const TOOLS = [
  { name: "search_menu", description: "Busca platos en la carta de Caudilla por nombre, ingrediente, tipo o corte (entiende sinónimos: ribeye→ojo de bife, short ribs→asado de tira, sin carne, picante, postre…).", input_schema: S({ query: { type: "string" } }, ["query"]) },
  { name: "get_item_details", description: "Precio, categoría y descripción de un plato. Siempre incluye el aviso de alérgenos.", input_schema: S({ item: { type: "string", description: "id o nombre" } }, ["item"]) },
  { name: "get_recommendations", description: "Favoritos de la casa (signatures) y cortes de la parrilla. Usalo para '¿qué me recomendás?' o '¿qué cortes tienen?'.", input_schema: S({ kind: { type: "string", enum: ["signatures", "cortes", "para_compartir", "postres"] } }) },
  { name: "get_hours", description: "Horario, si está abierto ahora, dirección, teléfono y link de reservas.", input_schema: S({}) },
  { name: "cart_add", description: "Agrega platos al pedido para llevar (SOLO pickup; las reservas de mesa no llevan platos). Devuelve opciones si el nombre es ambiguo.", input_schema: S({ items: { type: "array", items: S({ item: { type: "string" }, qty: { type: "integer", minimum: 1, maximum: 50 } }, ["item"]), minItems: 1, maxItems: 15 } }, ["items"]) },
  { name: "cart_remove", description: "Quita un plato del pedido.", input_schema: S({ item: { type: "string" } }, ["item"]) },
  { name: "cart_set_qty", description: "Cambia la cantidad de un plato (0 lo quita).", input_schema: S({ item: { type: "string" }, qty: { type: "integer", minimum: 0, maximum: 50 } }, ["item", "qty"]) },
  { name: "cart_clear", description: "Vacía el pedido.", input_schema: S({}) },
  { name: "cart_view", description: "Muestra el pedido actual con el total calculado.", input_schema: S({}) },
  { name: "cart_undo", description: "Deshace el último cambio del pedido.", input_schema: S({}) },
  { name: "suggest_pairing", description: "Una sola sugerencia por conversación: un acompañamiento para el corte o un postre. Nunca otro plato principal.", input_schema: S({}) },
  { name: "get_my_orders", description: "Últimos pedidos/reservas de este dispositivo ('lo de siempre').", input_schema: S({}) },
  { name: "reorder", description: "Carga un pedido anterior en el carrito.", input_schema: S({ index: { type: "integer", minimum: 0, maximum: 2 } }, ["index"]) },
  { name: "set_order_details", description: "Guarda los datos de la reserva o pickup y valida contra el horario. Devuelve lo que falta. service: 'reserva' (mesa) o 'pickup'. date: 'hoy', 'mañana', día de la semana o YYYY-MM-DD. time: 'HH:MM' o 'asap' (solo pickup hoy).", input_schema: S({ service: { type: "string", enum: ["reserva", "pickup"] }, date: { type: "string" }, time: { type: "string" }, guests: { type: "integer", minimum: 1, maximum: 60 }, occasion: { type: "string" }, name: { type: "string" }, phone: { type: "string" }, notes: { type: "string" } }) },
  { name: "prepare_order", description: "Verifica que todo esté completo y arma el resumen para que el cliente confirme. Después de esto TERMINÁ el turno y esperá el sí.", input_schema: S({}) },
  { name: "place_order", description: "Envía la reserva/pedido SOLO después de un sí explícito del cliente al resumen.", input_schema: S({ token: { type: "string" } }, ["token"]) },
  { name: "handoff_to_human", description: "Botón de WhatsApp para hablar con el equipo (quejas, reembolsos, eventos grandes, alergias severas, o tras 2 intentos fallidos).", input_schema: S({ reason: { type: "string" }, summary: { type: "string" } }, ["reason"]) },
  { name: "show_options", description: "Muestra 2 a 4 botones de respuesta rápida.", input_schema: S({ options: { type: "array", items: { type: "string", maxLength: 40 }, minItems: 2, maxItems: 4 } }, ["options"]) },
  { name: "log_miss", description: "Registra algo que el cliente pidió y no encontraste.", input_schema: S({ text: { type: "string" }, reason: { type: "string" } }, ["text"]) },
];

/* ---------- session ---------- */
function createSession(rawState, opts = {}) {
  const st = sanitizeState(rawState);
  const now = localNow(opts.now || new Date());
  const events = [];
  const emitCart = () => events.push({ type: "cart", cart: { ...st.cart } });
  const snapshot = () => { st.prevCart = { ...st.cart }; };
  const invalidate = () => { if (st.stage === "awaiting_confirmation") { st.stage = "browsing"; st.token = null; } };
  const changeCart = (fn) => { if (st.stage === "placed") { st.stage = "browsing"; st.token = null; } snapshot(); fn(); invalidate(); emitCart(); };

  function missing() {
    const o = st.order, m = [];
    if (!o.service) m.push("service (reserva o pickup)");
    if (!o.date) m.push("date");
    if (!o.time) m.push("time");
    if (o.service === "reserva" && !o.guests) m.push("guests");
    if (!o.name) m.push("name");
    if (!o.phone) m.push("phone (WhatsApp, 8 dígitos)");
    if (o.service === "pickup" && !Object.keys(st.cart).length) m.push("platos en el pedido");
    return m;
  }
  // Reservations are table-only (the waiter takes the order); dishes only travel with a pickup.
  const orderCart = () => (st.order.service === "pickup" ? st.cart : {});
  function buildMessage(code) {
    const o = st.order, L = [`Hola Caudilla 🍸🐎`, ``, `*${o.service === "pickup" ? "Pickup" : "Reservar mesa"}* · ${code}`];
    const when = o.time === "asap" ? "lo antes posible" : `${dateLabel(o.date, now)} (${o.date}) a las ${o.time}`;
    if (o.service === "reserva") { L.push(`👥 ${o.guests} personas`); if (o.occasion) L.push(`✨ ${o.occasion}`); L.push(`📅 ${when}`); }
    else L.push(`🕐 Retiro: ${when}`);
    const lines = Object.entries(orderCart());
    if (lines.length) { L.push("", "*Pedido*"); for (const [k, q] of lines) L.push(`• ${q} × ${CAT[k].name} — ${money(CAT[k].price * q)}`); L.push(`*Total: ${money(cartTotal(st.cart))}*`); }
    L.push("", `A nombre de: ${o.name}`, `WhatsApp: +591 ${o.phone}`);
    if (o.notes) L.push(`Nota: ${o.notes}`);
    L.push("", "(Enviado desde Caudil·IA)");
    return L.join("\n");
  }

  const H = {
    search_menu({ query }) {
      const r = search(query);
      if (!r.length) { console.log(JSON.stringify({ evt: "caudilia_miss", text: String(query).slice(0, 120), reason: "search_empty" })); return { results: [], note: "Sin resultados. No inventes platos; ofrecé ver la carta o categorías." }; }
      return { results: r.map(pub) };
    },
    get_item_details({ item }) {
      const r = resolveItem(item); if (!r.item) return r;
      const it = r.item;
      return { ...pub(it), allergens: "No tenemos información de alérgenos publicada; consultá con el equipo de Caudilla antes de pedir.", note: it.cat === "carnes" ? "Los cortes se piden al punto de tu preferencia." : undefined };
    },
    get_recommendations({ kind } = {}) {
      if (kind === "cortes") return { cortes: B.menu.find((c) => c.id === "carnes").items.map((i) => pub(CAT[i.id])) };
      if (kind === "para_compartir") return { para_compartir: B.menu.find((c) => c.id === "compartir").items.map((i) => pub(CAT[i.id])) };
      if (kind === "postres") return { postres: B.menu.find((c) => c.id === "postres").items.map((i) => pub(CAT[i.id])) };
      return { signatures: B.featured.map((f) => ({ ...pub(CAT[f.ref]), como_lo_dice_caudilla: f.quote })), tip: "Para la parrilla: asado de tira, ojo de bife o la Tablita Caudilla (corte del día & asado de tira)." };
    },
    get_hours() {
      return { now: now.hhmm, today: DAYS[now.wd], status: hoursStatus(now), hours: B.hoursText.map(([d, h]) => `${d}: ${h}`), address: `${C.address}, ${C.area}, ${C.city}`, phone: "+591 622 44716", reservations_online: "disponible (botón)", maps: "disponible (botón)" };
    },
    cart_add({ items }) {
      const added = [], issues = [];
      const plan = [];
      for (const x of (items || []).slice(0, 15)) {
        const r = resolveItem(x.item);
        if (r.item) plan.push([r.item.id, Math.min(50, Math.max(1, Math.round(x.qty || 1)))]);
        else issues.push({ item: x.item, ...(r.ambiguous ? { options: r.ambiguous } : { error: r.error }) });
      }
      if (plan.length) changeCart(() => { for (const [id, q] of plan) { if (!st.cart[id] && Object.keys(st.cart).length >= 30) { issues.push({ item: CAT[id].name, error: "Máximo 30 líneas." }); continue; } st.cart[id] = Math.min(50, (st.cart[id] || 0) + q); added.push({ name: CAT[id].name, qty: q }); } });
      return { added, issues: issues.length ? issues : undefined, cart: cartView(st.cart) };
    },
    cart_remove({ item }) {
      const r = resolveItem(item); if (!r.item) return r;
      if (!st.cart[r.item.id]) return { error: `${r.item.name} no está en el pedido.`, cart: cartView(st.cart) };
      changeCart(() => delete st.cart[r.item.id]); return { removed: r.item.name, cart: cartView(st.cart) };
    },
    cart_set_qty({ item, qty }) {
      const r = resolveItem(item); if (!r.item) return r;
      const q = Math.min(50, Math.max(0, Math.round(qty)));
      changeCart(() => { if (q === 0) delete st.cart[r.item.id]; else st.cart[r.item.id] = q; }); return { cart: cartView(st.cart) };
    },
    cart_clear() { changeCart(() => { st.cart = {}; }); return { cart: cartView(st.cart) }; },
    cart_view() { return { cart: cartView(st.cart) }; },
    cart_undo() {
      if (!st.prevCart) return { error: "No hay nada para deshacer.", cart: cartView(st.cart) };
      const prev = st.prevCart; st.prevCart = null; st.cart = { ...prev }; invalidate(); emitCart(); return { undone: true, cart: cartView(st.cart) };
    },
    suggest_pairing() {
      if (st.upsold) return { suggestion: null, note: "Ya sugeriste algo en esta conversación." };
      const ids = Object.keys(st.cart);
      const hasCut = ids.some((k) => CAT[k].cat === "carnes"), hasSide = ids.some((k) => CAT[k].cat === "acompanar"), hasDessert = ids.some((k) => CAT[k].cat === "postres");
      let s = null;
      if (hasCut && !hasSide) s = { type: "acompañamiento", options: ["pure-rustico", "papa-provenzal", "papa-frita"].map((k) => pub(CAT[k])) };
      else if (ids.length && !hasDessert) s = { type: "postre", options: ["flan-arriero", "creme-brulee", "cheesecake-vasco"].map((k) => pub(CAT[k])) };
      if (s) st.upsold = true;
      return { suggestion: s };
    },
    get_my_orders() {
      return { orders: st.history.map((h, i) => ({ index: i, service: h.service, when: h.at ? new Date(h.at).toISOString().slice(0, 10) : undefined, cart: cartView(h.cart) })) };
    },
    reorder({ index }) {
      const h = st.history[index]; if (!h || !Object.keys(h.cart).length) return { error: "No encontré ese pedido." };
      changeCart(() => { st.cart = { ...h.cart }; });
      if (h.service) st.order.service = h.service;
      return { loaded: true, cart: cartView(st.cart) };
    },
    set_order_details(args = {}) {
      const errors = [];
      const o = { ...st.order };
      if (args.service) o.service = args.service === "pickup" ? "pickup" : "reserva";
      if (args.date != null) { const d = parseDate(args.date, now); if (d) o.date = d; else errors.push(`No entendí la fecha "${args.date}".`); }
      if (args.time != null) { const t = parseTime(args.time); if (t) o.time = t; else errors.push(`No entendí la hora "${args.time}" (usá HH:MM).`); }
      if (o.time === "asap" && !o.date) o.date = now.iso;
      if (args.guests != null) { const g = Math.round(args.guests); if (g >= 1 && g <= 60) o.guests = g; else errors.push("Cantidad de personas inválida."); }
      if (args.phone != null) { const p = normPhone(args.phone); if (p) o.phone = p; else errors.push("El WhatsApp debe ser boliviano: 8 dígitos que empiecen con 6 o 7."); }
      for (const k of ["name", "occasion", "notes"]) if (typeof args[k] === "string" && args[k].trim()) o[k] = args[k].trim().slice(0, 120);
      if (o.date && o.time) { const e = slotOk(o.date, o.time, o.service || "reserva", now); if (e) { errors.push(e); delete o.time; } }
      st.order = o; invalidate();
      const big = o.service === "reserva" && o.guests > 12;
      return { saved: { ...o, date_label: o.date ? dateLabel(o.date, now) : undefined }, errors: errors.length ? errors : undefined, missing: missing(), note: big ? "Grupo grande: ofrecé coordinar con el equipo por WhatsApp (handoff_to_human)." : undefined };
    },
    prepare_order() {
      const m = missing(); if (m.length) return { ready: false, missing: m };
      const e = slotOk(st.order.date, st.order.time, st.order.service, now); if (e) { delete st.order.time; return { ready: false, error: e, missing: missing() }; }
      st.token = tokenOf(st); st.stage = "awaiting_confirmation";
      const o = st.order;
      const lines = [o.service === "pickup" ? "Pickup en Green Tower" : `Mesa para ${o.guests}${o.occasion ? ` · ${o.occasion}` : ""}`,
        o.time === "asap" ? "Lo antes posible" : `${dateLabel(o.date, now)} a las ${o.time}`,
        ...Object.entries(orderCart()).map(([k, q]) => `${q} × ${CAT[k].name} — ${money(CAT[k].price * q)}`),
        `${o.name} · +591 ${o.phone}`];
      const total = Object.keys(orderCart()).length ? cartTotal(st.cart) : 0;
      events.push({ type: "readback", summary: { service: o.service, lines, total } });
      return { ready: true, token: st.token, readback_shown: true, instruction: "El resumen ya se muestra como tarjeta con botones. Preguntá si confirma y TERMINÁ el turno. No digas 'confirmado'." };
    },
    place_order({ token }, guard = {}) {
      if (!guard.allowed) return { error: "Todavía no: necesito un sí explícito del cliente al resumen." };
      if (st.stage === "placed" && st.token === token && st.lastCode) return { placed: true, duplicate: true, code: st.lastCode, note: "Ya estaba enviado; que toque el botón de WhatsApp." };
      if (st.stage !== "awaiting_confirmation" || !st.token || token !== st.token || tokenOf(st) !== token) return { error: "El pedido cambió desde el resumen. Volvé a preparar el resumen (prepare_order)." };
      const code = codeOf(token), text = buildMessage(code), url = waUrl(text);
      st.stage = "placed"; st.lastCode = code;
      const oc = orderCart(), total = Object.keys(oc).length ? cartTotal(oc) : 0;
      const entry = { at: opts.nowMs || Date.now(), service: st.order.service, cart: { ...oc }, code };
      events.push({ type: "order", url, title: st.order.service === "pickup" ? `Pedido ${code} listo` : `Reserva ${code} lista`, total, entry });
      return { placed: true, code, total, next: "Decile que toque el botón verde para enviarlo por WhatsApp; el equipo confirma por ahí." };
    },
    handoff_to_human({ reason, summary }) {
      const url = waUrl(`Hola Caudilla 🍸🐎\n${reason ? `Motivo: ${reason}\n` : ""}${summary ? `Detalle: ${summary}` : ""}`.trim());
      events.push({ type: "handoff", url, to: "Caudilla · Green Tower" });
      return { ok: true, note: "Botón de WhatsApp mostrado. No pegues el link." };
    },
    show_options({ options }) { events.push({ type: "options", options: (options || []).slice(0, 4).map((o) => String(o).slice(0, 40)) }); return { shown: true }; },
    log_miss({ text, reason }) { console.log(JSON.stringify({ evt: "caudilia_miss", text: String(text).slice(0, 200), reason: String(reason || "").slice(0, 100) })); return { logged: true }; },
  };

  return {
    state: st, events, now,
    run(name, input, guard) {
      const fn = H[name]; if (!fn) return { error: `Herramienta desconocida: ${name}` };
      try { return fn(input || {}, guard); } catch (e) { return { error: "Error interno de la herramienta." }; }
    },
    linkEvents() { return []; },
  };
}

function isYes(text) {
  const t = norm(text);
  if (!t || t.length > 60) return false;
  if (/\b(no|pero|cambi\w*|quit\w*|sac\w*|agreg\w*|suma\w*|espera\w*|mejor|wait|but|change|remove|add)\b/.test(t)) return false;
  return /\b(si|sii+|dale|ok|okay|okey|listo|confirm\w*|perfecto|de una|claro|va|vamos|correcto|exacto|yes|yep|sure|go ahead|hecho|enviar|envialo|mandalo|sip)\b/.test(t);
}

module.exports = { TOOLS, createSession, sanitizeState, freshState, isYes, search, expandQuery, resolveItem, localNow, parseTime, parseDate, codeOf, CAT };
