// Run from studio after npm run build with CHROME_BIN or STUDIO_EXE.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, _electron as electron } from "playwright-core";
import { serve } from "../server.mjs";

const desktop = process.argv.includes("--desktop");
const { version } = JSON.parse(await readFile("package.json", "utf8"));
const target = desktop ? "desktop" : "web";
const base = await mkdtemp(join(tmpdir(), "studio-language-"));
const out = resolve(process.env.SHOTS || "out/languages");
await mkdir(out, { recursive: true });
const errors = [];
const languages = ["en", "fa", "ar", "tr", "de", "fr"];
const rtl = (lang) => (lang === "fa" || lang === "ar" ? "rtl" : "ltr");
let host, browser, app, page;
// A failure can leave the pairing dialog open, even outside a QR test.
const shot = (id) =>
  page.screenshot({
    path: join(out, target + "-" + id + ".png"),
    animations: "disabled",
    mask: [page.locator("#cslink-address, #cslink-qr, #cslink-pin, .studio-pair-modal video")],
    maskColor: "#697385",
  });
try {
  delete process.env.OPENAI_API_KEY;
  delete process.env.CODEX_API_KEY;
  process.env.CODEX_HOME = join(base, "home");
  const root = join(base, "project");
  await mkdir(process.env.CODEX_HOME);
  await mkdir(root);
  if (desktop) {
    app = await electron.launch({
      executablePath: process.env.STUDIO_EXE,
      args: ["--user-data-dir=" + join(base, "profile")],
      env: { ...process.env, STUDIO_ROOT: root },
      timeout: 120000,
    });
    page = await app.firstWindow({ timeout: 110000 });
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
    await page.goto(host.origin);
  }
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(75000);
  const settings = page.locator("aside button.settings").last();
  const field = page.locator("textarea").first();
  const select = page.locator("#studio-language");
  const close = () =>
    page.locator("dialog[open] header button").first().click();
  const titles = new Set();
  for (const lang of [...languages, "en"]) {
    await page.locator(".model:enabled").waitFor();
    const draft = "پیش‌نویس / print('New chat') " + lang;
    await field.fill(draft);
    await settings.click();
    assert.deepEqual(
      await select
        .locator("option")
        .evaluateAll((opts) => opts.map((o) => o.value)),
      languages,
    );
    await select.selectOption(lang);
    await page.waitForFunction(
      (l) => document.documentElement.lang === l,
      lang,
    );
    assert.equal(await page.locator("html").getAttribute("dir"), rtl(lang));
    assert.equal(await select.inputValue(), lang);
    const displayed = page.locator("#studio-version");
    assert.ok(await displayed.isVisible());
    assert.equal(await displayed.textContent(), version);
    titles.add(await page.locator("dialog[open] header strong").textContent());
    await shot("settings-" + lang);
    await close();
    assert.equal(await field.inputValue(), draft);
    await field.fill("");
    if (desktop) {
      await page.locator("aside button.settings").first().click();
      await page.locator("#cslink-image:enabled").waitFor();
      const heading = await page.locator("#cslink-title").textContent();
      assert.equal(heading === "Link a device", lang === "en");
      await page.locator("#cslink-close").click();
    } else {
      for (const [width, height] of [
        [320, 568],
        [390, 824],
        [768, 730],
        [1290, 840],
      ]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            ),
        );
        const wide = await page
          .locator("main,.workspace,.canvas,.composer,.actions")
          .evaluateAll((els) =>
            els
              .filter((e) => e.scrollWidth > e.clientWidth + 2)
              .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
          );
        assert.deepEqual(
          wide,
          [],
          lang + " @ " + width + " " + JSON.stringify(wide),
        );
        if (width === 320) await shot(lang + "-small");
      }
    }
    await shot("home-" + lang);
    await page.reload();
    await page.locator(".model:enabled").waitFor();
    assert.equal(
      await page.locator("html").getAttribute("lang"),
      lang,
      "Language must survive reload",
    );
    assert.equal(await page.locator("html").getAttribute("dir"), rtl(lang));
    console.log(target, lang, "switch, draft, layout and reload OK");
  }
  assert.equal(titles.size, 6);
  assert.deepEqual(errors, []);
} catch (e) {
  if (page && !page.isClosed())
    await shot("failure").catch(() => {});
  throw e;
} finally {
  if (app) await app.close();
  if (browser) await browser.close();
  if (host) await host.close();
  // Retry at the root only. On Windows a locked subdirectory can otherwise
  // multiply every retry across all levels of the temporary profile.
  for (let attempt = 0; ; attempt++) {
    try {
      await rm(base, { recursive: true, force: true });
      break;
    } catch (error) {
      if (
        attempt === 50 ||
        !["EPERM", "ENOTEMPTY", "EBUSY"].includes(error.code)
      )
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  console.log(target, "language tests complete");
}
