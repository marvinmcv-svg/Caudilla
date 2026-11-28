/* Caudil·IA on NVIDIA NIM: drives api/caudilia.js against a local mock of the
 * OpenAI-compatible streaming endpoint (tool call round, then text). */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");

function sse(chunks) {
  return chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
}

test("NVIDIA provider: tool call round then streamed text", async () => {
  const requests = [];
  const mock = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      const j = JSON.parse(body);
      requests.push({ auth: req.headers.authorization, body: j });
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      if (requests.length === 1) {
        // tool call split across chunks, as NIM streams it
        res.end(sse([
          { choices: [{ index: 0, delta: { role: "assistant", content: "" } }] },
          { choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: "call_1", type: "function", function: { name: "cart_add", arguments: "" } }] } }] },
          { choices: [{ index: 0, delta: { tool_calls: [{ index: 0, function: { arguments: "{\"items\":[{\"item\":\"chori" } }] } }] },
          { choices: [{ index: 0, delta: { tool_calls: [{ index: 0, function: { arguments: "zo\",\"qty\":2}]}" } }] }, finish_reason: "tool_calls" }] },
        ]));
      } else {
        res.end(sse([
          { choices: [{ index: 0, delta: { reasoning_content: "thinking" } }] },
          { choices: [{ index: 0, delta: { content: "Listo, dos chorizos " } }] },
          { choices: [{ index: 0, delta: { content: "🐎" }, finish_reason: "stop" }] },
        ]));
      }
    });
  });
  await new Promise((r) => mock.listen(0, r));
  process.env.NVIDIA_API_KEY = "test-key";
  process.env.NVIDIA_BASE_URL = `http://127.0.0.1:${mock.address().port}/v1/chat/completions`;
  delete require.cache[require.resolve("../api/_nvidia.js")];
  const handler = require("../api/caudilia.js");

  const out = [];
  const res = {
    statusCode: 200, headers: {},
    setHeader() {}, writeHead(code) { this.statusCode = code; },
    status(code) { this.statusCode = code; return this; }, json(o) { out.push(JSON.stringify(o)); },
    write(s) { out.push(s); }, end() {},
  };
  await handler({ method: "POST", headers: {}, body: { messages: [{ role: "user", content: "dos chorizos" }] } }, res);
  mock.close();

  const events = out.join("").trim().split("\n").map((l) => JSON.parse(l));
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(requests.length, 2);
  assert.strictEqual(requests[0].auth, "Bearer test-key");
  assert.strictEqual(requests[0].body.model, "nvidia/nemotron-3-ultra-550b-a55b");
  assert.deepStrictEqual(requests[0].body.chat_template_kwargs, { enable_thinking: false });
  assert.strictEqual(requests[0].body.reasoning_effort, undefined);
  assert.strictEqual(requests[0].body.stream, true);
  assert.ok(requests[0].body.tools.some((t) => t.type === "function" && t.function.name === "cart_add"));
  // system prompt carries the full Caudilla knowledge base
  const sys = requests[0].body.messages[0];
  assert.strictEqual(sys.role, "system");
  for (const s of ["Green Tower", "Tablita Caudilla", "Bs 256", "CÓMO SE PIDE", "admin@caudilla.com", "Cheesecake vasco"]) assert.ok(sys.content.includes(s), s);
  // second round got the tool result
  const tm = requests[1].body.messages.find((m) => m.role === "tool");
  assert.strictEqual(tm.tool_call_id, "call_1");
  assert.match(tm.content, /Chorizo/);
  const cart = events.find((e) => e.type === "cart");
  assert.ok(cart, "cart event emitted");
  assert.strictEqual(events.filter((e) => e.type === "text").map((e) => e.text).join(""), "Listo, dos chorizos 🐎");
  const state = events.find((e) => e.type === "state").state;
  assert.strictEqual(state.cart.chorizo, 2);
  assert.ok(!events.some((e) => e.type === "error"));
});
