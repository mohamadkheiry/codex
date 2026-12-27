import { _electron as electron } from "playwright-core";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { strict as assert } from "node:assert";
const base = await mkdtemp(path.join(tmpdir(), "studio-gui-"));
const out = path.resolve(process.env.SHOTS || "out/screens");
await mkdir(out, { recursive: true });
const binary = process.env.STUDIO_EXE;
let application;
try {
  application = await electron.launch({
    executablePath: binary,
    args: [
      "--user-data-dir=" + path.join(base, "profile"),
      ...(binary ? [] : ["."]),
    ],
    env: { ...process.env, CODEX_HOME: base, STUDIO_ROOT: path.resolve("..") },
    timeout: 110000,
  });
  const page = await application.firstWindow({ timeout: 110000 });
  page.setDefaultTimeout(90000);
  await page.locator(".model:enabled").waitFor();
  const btn = (name) => page.getByRole("button", { name, exact: true });
  assert.equal(await page.title(), "Codex Studio");
  assert.equal(await page.locator(".desktop").count(), 1);
  await page.screenshot({ path: path.join(out, "windows.png") });
  await btn("Settings").click();
  await btn("Dark").click();
  await btn("Close").click();
  await btn("Model and reasoning").click();
  const slider = page.getByRole("slider", { name: "Reasoning effort" });
  await slider.press("Home");
  for (let i = 0; i < Number(await slider.getAttribute("max")); i++) {
    if ((await slider.getAttribute("aria-valuetext")) === "Extra High") break;
    await slider.press("ArrowRight");
  }
  assert.equal(await slider.getAttribute("aria-valuetext"), "Extra High");
  await page.mouse.move(0, 0);
  await page.screenshot({
    path: path.join(out, "windows-service.png"),
    animations: "disabled",
  });
  await slider.press("Escape");
  assert.equal(await slider.count(), 0);
  await page
    .getByRole("textbox", { name: "Message Codex" })
    .fill("بررسی تغییرات پروژه");
  await page.screenshot({ path: path.join(out, "windows-fa.png") });
  console.log(
    "Desktop loaded, connected, changed theme, selected Extra High and rendered Persian.",
  );
} finally {
  await application?.close();
  await rm(base, {
    recursive: true,
    force: true,
    maxRetries: 5,
    retryDelay: 500,
  });
}
