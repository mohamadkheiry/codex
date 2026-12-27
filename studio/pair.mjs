import {
  createHash,
  generateKeyPair,
  randomBytes,
  randomInt,
  timingSafeEqual,
  X509Certificate,
} from "node:crypto";
import { once } from "node:events";
import { createConnection, isIPv4 } from "node:net";
import { networkInterfaces } from "node:os";
import {
  connect,
  createSecureContext,
  createServer,
  TLSSocket,
} from "node:tls";
import { relayEndpoint } from "./relay-config.mjs";
import { promisify } from "node:util";
import forge from "node-forge";

const INVITE_MS = 120_000;
const LINK_MS = 30 * 60_000;
const HANDSHAKE_MS = 12_000;
const MAX_FRAME = 512 * 1024;
const MAX_TEXT = 160 * 1024;
const MAX_QUEUE = 1024 * 1024;
const RELAY_ERROR =
  "Couldn’t link the devices. Check your Internet connection and try again.";
const generate = promisify(generateKeyPair);
const decoder = new TextDecoder("utf-8", { fatal: true });

function privateIPv4(ip) {
  if (typeof ip !== "string" || !isIPv4(ip)) return false;
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
  );
}

function localAddresses(loopback) {
  const preferred = [],
    other = [];
  for (const [name, group] of Object.entries(networkInterfaces())) {
    const virtual =
      /docker|vmware|virtual|vethernet|wsl|tun\d|vpn|tailscale|vbox/i.test(
        name,
      );
    for (const { address, internal } of group ?? []) {
      if (!internal && privateIPv4(address))
        (virtual ? other : preferred).push(address);
    }
  }
  if (loopback) other.push("127.0.0.1");
  return [...new Set([...preferred, ...other])];
}

// Each invitation has a fresh TLS key. Key generation runs outside the event loop.
async function identity(ip) {
  const { privateKey, publicKey } = await generate("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  const { pki, md } = forge;
  const cert = pki.createCertificate();
  cert.publicKey = pki.publicKeyFromPem(publicKey);
  cert.serialNumber = "01" + randomBytes(15).toString("hex");
  cert.validity.notBefore = new Date(Date.now() - 300_000);
  cert.validity.notAfter = new Date(Date.now() + 3_600_000);
  cert.setSubject([{ name: "commonName", value: "Codex Studio" }]);
  cert.setIssuer(cert.subject.attributes);
  cert.setExtensions([
    { name: "basicConstraints", cA: false },
    { name: "keyUsage", digitalSignature: true, keyEncipherment: true },
    { name: "extKeyUsage", serverAuth: true },
    { name: "subjectAltName", altNames: [{ type: 7, ip }] },
  ]);
  cert.sign(pki.privateKeyFromPem(privateKey), md.sha256.create());
  const pem = pki.certificateToPem(cert);
  return { cert: pem, key: privateKey };
}

function fingerprint(raw) {
  return createHash("sha256").update(raw).digest();
}

function validPin(value) {
  return typeof value === "string" && /^[0-9]{6}$/.test(value);
}

function validText(text) {
  return typeof text === "string" && Buffer.byteLength(text) <= MAX_TEXT;
}

function shape(msg, type, count) {
  return msg?.type === type && Object.keys(msg).length === count;
}

/** One in-memory link per Studio instance. The peer can only exchange bounded strings. */
export class PairLink {
  #session = { phase: "idle", role: "host" };
  #loopback;
  #inviteMs;
  #linkMs;
  #issuing = false;
  #relay;

  // Constructor-only overrides for tests. Never read them from a pairing request.
  constructor({
    allowLoopback = false,
    invitationMs = INVITE_MS,
    sessionMs = LINK_MS,
    relay = relayEndpoint(),
  } = {}) {
    this.#relay = relay;
    this.#loopback = allowLoopback === true;
    this.#inviteMs = Math.min(invitationMs, INVITE_MS);
    this.#linkMs = Math.min(sessionMs, LINK_MS);
  }

  #drop(s, error) {
    if (s !== this.#session) return;
    this.#session = {
      phase: "closed",
      role: s.role,
      transport: s.transport,
      error,
    };
    clearTimeout(s.timer);
    clearTimeout(s.handshake);
    s.listener?.abort();
    s.socket?.destroy();
    s.raw?.destroy();
  }

  close() {
    this.#drop(this.#session);
  }

  #phase(s, phase, ms) {
    clearTimeout(s.timer);
    s.phase = phase;
    s.deadline = Date.now() + ms;
    s.timer = setTimeout(() => this.#drop(s, "Pairing expired."), ms);
    s.timer.unref();
  }

  #active(s) {
    if (s !== this.#session) return false;
    if (s.deadline && Date.now() >= s.deadline)
      this.#drop(s, "Pairing expired.");
    return s === this.#session;
  }

  #peer(ip, local) {
    if (this.#loopback && ip === "127.0.0.1") return true;
    return privateIPv4(ip) && !local.includes(ip);
  }

  async #host(s, address, local) {
    const ip = address ?? local[0];
    if (!ip || !local.includes(ip)) {
      this.#drop(s, "Choose a local Wi-Fi or Ethernet address.");
      return;
    }
    const credentials = await identity(ip);
    if (!this.#active(s)) return;
    const hash = fingerprint(
      new X509Certificate(credentials.cert).raw,
    ).toString("hex");
    const server = createServer({
      ...credentials,
      minVersion: "TLSv1.2",
      handshakeTimeout: HANDSHAKE_MS,
    });
    server.maxConnections = 1;
    const failed = () => this.#drop(s, "Could not accept the pairing request.");
    server.on("error", failed);
    server.on("tlsClientError", failed);
    server.on("connection", (raw) => {
      if (!this.#active(s) || s.raw || !this.#peer(raw.remoteAddress, local)) {
        raw.destroy();
        return;
      }
      s.raw = raw;
      raw.on("error", failed);
      raw.on("close", () => this.#drop(s));
      s.handshake = setTimeout(failed, HANDSHAKE_MS);
    });
    server.on("secureConnection", (socket) => {
      if (!this.#active(s) || s.phase !== "showing" || s.socket) {
        socket.destroy();
        return;
      }
      s.socket = socket;
      this.#watch(s);
    });
    s.listener = new AbortController();
    const { signal } = s.listener;
    server.listen({ host: ip, port: 0, exclusive: true, signal });
    await once(server, "listening", { signal });
    if (!this.#active(s)) return;
    const { port } = server.address();
    if (port < 1024) return failed();
    s.nonce = randomBytes(16).toString("hex");
    s.qr = ["cs1", ip, port, hash, s.nonce].join("|");
    this.#phase(s, "showing", this.#inviteMs);
  }

  // Only a random routing identifier precedes the end-to-end TLS stream.
  // Expiry and cancellation destroy the raw socket even before registration.
  async #route(s, room) {
    s.transport = "internet";
    if (!this.#relay) throw Error();
    const host = s.role === "host";
    const raw = (s.raw = createConnection(this.#relay));
    raw.setNoDelay(true);
    raw.setKeepAlive(true, 15_000);
    raw.on("error", () => this.#drop(s, RELAY_ERROR));
    raw.on("close", () =>
      this.#drop(s, s.phase === "linked" ? undefined : RELAY_ERROR),
    );
    await new Promise((resolve, reject) => {
      raw.once("close", reject);
      raw.once("data", (chunk) => {
        raw.off("close", reject);
        raw.pause();
        if (chunk.length === 1 && chunk[0] === (host ? 82 : 80)) resolve();
        else reject(Error());
      });
      raw.write(`CS2 ${host ? "H" : "G"} ${room}\n`, "ascii");
    });
    return raw;
  }

  async #internetHost(s) {
    s.transport = "internet";
    if (!this.#relay) throw Error();
    const credentials = await identity("127.0.0.1");
    if (!this.#active(s)) return;
    const room = randomBytes(16).toString("hex");
    const raw = await this.#route(s, room);
    if (!this.#active(s)) return;
    const socket = (s.socket = new TLSSocket(raw, {
      isServer: true,
      secureContext: createSecureContext({
        ...credentials,
        minVersion: "TLSv1.2",
      }),
    }));
    socket.on("error", () => this.#drop(s, RELAY_ERROR));
    socket.on("close", () =>
      this.#drop(s, s.phase === "linked" ? undefined : RELAY_ERROR),
    );
    socket.once("secure", () => {
      if (!this.#active(s)) return;
      s.handshake = setTimeout(() => this.#drop(s, RELAY_ERROR), HANDSHAKE_MS);
      this.#watch(s);
    });
    const hash = fingerprint(
      new X509Certificate(credentials.cert).raw,
    ).toString("hex");
    s.nonce = randomBytes(16).toString("hex");
    s.qr = ["cs2", room, hash, s.nonce].join("|");
    this.#phase(s, "showing", this.#inviteMs);
  }

  async #join(s, qr, local) {
    const fields =
      typeof qr === "string" && qr.length <= 160 ? qr.split("|") : [];
    const [version, host, port] = fields;
    const [hash, nonce] = fields.slice(-2);
    let target;
    if (version === "cs2") {
      s.transport = "internet";
      if (!/^cs2\|[a-f0-9]{32}\|[a-f0-9]{64}\|[a-f0-9]{32}$/.test(qr))
        throw Error();
      target = { socket: await this.#route(s, host) };
      if (!this.#active(s)) return;
    } else if (
      fields.length !== 5 ||
      version !== "cs1" ||
      !this.#peer(host, local) ||
      !/^[1-9]\d{3,4}$/.test(port) ||
      Number(port) < 1024 ||
      Number(port) > 65535 ||
      !/^[a-f0-9]{64}$/.test(hash) ||
      !/^[a-f0-9]{32}$/.test(nonce)
    ) {
      this.#drop(
        s,
        "Use a fresh pairing code from another device on the local network.",
      );
      return;
    } else target = { host, port: Number(port), family: 4 };

    // The QR authenticates the self-signed leaf. Never send even the hello before this check.
    const socket = connect({
      ...target,
      minVersion: "TLSv1.2",
      rejectUnauthorized: false,
    });
    s.socket = socket;
    socket.on("error", () => this.#drop(s, "Could not connect to the host."));
    socket.on("close", () => this.#drop(s));
    socket.once("secureConnect", () => {
      if (!this.#active(s)) return;
      const raw = socket.getPeerCertificate()?.raw;
      if (
        !raw ||
        !timingSafeEqual(fingerprint(raw), Buffer.from(hash, "hex"))
      ) {
        this.#drop(s, "Host certificate does not match the pairing code.");
        return;
      }
      this.#watch(s);
      s.pin = randomInt(1_000_000).toString().padStart(6, "0");
      this.#write(s, { type: "hello", nonce, pin: s.pin });
    });
  }

  #watch(s) {
    const socket = s.socket;
    socket.disableRenegotiation();
    socket.setNoDelay(true);
    socket.setKeepAlive(true, 15_000);
    if (s.role === "host") {
      socket.on("error", () => this.#drop(s, "Pairing connection failed."));
      socket.on("close", () => this.#drop(s));
    }
    const frame = Buffer.alloc(MAX_FRAME);
    let used = 0;
    socket.on("data", (chunk) => {
      try {
        let start = 0;
        while (start < chunk.length && this.#active(s)) {
          const newline = chunk.indexOf(10, start);
          const end = newline < 0 ? chunk.length : newline;
          if (used + end - start >= MAX_FRAME) throw Error();
          used += chunk.copy(frame, used, start, end);
          if (newline < 0) return;
          const msg = JSON.parse(decoder.decode(frame.subarray(0, used)));
          used = 0;
          start = end + 1;
          this.#receive(s, msg);
        }
      } catch {
        this.#drop(s, "Invalid pairing message.");
      }
    });
  }

  #write(s, msg) {
    const data = Buffer.from(JSON.stringify(msg) + "\n");
    if (
      data.length > MAX_FRAME ||
      !s.socket?.writable ||
      s.socket.writableLength + data.length > MAX_QUEUE
    ) {
      this.#drop(s, "Pairing message too large or connection unavailable.");
      return;
    }
    s.socket.write(data);
  }

  #receive(s, msg) {
    if (
      s.phase === "showing" &&
      shape(msg, "hello", 3) &&
      validPin(msg.pin) &&
      typeof msg.nonce === "string" &&
      /^[0-9a-f]{32}$/.test(msg.nonce) &&
      timingSafeEqual(Buffer.from(msg.nonce), Buffer.from(s.nonce))
    ) {
      clearTimeout(s.handshake);
      s.listener?.abort(); // Stop accepting LAN connections without closing the approved socket.
      delete s.qr;
      delete s.nonce;
      s.pin = msg.pin;
      this.#phase(s, "confirm", this.#inviteMs);
      this.#write(s, { type: "pending" });
    } else if (
      s.role === "guest" &&
      s.phase === "connecting" &&
      shape(msg, "pending", 1)
    ) {
      this.#phase(s, "waiting", this.#inviteMs);
    } else if (s.phase === "waiting" && shape(msg, "allow", 1)) {
      delete s.pin;
      this.#phase(s, "linked", this.#linkMs);
    } else if (
      s.phase === "linked" &&
      shape(msg, "data", 2) &&
      validText(msg.text)
    ) {
      s.bytes += Buffer.byteLength(msg.text);
      if (s.queue.length >= 32 || s.bytes > MAX_QUEUE) throw Error();
      s.queue.push(msg.text);
    } else {
      this.#drop(s, "Pairing request rejected.");
    }
  }

  async action(b) {
    const local = localAddresses(this.#loopback);
    this.#active(this.#session);
    let s = this.#session;
    try {
      switch (b?.action) {
        case "host":
        case "join": {
          if (b.action === "host" && this.#issuing) break;
          this.close();
          s = this.#session = {
            role: b.action === "host" ? "host" : "guest",
            queue: [],
            bytes: 0,
          };
          this.#phase(s, "connecting", HANDSHAKE_MS);
          if (s.role === "host") {
            this.#issuing = true;
            try {
              if (b.internet === true) await this.#internetHost(s);
              else await this.#host(s, b.address, local);
            } finally {
              this.#issuing = false;
            }
          } else await this.#join(s, b.qr, local);
          break;
        }
        case "allow":
          if (
            s.phase !== "confirm" ||
            !validPin(b.pin) ||
            !timingSafeEqual(Buffer.from(s.pin), Buffer.from(b.pin))
          ) {
            this.#drop(s, "Pairing code not confirmed.");
            break;
          }
          delete s.pin;
          this.#phase(s, "linked", this.#linkMs);
          this.#write(s, { type: "allow" });
          break;
        case "send":
          if (s.phase !== "linked" || !validText(b.text)) {
            this.#drop(s, "Connect first and send at most 160 KiB of text.");
            break;
          }
          this.#write(s, { type: "data", text: b.text });
          break;
        case "close":
          this.close();
          break;
        case "status":
          break;
        default:
          this.#drop(s, "Unknown pairing action.");
      }
    } catch {
      this.#drop(
        s,
        s.transport === "internet"
          ? RELAY_ERROR
          : "Could not start pairing on this network.",
      );
    }
    s = this.#session;
    const result = {
      phase: s.phase,
      role: s.role,
      addresses: local,
      internet: Boolean(this.#relay),
      transport: s.transport || "local",
      incoming: [],
    };
    if (s.phase === "showing") result.qr = s.qr;
    if (s.phase === "confirm" || s.phase === "waiting") result.pin = s.pin;
    if (s.error) result.error = s.error;
    if (s.deadline)
      result.seconds = Math.ceil(Math.max(0, s.deadline - Date.now()) / 1000);
    if (b?.action === "status" && s.phase === "linked") {
      result.incoming = s.queue;
      s.queue = [];
      s.bytes = 0;
    }
    return result;
  }
}
