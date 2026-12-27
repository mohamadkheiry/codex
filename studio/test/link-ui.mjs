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
  const text =
    calls === 1
      ? "سلام، متن پیوست خوانا است.\n\n- پشتیبانی از فارسی\n- پشتیبانی از انگلیسی"
      : "مراحل بعدی را بررسی کردم.\n\n```js\nconst ready = true;\n```";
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
import { chromium, _electron as electron } from "playwright-core";
const exe = process.env.STUDIO_EXE;
const desktop = process.argv.includes("--desktop");
const kind = desktop ? "desktop" : "web";
const out = path.resolve(process.env.SHOTS || "out/link-check");
await mkdir(out, { recursive: true });
import { PairLink } from "../pair.mjs";
import { pathToFileURL } from "node:url";
let A = new PairLink({ allowLoopback: true }),
  B = new PairLink({ allowLoopback: true });
let host,
  browser,
  page,
  mobile,
  app,
  errors = [];
const click = (p, s) => p.locator(s).first().click();
const shot = (p, n) =>
  p.screenshot({
    path: path.join(out, "qr-" + n + ".png"),
    animations: "disabled",
    // Screenshots can be shared as bug reports. Never capture live pairing data.
    mask: [p.locator("#cslink-address, #cslink-qr, #cslink-pin, .studio-pair-modal video")],
    maskColor: "#697385",
  });
try {
  if (desktop) {
    app = await electron.launch({
      executablePath: exe,
      args: [
        "--user-data-dir=" + path.join(base, "profile"),
        "--use-fake-device-for-media-stream",
      ],
      env: { ...process.env, CODEX_HOME: base, STUDIO_ROOT: root },
      timeout: 120000,
    });
    page = await app.firstWindow({ timeout: 120000 });
  } else {
    host = await serve({ root });
    browser = await chromium.launch({
      executablePath: process.env.CHROME_BIN,
      headless: true,
      timeout: 95000,
    });
    page = await browser.newPage({
      viewport: { width: 1290, height: 840 },
      colorScheme: "dark",
    });
    await page.exposeFunction("wireA", (b) => A.action(b));
    await page.addInitScript(() => {
      window.studioDesktop = {
        platform: "win32",
        initial: {},
        save: () => {},
        pair: (b) => window.wireA(b),
      };
    });
    await page.goto(host.origin);
  }
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.locator(".model:enabled").waitFor();
  const link = () => click(page, 'aside .settings:has-text("Link devices")');
  await link();
  await page.locator("#cslink-host:enabled").waitFor();
  await shot(page, kind + "-menu");
  console.log("Windows menu and connection ready");
  if (desktop) {
    await click(page, "#cslink-host");
    await page.waitForFunction(
      () => document.querySelector("#cslink-qr")?.naturalWidth > 300,
    );
    await click(page, "#cslink-close");
    await link();
    await click(page, "#cslink-camera:enabled");
    await page.waitForFunction(
      () => document.querySelector(".studio-pair-modal video")?.videoWidth > 0,
      undefined,
      { timeout: 15000 },
    );
    await click(page, ".studio-pair-modal button");
    await click(page, "#cslink-close");
    console.log(
      "Packaged IPC, QR display and Electron virtual camera active, revoked on close",
    );
  } else {
    mobile = await browser.newPage({
      viewport: { width: 375, height: 760 },
      colorScheme: "dark",
      hasTouch: true,
      isMobile: true,
    });
    mobile.on("pageerror", (e) => errors.push(e.message));
    mobile.setDefaultTimeout(30000);
    await mobile.exposeFunction("wireB", (b) => B.action(b));
    await mobile.addInitScript(() => {
      window.StudioHost = {
        post: async (raw) => {
          const { cmd, seq, body, text } = JSON.parse(raw);
          const event = (event, data) => window.receive({ event, data });
          if (cmd === "pair")
            event("pair", { seq, result: await window.wireB(body) });
          if (cmd === "start") {
            event("ready", { test: true });
            event("account", "");
            event("models", [
              {
                id: "fixture",
                name: "GPT-6.3",
                active: true,
                levels: ["high"],
                level: "high",
              },
            ]);
          }
          if (cmd === "send") {
            event("thread", "local");
            event("assistant", { id: "demo", text: "تست برگشت پیام" });
            event("done", "");
          }
        },
      };
    });
    await mobile.goto(
      pathToFileURL(
        path.resolve(
          process.env.STUDIO_ANDROID || "../../codex-android",
          "assets/index.html",
        ),
      ).href,
    );
    await shot(mobile, "welcome");
    await click(mobile, "#linkLogin");
    await mobile.locator("#cslink-image:enabled").waitFor();
    await shot(mobile, "mobile-menu");
    for (let [width, height] of [
      [320, 568],
      [390, 824],
      [760, 400],
      [375, 760],
    ]) {
      await mobile.setViewportSize({ width, height });
      assert(
        await mobile.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll("#cslink-dialog,#cslink-body"),
          ].every((e) => e.scrollWidth <= e.clientWidth + 1),
        ),
      );
    }
    const pair = async (h, g, cam) => {
      await h.selectOption("#cslink-address", "127.0.0.1");
      await click(h, "#cslink-host");
      await h.waitForFunction(
        () => document.querySelector("#cslink-qr")?.naturalWidth > 300,
      );
      const src = await h.locator("#cslink-qr").getAttribute("src");
      if (!cam) {
        const [picker] = await Promise.all([
          g.waitForEvent("filechooser"),
          click(g, "#cslink-image"),
        ]);
        await picker.setFiles({
          name: "code.png",
          mimeType: "image/png",
          buffer: Buffer.from(src.split(",")[1], "base64"),
        });
      } else {
        await g.evaluate(async (url) => {
          let x = new Image();
          x.src = url;
          await x.decode();
          let c = document.createElement("canvas");
          c.width = c.height = 660;
          const ctx = c.getContext("2d");
          const render = () => {
            ctx.drawImage(x, 0, 0);
            if (!window.track || window.track.readyState === "live")
              requestAnimationFrame(render);
          };
          render();
          navigator.mediaDevices.getUserMedia = async () => {
            const stream = c.captureStream(10);
            window.track = stream.getVideoTracks()[0];
            return stream;
          };
        }, src);
        await click(g, "#cslink-camera");
      }
      await h.locator("#cslink-allow").waitFor();
      const p1 = await h.locator("#cslink-pin").textContent(),
        p2 = await g.locator("#cslink-pin").textContent();
      if (!p1 || p1 !== p2) throw Error("PIN mismatch");
      await click(h, "#cslink-allow");
      await g.locator("#cslink-input").waitFor();
      if (cam)
        assert(await g.evaluate(() => window.track.readyState === "ended"));
    };
    const submit = async (g, t) => {
      await g.fill("#cslink-input", t);
      await click(g, "#cslink-send");
    };
    await pair(page, mobile, false);
    await submit(mobile, "Decline this");
    await click(page, '#studio-peer-request button:has-text("Decline")');
    await mobile.locator('#cslink-hint:has-text("declined")').waitFor();
    assert.equal(calls, 0);
    await submit(mobile, "سلام از اندروید");
    await page.locator("#studio-peer-request").waitFor();
    await shot(page, "approval");
    await click(page, "#studio-peer-request .pair-primary");
    await mobile.locator('#cslink-log:has-text("پشتیبانی")').waitFor();
    await mobile.locator('#cslink-hint:has-text("Ready")').waitFor();
    await shot(mobile, "guest-chat");
    assert.equal(calls, 1);
    console.log(
      "Android guest, QR image, PIN, declined + accepted Persian, real CLI loopback OK",
    );
    await click(page, 'aside button:has-text("Disconnect device")');
    await mobile.locator("#cslink-again").waitFor();
    await click(mobile, "#cslink-close");
    await link();
    await click(mobile, "#linkLogin");
    await pair(page, mobile, true);
    await mobile.locator('#cslink-log:has-text("پشتیبانی")').waitFor();
    await click(page, 'aside button:has-text("New chat")');
    await mobile.locator("#cslink-again").waitFor();
    await click(mobile, "#cslink-close");
    console.log(
      "Reconnect, snapshot, camera frames, stop tracks and scope change revocation OK",
    );
    await mobile.evaluate(() =>
      window.receive({ event: "account", data: "Fixture" }),
    );
    await click(mobile, "#device");
    await link();
    await pair(mobile, page, true);
    await submit(page, "سلام از ویندوز");
    await click(mobile, "#studio-peer-request .pair-primary");
    await page.locator('#cslink-log:has-text("تست برگشت پیام")').waitFor();
    await click(page, "#cslink-close");
    await mobile.locator('#device[aria-label="Link devices"]').waitFor();
    console.log("Android host, Windows guest, camera and disconnect OK");
  }
  assert.deepEqual(errors, []);
} catch (e) {
  // Playwright errors may include DOM snapshots and image data URLs.
  console.error("Pairing UI check failed", e.name, "page errors", errors.length);
  process.exitCode = 1;
} finally {
  A.close();
  B.close();
  await browser?.close();
  await app?.close();
  await host?.close();
  fixture.close();
  await rm(base, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 500,
  });
}
