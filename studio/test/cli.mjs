import { serve } from "../server.mjs";
import { createServer } from "node:http";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { strict as assert } from "node:assert";
const base = await mkdtemp(path.join(tmpdir(), "studio-cli-"));
const root = path.join(base, "project");
await mkdir(root);
process.env.CODEX_HOME = base;
delete process.env.OPENAI_API_KEY;
delete process.env.CODEX_API_KEY;
let calls = 0;
const received = [];
const fixture = createServer(async (req, res) => {
  if (req.method !== "POST" || !req.url.startsWith("/v1/responses")) {
    res.writeHead(404);
    res.end();
    return;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const request = JSON.parse(Buffer.concat(chunks).toString());
  received.push({
    effort: request.reasoning?.effort,
    tier: request.service_tier,
  });
  calls++;
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
  });
  const text = "سلام، آماده‌ام.";
  const message = {
    type: "message",
    id: "msg_" + calls,
    role: "assistant",
    content: [{ type: "output_text", text }],
    status: "completed",
  };
  const response = {
    id: "resp_" + calls,
    object: "response",
    model: "gpt-5.4",
    status: "completed",
    output: [message],
    usage: { input_tokens: 10, output_tokens: 8, total_tokens: 18 },
  };
  for (const event of [
    {
      type: "response.created",
      response: { ...response, status: "in_progress", output: [] },
    },
    {
      type: "response.output_item.added",
      output_index: 0,
      item: { ...message, content: [], status: "in_progress" },
    },
    {
      type: "response.output_text.delta",
      item_id: message.id,
      output_index: 0,
      content_index: 0,
      delta: text,
    },
    { type: "response.output_item.done", output_index: 0, item: message },
    { type: "response.completed", response },
  ])
    res.write(
      "event: " + event.type + "\ndata: " + JSON.stringify(event) + "\n\n",
    );
  res.end();
});
await new Promise((r) => fixture.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + fixture.address().port + "/v1";
await writeFile(
  path.join(base, "config.toml"),
  [
    'model = "gpt-5.4"',
    'model_reasoning_effort = "xhigh"',
    'service_tier = "priority"',
    'model_provider = "local_test"',
    "[model_providers.local_test]",
    'name = "Studio integration test"',
    'base_url = "' + url + '"',
    'wire_api = "responses"',
    "request_max_retries = 0",
    "stream_max_retries = 0",
  ].join("\n"),
);
const host = await serve({ root });
try {
  const html = await (await fetch(host.origin)).text();
  const session = html.match(/local-session" content="([^"]+)"/)[1];
  async function post(route, body) {
    const res = await fetch(host.origin + "/api/" + route, {
      method: "POST",
      headers: { "origin": host.origin, "x-studio-session": session },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000),
    });
    const raw = await res.text();
    if (!res.ok) throw Error(raw.slice(0, 480));
    if (route !== "send") return JSON.parse(raw);
    const result = raw
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    console.log(
      "Turn events",
      result.map((x) => x.type),
    );
    assert.equal(result.at(-1).error, undefined);
    assert(result.some((e) => e.item?.text?.includes("سلام")));
    return result[0].id;
  }
  const models = await post("models", {});
  const selected =
    models.find((m) => m.efforts.includes("xhigh") && m.fastTier) ??
    models.find((m) => m.efforts.includes("xhigh"));
  assert(selected);
  const { model, fastTier } = selected;
  const id = await post("send", {
    text: "Hello",
    model,
    effort: "xhigh",
    tier: fastTier,
  });
  await post("send", {
    text: "Follow up",
    id,
    model,
    effort: "medium",
    tier: fastTier ? "default" : undefined,
  });
  console.log("Local provider received", received);
  assert.deepEqual(
    received.map((x) => x.effort),
    ["xhigh", "medium"],
  );
  if (fastTier) {
    assert.equal(received[0].tier, fastTier);
    assert([undefined, "default"].includes(received[1].tier));
  }
  assert.equal(calls, 2);
  const history = await post("read", { id });
  assert.equal(
    history.items.filter((x) => x.type === "agentMessage").length,
    2,
  );
  const { list } = await post("threads", {});
  assert(list.some((row) => row.id === id));
  console.log(
    "Actual local CLI: two turns, Persian output, thread/read, thread/list OK",
  );
} finally {
  await host.close();
  fixture.close();
  fixture.closeAllConnections();
  await rm(base, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 500,
  });
}
