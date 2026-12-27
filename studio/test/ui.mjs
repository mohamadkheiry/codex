import { chromium } from "playwright-core";
import { serve } from "../server.mjs";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { strict as assert } from "node:assert";
const base = await mkdtemp(path.join(tmpdir(), "studio-ui-"));
process.env.CODEX_HOME = base;
const out = path.resolve(process.env.SHOTS || "out/screens");
await mkdir(out, { recursive: true });
const host = await serve({ root: path.resolve("..") });
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    timeout: 95000,
  });
  const page = await browser.newPage({
    colorScheme: "dark",
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(75000);
  await page.goto(host.origin, { timeout: 85000 });
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const input = page.getByRole("textbox", { name: "Message Codex" });
  await page.locator(".model:enabled").waitFor();
  const screenshot = (name) =>
    page.screenshot({ path: path.join(out, name + ".png"), timeout: 45000 });
  for (const width of [1440, 1024, 768, 414, 375, 320]) {
    await page.setViewportSize({ width, height: width > 500 ? 900 : 760 });
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    await screenshot("screen-" + width);
    const sizes = await page
      .locator("main,.canvas,.composer,.actions")
      .evaluateAll((els) =>
        els.map((e) => [e.className, e.scrollWidth, e.clientWidth]),
      );
    assert(
      sizes.every(([, w, c]) => w <= c + 2),
      JSON.stringify(sizes),
    );
    console.log(width, "ok");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await btn("Toggle sidebar (Ctrl+B)").click();
  await btn("Settings").click();
  await btn("Light").click();
  await btn("Close").click();
  await btn("Dismiss sidebar").click();
  await page.getByText("Find a bug", { exact: true }).click();
  assert((await input.inputValue()).includes("bug"));
  await input.fill("لطفاً تغییرات پروژه را بررسی کن.");
  await screenshot("mobile");
  await btn("Permissions").click();
  await page
    .locator(".popup")
    .getByRole("button", { name: /Workspace write/ })
    .click();
  await btn("Model and reasoning").click();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1320, height: 820 });
  await page.locator(".sidebar").waitFor();
  await input.fill("");
  await screenshot("light");
  await page
    .locator(".top")
    .getByRole("button", { name: "Review changes" })
    .click();
  await page.locator(".reviewbody, .review .empty").waitFor();
  await screenshot("review");
  await btn("Close changes").click();
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog", { name: "Search chats" }).waitFor();
  await page.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log("UI checks passed");
} finally {
  await browser?.close();
  await host.close();
  await rm(base, {
    recursive: true,
    force: true,
    maxRetries: 10,
    retryDelay: 500,
  });
}
