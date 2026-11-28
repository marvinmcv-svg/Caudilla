/* POST /api/caudilia — Caudil·IA agent loop. Streams NDJSON events to the browser.
 * The model proposes tool calls; api/_tools.js computes every price, total and hour. */
"use strict";
const { TOOLS, createSession, isYes } = require("./_tools.js");
const { STATIC, liveContext } = require("./_prompt.js");

const MAX_ROUNDS = 6;
const hits = new Map(); // best-effort per-IP rate limit (per warm instance)
function limited(ip) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 15;
}

function cleanMessages(raw) {
  const out = [];
  for (const m of (Array.isArray(raw) ? raw : []).slice(-16)) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
    const text = String(m.content || "").slice(0, 1200).trim();
    if (!text) continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n\n" + text;
    else out.push({ role: m.role, content: text });
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

module.exports = async function handler(req, res) {
  const startedAt = Date.now();
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method_not_allowed" }); }
  const provider = process.env.NVIDIA_API_KEY ? "nvidia" : process.env.ANTHROPIC_API_KEY ? "anthropic" : null;
  if (!provider) return res.status(503).json({ error: "not_configured" });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
  if (limited(ip)) return res.status(429).json({ error: "rate_limited" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const messages = cleanMessages(body.messages);
  if (!messages.length || messages[messages.length - 1].role !== "user") return res.status(400).json({ error: "bad_request" });
  const channel = body.channel === "voice" ? "voice" : "text";

  res.writeHead(200, { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
  const send = (ev) => res.write(JSON.stringify(ev) + "\n");

  const session = createSession(body.state);
  const st = session.state;
  const flush = () => { while (session.events.length) send(session.events.shift()); };

  // Guard 1: confirmation is enforced by the server, not the model.
  const tokenAtStart = st.stage === "awaiting_confirmation" ? st.token : null;
  const lastUser = messages[messages.length - 1].content;
  const saidYes = isYes(lastUser);
  let placedByServer = false;
  if (tokenAtStart && saidYes) {
    const r = session.run("place_order", { token: tokenAtStart }, { allowed: true });
    placedByServer = !!r.placed;
    flush();
  }

  let sentText = false, pendingBreak = false;
  const onText = (delta) => {
    if (pendingBreak) { send({ type: "text", text: "\n\n" }); pendingBreak = false; }
    sentText = true; send({ type: "text", text: delta });
  };
  // Runs the model's proposed tool calls through the deterministic tools (with the confirmation guard).
  const runTools = (uses) => uses.map((u) => {
    // Guard 2: model-initiated place_order only with an explicit yes to an unchanged readback.
    const allowed = u.name === "place_order" && !placedByServer && !!tokenAtStart && saidYes && st.token === tokenAtStart && u.input && u.input.token === tokenAtStart;
    return placedByServer && u.name === "place_order"
      ? { placed: true, duplicate: true, code: st.lastCode, note: "Ya enviado por el sistema." }
      : session.run(u.name, u.input, { allowed });
  });
  const systemLive = () => liveContext(session, { placedByServer }) + (channel === "voice" ? "\nCANAL: voz. Máximo ~20 palabras." : "");
  const endsSentence = (t) => /[.!?…)🍸🐎]$/.test(t.trim());

  try {
    if (provider === "nvidia") {
      const { streamChat, toOpenAITools } = require("./_nvidia.js");
      const tools = toOpenAITools(TOOLS);
      const convo = messages.map((m) => ({ role: m.role, content: m.content }));
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const out = await streamChat({
          messages: [{ role: "system", content: STATIC + "\n\n" + systemLive() }, ...convo],
          tools,
          maxTokens: channel === "voice" ? 4096 : 8192,
          onText,
          round,
          timeoutMs: 55000 - (Date.now() - startedAt), // stay under Vercel's 60 s limit
        });
        if (!out.toolCalls.length || out.finish === "length") break;
        convo.push({ role: "assistant", content: out.text || null, tool_calls: out.toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.rawArguments } })) });
        const results = runTools(out.toolCalls);
        flush();
        out.toolCalls.forEach((c, k) => convo.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(results[k]) }));
        pendingBreak = endsSentence(out.text);
      }
    } else {
      const Anthropic = require("@anthropic-ai/sdk");
      const client = new Anthropic();
      const model = channel === "voice" ? (process.env.CAUDILIA_VOICE_MODEL || "claude-haiku-5-5") : (process.env.CAUDILIA_MODEL || "claude-sonnet-5-5");
      const useFallback = /^claude-(sonnet-5-5|opus-5|fable-5)/.test(model);
      const tools = TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema }));
      const convo = messages.map((m) => ({ role: m.role, content: m.content }));

      for (let round = 0; round < MAX_ROUNDS; round++) {
        const params = {
          model,
          max_tokens: channel === "voice" ? 1024 : 2048,
          system: [
            { type: "text", text: STATIC, cache_control: { type: "ephemeral" } },
            { type: "text", text: systemLive() },
          ],
          tools,
          output_config: { effort: "low" },
          messages: convo,
        };
        if (useFallback) { params.betas = ["server-side-fallback-2026-07-01"]; params.fallbacks = "default"; }
        const stream = useFallback ? client.beta.messages.stream(params) : client.messages.stream(params);
        stream.on("text", onText);
        const msg = await stream.finalMessage();
        if (msg.stop_reason === "refusal") { if (!sentText) send({ type: "text", text: "Mejor lo vemos con el equipo de Caudilla 🐎" }); break; }
        const uses = msg.content.filter((b) => b.type === "tool_use");
        if (msg.stop_reason !== "tool_use" || !uses.length) break;
        if (msg.stop_reason === "max_tokens") break;

        convo.push({ role: "assistant", content: msg.content });
        const results = runTools(uses).map((out, k) => ({ type: "tool_result", tool_use_id: uses[k].id, content: JSON.stringify(out) }));
        flush();
        convo.push({ role: "user", content: results });
        // paragraph break between tool rounds only after a finished sentence
        const lastText = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
        pendingBreak = endsSentence(lastText);
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ evt: "caudilia_error", provider, status: err && err.status, msg: String(err && err.message).slice(0, 200) }));
    flush();
    send({ type: "error", kind: err && err.status === 429 ? "rate_limited" : err && err.status === 504 ? "timeout" : "upstream" });
  }
  flush();
  send({ type: "state", state: st });
  res.end();
};
