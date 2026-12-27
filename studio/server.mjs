import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { readFile, realpath, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { basename, join, extname, resolve, isAbsolute } from "node:path";
import { promisify } from "node:util";
import { Client } from "./rpc.mjs";

const run = promisify(execFile);
const assets = fileURLToPath(new URL("./dist/", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
async function git(cwd, ...args) {
  const res = await run(
    "git",
    [
      "--no-optional-locks",
      "-c",
      "core.fsmonitor=false",
      "-c",
      "core.quotepath=false",
      ...args,
    ],
    { cwd, timeout: 15000, maxBuffer: 2e6, windowsHide: true },
  );
  return res.stdout;
}
const compact = (t) => ({
  id: t.id,
  title: (
    (t.name || t.preview || "")
      .split(/--- Attached text file:|[\r\n]/, 1)[0]
      .trim() || "New chat"
  ).slice(0, 120),
  updated: t.updatedAt,
});
const allowed = new Set([
  "agentMessage",
  "userMessage",
  "commandExecution",
  "fileChange",
  "plan",
]);
const scoped = (t, cwd) => !t.cwd || resolve(t.cwd) === resolve(cwd);
const requireString = (s, max = 1024) => {
  if (typeof s !== "string" || !s.trim() || s.length > max)
    throw Error("Invalid input.");
  return s;
};

export async function serve({
  root = process.cwd(),
  port = 0,
  makeClient = (cwd) => new Client(cwd),
  pickFolder,
} = {}) {
  const session = randomUUID();
  const folders = new Map(),
    turns = new Map();
  const initial = await realpath(root);
  async function project(path) {
    let cwd = initial;
    if (path) {
      if (!isAbsolute(requireString(path, 4096)))
        throw Error("Enter the full path of a local project folder.");
      cwd = await realpath(path);
    }
    if (!(await stat(cwd)).isDirectory()) throw Error("Choose a folder.");
    if (!folders.has(cwd)) {
      if (folders.size >= 30)
        throw Error("Restart Studio to open another folder.");
      folders.set(cwd, {
        cwd,
        name: basename(cwd) || cwd,
        known: new Set(),
        resumed: new Map(),
      });
    }
    return folders.get(cwd);
  }
  async function connect(p) {
    if (!p.client || p.client.dead) {
      p.resumed.clear();
      const c = makeClient(p.cwd);
      p.client = c;
      c.on("request", (m) => {
        const job = turns.get(m.params?.threadId);
        const valid = [
          "item/commandExecution/requestApproval",
          "item/fileChange/requestApproval",
        ];
        if (!job || job.client !== c || !valid.includes(m.method))
          return c.refuse(m.id);
        job.pending.add(m.id);
        job.push({
          type: "approval",
          id: m.id,
          command: m.params.command,
          reason: m.params.reason,
          kind: m.method,
          cwd: m.params.cwd,
          grantRoot: m.params.grantRoot,
        });
      });
    }
    const c = p.client;
    try {
      await c.ready;
    } catch (e) {
      c.dispose();
      throw e;
    }
    return c;
  }
  async function handle(action, b, res) {
    if (action === "folder" && pickFolder) return { path: await pickFolder() };
    const p = await project(b.cwd);
    const { cwd } = p;
    if (action === "project") {
      const branch = await git(cwd, "branch", "--show-current")
        .then((s) => s.trim() || "HEAD")
        .catch(() => null);
      return { cwd, name: p.name, branch, desktop: !!pickFolder };
    }
    if (action === "changes") {
      const [status, patch] = await Promise.all([
        git(cwd, "status", "--short", "--untracked-files=normal"),
        git(
          cwd,
          "diff",
          "--no-ext-diff",
          "--no-textconv",
          "--no-color",
          "HEAD",
          "--",
        ).catch((e) => {
          if (
            /bad revision|unknown revision|ambiguous argument/.test(e.message)
          )
            return "";
          throw e;
        }),
      ]);
      return { status, patch };
    }
    const c = await connect(p);
    if (action === "models") {
      const [result, { config = {} }] = await Promise.all([
        c.call("model/list", {}),
        c
          .call("config/read", {
            cwd,
            includeLayers: false,
            excludeOrigins: true,
          })
          .catch(() => ({})),
      ]);
      const visible = result.data.filter((x) => !x.hidden);
      const preferred =
        visible.find((x) => x.model === config.model) ??
        visible.find((x) => x.isDefault) ??
        visible[0];
      // Only expose supported choices. The rest of the CLI config stays private.
      p.models = visible.map((x) => {
        const efforts = x.supportedReasoningEfforts.map(
          (e) => e.reasoningEffort,
        );
        const effort =
          x === preferred && efforts.includes(config.model_reasoning_effort)
            ? config.model_reasoning_effort
            : x.defaultReasoningEffort;
        const fastTier =
          x.serviceTiers?.find((t) => ["priority", "fast"].includes(t.id))
            ?.id ??
          (x.additionalSpeedTiers?.includes("fast") ? "priority" : undefined);
        return {
          model: x.model,
          name: x.displayName || x.model,
          default: x === preferred,
          effort: efforts.includes(effort) ? effort : efforts[0],
          efforts,
          fastTier,
          fast:
            !!fastTier &&
            ["priority", "fast"].includes(
              config.service_tier ?? x.defaultServiceTier,
            ),
        };
      });
      return p.models;
    }
    if (action === "threads") {
      const result = await c.call("thread/list", {
        cwd,
        limit: 75,
        sortKey: "updated_at",
        sourceKinds: ["cli", "vscode", "appServer"],
        cursor: b.cursor || null,
      });
      const list = result.data.filter((t) => scoped(t, cwd));
      for (const t of list) p.known.add(t.id);
      return { list: list.map(compact), cursor: result.nextCursor };
    }
    if (b.id && !p.known.has(b.id))
      throw Error("Chat does not belong to this project.");
    if (action === "read" && b.id) {
      const { thread } = await c.call("thread/read", {
        threadId: b.id,
        includeTurns: true,
      });
      if (!scoped(thread, cwd)) throw Error("Chat moved to another project.");
      return {
        items: thread.turns.flatMap((t) =>
          t.items.filter((i) => allowed.has(i.type)),
        ),
      };
    }
    if (action === "stop" || action === "answer") {
      const job = turns.get(b.id);
      if (!job || job.client !== c) throw Error("This turn has finished.");
      if (action === "stop") {
        if (job.turnId)
          await c.call("turn/interrupt", {
            threadId: b.id,
            turnId: job.turnId,
          });
        else job.cancelled = true;
      } else {
        if (!job.pending.delete(b.request)) throw Error("Approval expired.");
        c.send({
          id: b.request,
          result: { decision: b.accept === true ? "accept" : "decline" },
        });
      }
      return { ok: true };
    }
    if (action !== "send") throw Error("Unknown request.");
    const text = requireString(b.text, 250000);
    if (b.id && turns.has(b.id)) throw Error("This chat is already running.");
    const sandbox = b.write === true ? "workspace-write" : "read-only";
    const opts = { cwd, approvalPolicy: "on-request", sandbox };
    if (b.model) opts.model = requireString(b.model, 180);
    const model = p.models?.find((x) => x.model === opts.model);
    if (
      b.tier !== undefined &&
      (!model?.fastTier || !["default", model.fastTier].includes(b.tier))
    )
      throw Error("This speed is unavailable for the selected model.");
    if (model && b.effort && !model.efforts.includes(b.effort))
      throw Error(
        "This reasoning effort is unavailable for the selected model.",
      );
    let id = b.id;
    if (!id) {
      const { thread } = await c.call("thread/start", opts);
      id = thread.id;
      p.known.add(id);
    } else if (!p.resumed.has(id)) {
      const { thread } = await c.call("thread/resume", {
        threadId: id,
        ...opts,
      });
      if (!scoped(thread, cwd) || thread.id !== id)
        throw Error("Cannot resume this chat.");
    }
    if (turns.has(id)) throw Error("This chat is already running.");
    p.resumed.set(id, true);
    if (res.destroyed) return;
    res.writeHead(200, {
      "Content-Type": "application/x-ndjson; charset=utf-8",
    });
    const push = (o) => {
      if (!res.destroyed && !res.writableEnded)
        res.write(JSON.stringify(o) + "\n");
    };
    const job = { client: c, pending: new Set(), push };
    turns.set(id, job);
    push({ type: "thread", id });
    function finish(error) {
      if (turns.get(id) !== job) return;
      turns.delete(id);
      for (const request of job.pending)
        c.send({ id: request, result: { decision: "decline" } });
      c.off("event", notify);
      c.off("disconnect", finish);
      push({ type: "done", error: error?.message });
      res.end();
    }
    function notify({ method, params: d }) {
      if (d?.threadId !== id) return;
      if (method === "turn/started") job.turnId = d.turn.id;
      if (job.turnId && d.turnId && job.turnId !== d.turnId) return;
      if (
        method === "turn/completed" &&
        (!job.turnId || job.turnId === d.turn.id)
      ) {
        finish(d.turn.error);
      } else if (method === "item/agentMessage/delta")
        push({ type: "delta", id: d.itemId, text: d.delta });
      else if (
        (method === "item/completed" || method === "item/started") &&
        allowed.has(d.item.type) &&
        d.item.type !== "userMessage"
      )
        push({ type: "item", item: d.item });
      else if (method === "serverRequest/resolved") {
        job.pending.delete(d.requestId);
        push({ type: "resolved", id: d.requestId });
      }
    }
    c.on("event", notify);
    c.once("disconnect", finish);
    const interrupt = () =>
      c
        .call("turn/interrupt", { threadId: id, turnId: job.turnId })
        .catch(() => {});
    res.on("close", () => {
      if (turns.get(id) !== job) return;
      job.cancelled = true;
      if (job.turnId) void interrupt();
      finish();
    });
    try {
      const sandboxPolicy =
        b.write === true
          ? {
              type: "workspaceWrite",
              writableRoots: [cwd],
              networkAccess: false,
              excludeTmpdirEnvVar: true,
              excludeSlashTmp: true,
            }
          : { type: "readOnly", networkAccess: false };
      const { turn } = await c.call("turn/start", {
        threadId: id,
        cwd,
        approvalPolicy: opts.approvalPolicy,
        sandboxPolicy,
        model: opts.model,
        effort: b.effort || undefined,
        serviceTierForTurn: b.tier,
        input: [{ type: "text", text, text_elements: [] }],
      });
      job.turnId = turn.id;
      if (job.cancelled) void interrupt();
    } catch (error) {
      finish(error);
    }
  }

  let origin;
  const server = createServer(async (req, res) => {
    const send = (code, v) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(v));
    };
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
    );
    if ("http://" + req.headers.host !== origin)
      return send(403, { error: "Invalid host" });
    try {
      if (req.method === "GET") {
        const name = req.url === "/" ? "index.html" : req.url.slice(1);
        if (
          !/^(index\.html|mark\.svg|assets\/[\w.-]+\.(js|css|woff2|svg))$/.test(
            name,
          )
        )
          return send(404, { error: "Not found" });
        const file = await readFile(join(assets, name));
        res.writeHead(200, { "Content-Type": types[extname(name)] });
        return res.end(
          name === "index.html"
            ? file.toString().replace("__STUDIO_SESSION__", session)
            : file,
        );
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["x-studio-session"] !== session ||
        !req.url.startsWith("/api/")
      )
        return send(403, { error: "Refresh the page to reconnect." });
      const data = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 1100000) return send(413, { error: "Message too large." });
        data.push(chunk);
      }
      const result = await handle(
        req.url.slice(5),
        JSON.parse(Buffer.concat(data).toString()),
        res,
      );
      if (result !== undefined) send(200, result);
    } catch (e) {
      if (!res.headersSent) send(400, { error: e.message });
      else res.end();
    }
  });
  await new Promise((ok, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", ok);
  });
  origin = "http://127.0.0.1:" + server.address().port;
  return {
    origin,
    async close() {
      server.close();
      server.closeAllConnections();
      await Promise.all([...folders.values()].map((p) => p.client?.dispose()));
    },
  };
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const s = await serve({
    root: process.argv[2] || process.env.STUDIO_ROOT || resolve(".."),
    port: Number(process.env.PORT ?? 4317),
  });
  console.log("Codex Studio  " + s.origin);
  for (const sig of ["SIGINT", "SIGTERM"]) process.once(sig, () => s.close());
}
