import { packager } from "@electron/packager";
import { cp, mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import { relayEndpoint } from "./relay-config.mjs";
const relay = relayEndpoint();
const pkg = JSON.parse(await readFile("package.json", "utf8"));
const stage = await mkdtemp(join(tmpdir(), "codex-studio-build-"));
try {
  await build({
    entryPoints: ["pair.mjs"],
    bundle: true,
    platform: "node",
    format: "cjs",
    define: {
      "process.env.STUDIO_RELAY_HOST": JSON.stringify(relay?.host || ""),
      "process.env.STUDIO_RELAY_PORT": JSON.stringify(
        String(relay?.port || ""),
      ),
    },
    outfile: join(stage, "pair-bundle.cjs"),
  });
  await cp(
    "node_modules/node-forge/LICENSE",
    join(stage, "NODE-FORGE-LICENSE"),
  );
  for (const f of [
    "desktop.cjs",
    "preload.cjs",
    "QR-LICENSES.txt",
    "dist",
    "server.mjs",
    "rpc.mjs",
  ])
    await cp(f, join(stage, f), { recursive: true });
  for (const f of ["LICENSE", "NOTICE"]) await cp("../" + f, join(stage, f));
  await writeFile(
    join(stage, "package.json"),
    JSON.stringify({
      ...pkg,
      productName: "Codex Studio",
      scripts: undefined,
      devDependencies: undefined,
      dependencies: undefined,
    }),
  );
  const paths = await packager({
    dir: stage,
    name: "Codex Studio",
    appBundleId: "dev.local.codexstudio",
    ...((process.env.STUDIO_PLATFORM || process.platform) === "win32"
      ? { icon: resolve("studio.ico") }
      : {}),
    out: resolve("out", pkg.version),
    prune: false,
    asar: true,
    electronVersion: pkg.devDependencies.electron,
    platform: process.env.STUDIO_PLATFORM || process.platform,
    arch: process.env.STUDIO_ARCH || process.arch,
    overwrite: true,
    ...(process.env.ELECTRON_ZIP_DIR
      ? { electronZipDir: process.env.ELECTRON_ZIP_DIR }
      : {}),
  });
  console.log(paths);
} finally {
  await rm(stage, { recursive: true, force: true });
}
