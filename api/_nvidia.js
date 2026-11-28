/* NVIDIA NIM (OpenAI-compatible) streaming client for Caudil·IA.
 * Endpoint: https://integrate.api.nvidia.com/v1/chat/completions, key from NVIDIA_API_KEY.
 * Streams text deltas through onText and returns the assembled assistant turn. */
"use strict";

const NVIDIA_URL = process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1/chat/completions";
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || "nvidia/nemotron-3-ultra-550b-a55b";
// Thinking makes replies much slower; off by default. NVIDIA_THINKING=on to enable.
const THINKING = /^(on|true|1)$/i.test(process.env.NVIDIA_THINKING || "");

// Model-specific request options (each family takes its own thinking switch).
function modelOptions(model) {
  if (/^nvidia\/nemotron/i.test(model)) {
    return { temperature: THINKING ? 1 : 0.6, top_p: 0.95, chat_template_kwargs: { enable_thinking: THINKING } };
  }
  return { reasoning_effort: process.env.NVIDIA_REASONING_EFFORT || "low" };
}

const toOpenAITools = (tools) => tools.map((t) => ({
  type: "function",
  function: { name: t.name, description: t.description, parameters: t.input_schema },
}));

async function streamChat({ messages, tools, maxTokens, onText, timeoutMs = 45000, round = 0 }) {
  const t0 = Date.now();
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), Math.max(1000, timeoutMs));
  const times = { round, ttfb: null, first_reasoning: null, first_text: null };
  let reasoningChars = 0, usage = null;
  try {
  const res = await fetch(NVIDIA_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.NVIDIA_API_KEY}`,
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: NVIDIA_MODEL,
      messages,
      tools,
      tool_choice: "auto",
      max_tokens: maxTokens,
      seed: 0,
      stream: true,
      stream_options: { include_usage: true },
      ...modelOptions(NVIDIA_MODEL),
    }),
    signal: ac.signal,
  });
  times.ttfb = Date.now() - t0;
  if (!res.ok || !res.body) {
    const err = new Error(`nvidia ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }

  let text = "", finish = null, buf = "";
  const calls = []; // by index: { id, name, arguments }
  const decoder = new TextDecoder();
  const handle = (line) => {
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;
    let chunk;
    try { chunk = JSON.parse(data); } catch { return; }
    if (chunk.usage) usage = chunk.usage;
    const choice = chunk.choices && chunk.choices[0];
    if (!choice) return;
    const d = choice.delta || {};
    const r = d.reasoning_content || d.reasoning;
    if (typeof r === "string" && r) { reasoningChars += r.length; if (times.first_reasoning == null) times.first_reasoning = Date.now() - t0; }
    if (typeof d.content === "string" && d.content) { if (times.first_text == null) times.first_text = Date.now() - t0; text += d.content; onText(d.content); }
    for (const tc of d.tool_calls || []) {
      const i = tc.index ?? calls.length;
      const c = calls[i] || (calls[i] = { id: "", name: "", arguments: "" });
      if (tc.id) c.id = tc.id;
      if (tc.function && tc.function.name) c.name += tc.function.name;
      if (tc.function && tc.function.arguments) c.arguments += tc.function.arguments;
    }
    if (choice.finish_reason) finish = choice.finish_reason;
  };
  for await (const part of res.body) {
    buf += decoder.decode(part, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) { handle(buf.slice(0, nl).trim()); buf = buf.slice(nl + 1); }
  }
  if (buf.trim()) handle(buf.trim());

  const toolCalls = calls.filter(Boolean).map((c, i) => {
    let input = {};
    try { input = c.arguments ? JSON.parse(c.arguments) : {}; } catch { input = {}; }
    return { id: c.id || `call_${i}`, name: c.name, input, rawArguments: c.arguments || "{}" };
  });
  console.log(JSON.stringify({ evt: "caudilia_nvidia", model: NVIDIA_MODEL, thinking: THINKING, ...times, total: Date.now() - t0, finish, tools: toolCalls.map((c) => c.name), reasoning_chars: reasoningChars, usage }));
  return { text, toolCalls, finish };
  } catch (err) {
    if (ac.signal.aborted) { const e = new Error(`nvidia timeout after ${Date.now() - t0}ms`); e.status = 504; console.log(JSON.stringify({ evt: "caudilia_nvidia", model: NVIDIA_MODEL, ...times, total: Date.now() - t0, timeout: true, reasoning_chars: reasoningChars })); throw e; }
    throw err;
  } finally { clearTimeout(timer); }
}

module.exports = { streamChat, toOpenAITools, modelOptions, NVIDIA_MODEL };
