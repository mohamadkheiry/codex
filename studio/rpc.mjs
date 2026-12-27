import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, delimiter, isAbsolute } from "node:path";
import { createInterface } from "node:readline";
import { EventEmitter } from "node:events";
import { homedir } from "node:os";
import { createRequire } from "node:module";

const { version } = createRequire(import.meta.url)("./package.json");

export function cliPath() {
  const win = process.platform === "win32";
  if (process.env.CODEX_BIN) return process.env.CODEX_BIN;
  const dirs = [
    ...(process.env.PATH || "").split(delimiter),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    join(homedir(), ".local", "bin"),
  ];
  if (win && process.env.LOCALAPPDATA) {
    const base = join(process.env.LOCALAPPDATA, "OpenAI", "Codex", "bin");
    try {
      dirs.push(...readdirSync(base).map((d) => join(base, d)));
    } catch {}
  }
  for (const d of dirs) {
    if (!isAbsolute(d)) continue;
    const exe = join(d, win ? "codex.exe" : "codex");
    if (existsSync(exe)) return exe;
    if (win) {
      const triple =
        (process.arch === "arm64" ? "aarch64" : "x86_64") + "-pc-windows-msvc";
      const pkg = join(d, "node_modules", "@openai", "codex");
      for (const root of [
        pkg,
        join(pkg, "node_modules", "@openai", "codex-win32-" + process.arch),
      ]) {
        const bin = join(root, "vendor", triple, "codex", "codex.exe");
        if (existsSync(bin)) return bin;
      }
    }
  }
  throw Error(
    "Install Codex CLI or set CODEX_BIN to its executable, then restart Studio.",
  );
}

export class Client extends EventEmitter {
  pending = new Map();
  seq = 0;
  dead = false;
  constructor(
    cwd,
    launch = () =>
      spawn(cliPath(), ["app-server", "--listen", "stdio://"], {
        cwd,
        windowsHide: true,
        stdio: ["pipe", "pipe", "ignore"],
      }),
  ) {
    super();
    this.proc = launch();
    const fail = (e) => this.dispose(e);
    this.proc.once("error", fail);
    this.proc.stdin.on("error", fail);
    this.proc.stdout.on("error", fail);
    const lines = createInterface({
      input: this.proc.stdout,
      crlfDelay: Infinity,
    });
    lines.on("line", (line) => {
      let m;
      try {
        m = JSON.parse(line);
      } catch {
        return;
      }
      if (m.method) {
        if (m.id != null) {
          if (!this.emit("request", m)) this.refuse(m.id);
        } else this.emit("event", m);
      } else if (m.id != null) {
        const entry = this.pending.get(m.id);
        if (!entry) return;
        this.pending.delete(m.id);
        clearTimeout(entry.timer);
        if (m.error) entry.reject(Error(m.error.message));
        else entry.resolve(m.result);
      }
    });
    lines.on("close", () =>
      fail(Error("Codex disconnected. Please reconnect.")),
    );
    this.ready = this.call("initialize", {
      clientInfo: {
        name: "codex_studio_local",
        title: "Studio",
        version,
      },
      capabilities: { experimentalApi: false },
    }).then((result) => {
      this.send({ method: "initialized" });
      return result;
    });
  }
  send(data) {
    if (!this.dead) this.proc.stdin.write(JSON.stringify(data) + "\n");
  }
  refuse(id) {
    this.send({
      id,
      error: { code: -32601, message: "Request not supported by this client" },
    });
  }
  call(method, params) {
    if (this.dead) return Promise.reject(Error("Codex disconnected."));
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(Error("Codex timed out on " + method));
      }, 45000);
      this.pending.set(id, { resolve, reject, timer });
      this.send({ id, method, params });
    });
  }
  dispose(err = Error("Session closed")) {
    if (this.dead) return;
    this.dead = true;
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(err);
    }
    this.pending.clear();
    this.emit("disconnect", err);
    if (this.proc.exitCode != null || !this.proc.pid) return;
    return new Promise((resolve) => {
      // Give app-server a chance to release its session files and children on EOF.
      const timer = setTimeout(() => this.proc.kill(), 3000);
      this.proc.once("close", () => {
        clearTimeout(timer);
        resolve();
      });
      this.proc.stdin.end();
    });
  }
}
