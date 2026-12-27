import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { serve } from "../server.mjs";
import { Client } from "../rpc.mjs";
class Fake extends EventEmitter {
  calls = [];
  replies = [];
  send(msg) {
    this.replies.push(msg);
  }
  dispose() {
    this.emit("disconnect", Error("Disconnected"));
  }
  async call(name, p) {
    this.calls.push([name, p]);
    const threadId = "test-id";
    const turn = { id: "turn-id" };
    if (name === "thread/list")
      return {
        data: [
          { id: threadId, cwd: p.cwd, preview: "first" },
          { id: "foreign", cwd: "other" },
        ],
      };
    if (name === "thread/start" || name === "thread/resume")
      return { thread: { id: threadId, cwd: p.cwd } };
    if (name === "turn/start") {
      this.emit("event", {
        method: "item/agentMessage/delta",
        params: { threadId: "other", itemId: "b", delta: "wrong" },
      });
      this.emit("event", {
        method: "item/agentMessage/delta",
        params: { threadId, itemId: "a", delta: "سلام" },
      });
      if (p.input[0].text === "wait")
        this.emit("request", {
          id: 12,
          method: "item/commandExecution/requestApproval",
          params: { threadId, command: "git status" },
        });
      else
        this.emit("event", {
          method: "turn/completed",
          params: { threadId, turn },
        });
      return { turn };
    }
    if (name === "turn/interrupt")
      this.emit("event", {
        method: "turn/completed",
        params: { threadId, turn },
      });
    return {};
  }
}
async function fixture(t) {
  const c = new Fake();
  const s = await serve({ makeClient: () => c });
  t.after(() => s.close());
  const home = await (await fetch(s.origin)).text();
  const session = home.match(/local-session" content="([^"]+)"/)[1];
  assert.notEqual(session, "__STUDIO_SESSION__");
  const post = (route, b = {}, extra = {}) =>
    fetch(s.origin + "/api/" + route, {
      method: "POST",
      headers: { "origin": s.origin, "x-studio-session": session, ...extra },
      body: JSON.stringify(b),
    });
  return { c, post, url: s.origin };
}
test("keeps attached file names and contents out of the chat list", async (t) => {
  const { c, post } = await fixture(t);
  c.call = async () => ({
    data: [
      {
        id: "flat",
        preview: "Check this --- Attached text file: private.txt --- secret",
      },
      {
        id: "multiline",
        preview:
          "First line\n\n--- Attached text file: private.txt ---\nsecret",
      },
      { id: "manual", name: "A custom title", preview: "Never shown" },
    ],
  });
  const { list } = await (await post("threads")).json();
  assert.deepEqual(
    list.map((t) => t.title),
    ["Check this", "First line", "A custom title"],
  );
});
test("rejects foreign origins, stale sessions and unknown threads", async (t) => {
  const { c, post, url } = await fixture(t);
  assert.equal(
    (await post("models", {}, { origin: "https://example.com" })).status,
    403,
  );
  assert.equal(
    (await post("models", {}, { "x-studio-session": "bad" })).status,
    403,
  );
  assert.equal((await fetch(url + "/server.mjs")).status, 404);
  assert.equal(c.calls.length, 0);
  assert.equal((await (await post("threads")).json()).list.length, 1);
  assert.equal((await post("read", { id: "foreign" })).status, 400);
});
test("limits the picker to supported choices and keeps unrelated CLI configuration private", async (t) => {
  const { c, post } = await fixture(t);
  const original = c.call.bind(c);
  let hasConfig = true;
  c.call = async (name, p) => {
    if (name === "config/read") {
      if (!hasConfig) throw Error("not supported");
      return {
        config: {
          model: "new",
          model_reasoning_effort: "xhigh",
          service_tier: "priority",
          other: "private",
        },
      };
    }
    if (name === "model/list") {
      const base = {
        model: "old",
        isDefault: true,
        defaultReasoningEffort: "medium",
        supportedReasoningEfforts: ["medium", "xhigh"].map(
          (reasoningEffort) => ({ reasoningEffort }),
        ),
      };
      return {
        data: [
          base,
          {
            ...base,
            model: "new",
            isDefault: false,
            additionalSpeedTiers: ["fast"],
          },
          { ...base, model: "hidden", hidden: true },
        ],
      };
    }
    return original(name, p);
  };
  const data = await (await post("models")).json();
  assert.equal(data.length, 2);
  assert.equal(data[0].default, false);
  assert.equal(data[0].fast, false);
  assert.deepEqual(data[1], {
    model: "new",
    name: "new",
    default: true,
    effort: "xhigh",
    efforts: ["medium", "xhigh"],
    fastTier: "priority",
    fast: true,
  });
  for (const options of [
    { model: "old", tier: "priority" },
    { model: "new", tier: "other" },
    { model: "new", effort: "ultra" },
  ])
    assert.equal(
      (await post("send", { text: "test", ...options })).status,
      400,
    );
  assert.equal(c.calls.length, 0);
  hasConfig = false;
  const fallback = await (await post("models")).json();
  assert.equal(fallback[0].default, true);
  assert.equal(fallback[1].fast, false);
  assert.equal(fallback[1].effort, "medium");
});
test("sends a read-only turn, filters unrelated events and resumes with explicit workspace permission", async (t) => {
  const { c, post } = await fixture(t);
  const data = (await (await post("send", { text: "check" })).text())
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  assert.deepEqual(
    data.map((x) => x.type),
    ["thread", "delta", "done"],
  );
  assert.equal(data[1].text, "سلام");
  assert.equal(c.calls.at(-1)[1].sandboxPolicy.type, "readOnly");
  await (
    await post("send", { id: "test-id", text: "follow", write: true })
  ).text();
  assert.equal(c.calls.at(-1)[1].sandboxPolicy.type, "workspaceWrite");
  assert.equal(c.calls.at(-1)[1].sandboxPolicy.networkAccess, false);
  assert.equal(c.listenerCount("event"), 0);
});
test("requires explicit approval, rejects duplicates, interrupts and releases the turn", async (t) => {
  const { post, c } = await fixture(t);
  const id = "test-id";
  const stream = await post("send", { text: "wait" });
  assert.equal(c.replies.length, 0);
  assert.equal((await post("send", { id, text: "busy" })).status, 400);
  const answer = { id, request: 12, accept: true };
  assert.equal((await post("answer", answer)).status, 200);
  assert.equal((await post("answer", answer)).status, 400);
  assert.deepEqual(c.replies, [{ id: 12, result: { decision: "accept" } }]);
  assert.equal((await post("stop", { id })).status, 200);
  assert.match(await stream.text(), /approval/);
  assert.equal(c.listenerCount("event"), 0);
});
test("fails pending calls promptly on child process EOF", async () => {
  const child = Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    kill() {},
  });
  const c = new Client(".", () => child);
  child.stdout.write('{"id":1,"result":{}}\n');
  await c.ready;
  const pending = c.call("model/list", {});
  child.stdout.end();
  await assert.rejects(pending, /disconnected/);
  assert.equal(c.pending.size, 0);
});
