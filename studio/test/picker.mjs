import { chromium } from "playwright-core";
import { EventEmitter } from "node:events";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { serve } from "../server.mjs";

const turns = [];
const preferred = "gpt-6.3-astra";
const model = (name, efforts) => ({
  model: name.toLowerCase(),
  displayName: name,
  defaultReasoningEffort: "medium",
  supportedReasoningEfforts: efforts.map((reasoningEffort) => ({
    reasoningEffort,
  })),
});
class Local extends EventEmitter {
  dispose() {}
  async call(name, params) {
    if (name === "config/read")
      return {
        config: {
          model: preferred,
          model_reasoning_effort: "xhigh",
          service_tier: "default",
        },
      };
    if (name === "model/list")
      return {
        data: [
          { ...model("Compact", ["low", "medium"]), isDefault: true },
          {
            ...model("GPT-6.3-Astra", [
              "low",
              "medium",
              "high",
              "xhigh",
              "max",
              "ultra",
              "persistent",
            ]),
            serviceTiers: [{ id: "priority", name: "Fast" }],
          },
          model("Fixed", []),
        ],
      };
    if (name === "thread/list") return { data: [] };
    if (name === "thread/start")
      return { thread: { id: "test", cwd: params.cwd } };
    if (name === "turn/start") {
      const turn = { id: String(turns.push(params)) };
      this.emit("event", {
        method: "turn/completed",
        params: { threadId: params.threadId, turn },
      });
      return { turn };
    }
    throw Error(name);
  }
}

const host = await serve({
  root: path.resolve(".."),
  makeClient: () => new Local(),
});
const out = path.resolve(process.env.SHOTS || "out/screens");
await mkdir(out, { recursive: true });
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    timeout: 95000,
  });
  const page = await browser.newPage({
    colorScheme: "dark",
    viewport: { width: 1310, height: 855 },
  });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const picker = btn("Model and reasoning");
  const slider = page.getByRole("slider", { name: "Reasoning effort" });
  const fast = btn("Fast mode");
  const panel = page.locator(".service-panel");
  const level = async (value) =>
    assert.equal(await slider.getAttribute("aria-valuetext"), value);
  const choose = async (name) => {
    await btn("Choose model").click();
    await btn(name).click();
  };
  const shot = async (target, name) =>
    target.screenshot({
      path: path.join(out, name + ".png"),
      animations: "disabled",
    });
  await page.goto(host.origin);
  await picker.click();
  await level("Extra High");
  assert.equal(await slider.inputValue(), "3");
  assert.equal(await slider.getAttribute("max"), "4");
  assert.equal(
    await page.locator(".service-name span span").innerText(),
    "GPT-6.3 Astra",
  );
  await page.mouse.move(0, 0);
  await shot(panel, "service");
  await shot(page, "service-window");
  const box = await panel.boundingBox();
  assert.equal(box.width, 253);
  assert.equal(box.height, 92);
  const thumb = await page.locator(".effort-thumb").boundingBox();
  assert(Math.abs(thumb.x + thumb.width / 2 - box.x - 177) < 1);
  assert.equal(thumb.y + thumb.height / 2 - box.y, 69);
  await slider.press("End");
  await level("Max");
  await slider.press("Home");
  await level("Low");
  await slider.press("ArrowRight");
  await level("Medium");
  await page.mouse.move(box.x + 75, box.y + 69);
  await page.mouse.down();
  await page.mouse.move(box.x + 177, box.y + 69, { steps: 10 });
  await page.mouse.up();
  await level("Extra High");
  await choose("Ultra");
  assert.equal(await panel.locator("strong").innerText(), "Ultra");
  await btn("Return to reasoning slider").click();
  await level("Extra High");
  await choose("Compact");
  assert(await fast.isDisabled());
  assert.equal(await slider.getAttribute("max"), "1");
  await level("Medium");
  await choose("Fixed");
  assert.equal(await slider.count(), 0);
  await btn("Reset to CLI defaults").click();
  await level("Extra High");
  assert.equal(await fast.getAttribute("aria-pressed"), "false");
  await fast.click();
  await slider.press("ArrowLeft");
  await page.reload();
  await picker.click();
  await level("High");
  assert.equal(await fast.getAttribute("aria-pressed"), "true");
  await slider.press("ArrowRight");
  await slider.press("Escape");
  assert.equal(await panel.count(), 0);
  const send = async () => {
    await page
      .getByRole("textbox", { name: "Message Codex" })
      .fill("local test");
    await btn("Send").click();
    await page.locator(".model:enabled").waitFor();
  };
  await send();
  await picker.click();
  await fast.click();
  await slider.press("Home");
  await send();
  assert.deepEqual(
    turns.map((t) => [t.model, t.effort, t.serviceTierForTurn]),
    [
      [preferred, "xhigh", "priority"],
      [preferred, "low", "default"],
    ],
  );
  await picker.click();
  await btn("Reset to CLI defaults").click();
  await page.emulateMedia({ colorScheme: "light" });
  await page.mouse.move(0, 0);
  await shot(panel, "service-light");
  await page.reload();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  await picker.click();
  await shot(page, "service-mobile");
  for (const [width, height] of [
    [320, 568],
    [760, 520],
    [1024, 640],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await level("Extra High");
    for (const name of ["Choose model", "Back"]) {
      const rect = await panel.boundingBox();
      assert(
        rect.x >= 0 &&
          rect.x + rect.width <= width &&
          rect.y >= 0 &&
          rect.y + rect.height <= height,
        JSON.stringify(rect),
      );
      await panel.getByRole("button", { name, exact: true }).click();
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Picker geometry, pointer, keyboard, model availability, reset, persistence, two turns and viewport checks passed.",
  );
} finally {
  await browser?.close();
  await host.close();
}
