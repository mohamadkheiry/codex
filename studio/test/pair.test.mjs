import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { connect } from "node:tls";
import { setTimeout as sleep } from "node:timers/promises";
import { PairLink } from "../pair.mjs";

const address = "127.0.0.1";
const status = (link) => link.action({ action: "status" });

function link(t, options = {}) {
  const instance = new PairLink({ allowLoopback: true, ...options });
  t.after(() => instance.close());
  return instance;
}

async function until(instance, phase) {
  const end = Date.now() + 10_000;
  do {
    const s = await status(instance);
    if (s.phase === phase) return s;
    if (s.phase === "closed") assert.fail(s.error || "Disconnected");
    await sleep(10);
  } while (Date.now() < end);
  assert.fail("Timed out waiting for " + phase);
}

async function invitation(host) {
  const state = await host.action({ action: "host", address });
  assert.equal(state.phase, "showing", state.error);
  assert.ok(
    /^cs1\|127\.0\.0\.1\|\d{4,5}\|[0-9a-f]{64}\|[0-9a-f]{32}$/.test(state.qr),
  );
  assert.ok(state.seconds > 0 && state.seconds <= 120);
  return state.qr;
}

async function waiting(t, options) {
  const host = link(t, options),
    guest = link(t);
  const qr = await invitation(host);
  await guest.action({ action: "join", qr });
  const a = await until(host, "confirm");
  const b = await until(guest, "waiting");
  assert.ok(!a.qr && !b.qr && /^\d{6}$/.test(a.pin) && a.pin === b.pin);
  return { host, guest, qr, pin: a.pin };
}

async function paired(t, options) {
  const pair = await waiting(t, options);
  const result = await pair.host.action({ action: "allow", pin: pair.pin });
  assert.equal(result.phase, "linked");
  assert.ok(
    !result.pin && !result.qr && result.seconds > 0 && result.seconds <= 1800,
  );
  await until(pair.guest, "linked");
  return pair;
}

test("production only accepts local interfaces and strict private IPv4 invites", async (t) => {
  const p = new PairLink();
  t.after(() => p.close());
  assert.equal((await status(p)).phase, "idle");
  const addresses = (await status(p)).addresses;
  const override = { allowLoopback: true };
  for (const ip of [
    address,
    "0.0.0.0",
    "localhost",
    "::1",
    "192.168.01.01",
    "8.8.8.8",
    "169.254.1.1",
    "172.32.0.2",
    ...addresses,
  ]) {
    const qr = ["cs1", ip, 4444, "0".repeat(64), "0".repeat(32)].join("|");
    const result = await p.action({ action: "join", qr, ...override });
    assert.equal(result.phase, "closed");
    assert.ok(result.error);
  }
  assert.equal(
    (await p.action({ action: "host", address, ...override })).phase,
    "closed",
  );
  for (const port of ["80", "1023", "01234", "65536", "12e3"]) {
    const qr = ["cs1", "10.1.2.3", port, "0".repeat(64), "0".repeat(32)].join(
      "|",
    );
    assert.equal((await p.action({ action: "join", qr })).phase, "closed");
  }
});

test("exact UTF-8 data both ways, one-use invitation, only status drains", async (t) => {
  const { host, guest, qr } = await paired(t);
  const replay = link(t);
  await replay.action({ action: "join", qr });
  await until(replay, "closed");
  const payload = JSON.stringify({ type: "hello", text: "سلام\n📁" });
  const other = "ب".repeat(80 * 1024);
  await guest.action({ action: "send", text: payload });
  await sleep(50);
  assert.deepEqual(
    (await host.action({ action: "send", text: other })).incoming,
    [],
  );
  for (const [receiver, expected] of [
    [host, payload],
    [guest, other],
  ]) {
    let incoming = [];
    for (let i = 0; i < 200 && !incoming.length; i++) {
      await sleep(10);
      incoming = (await status(receiver)).incoming;
    }
    assert.ok(incoming.length === 1 && incoming[0] === expected);
    assert.deepEqual((await status(receiver)).incoming, []);
  }
  await guest.action({ action: "close" });
  const ended = await until(host, "closed");
  assert.ok(!ended.pin && !ended.qr && !ended.incoming.length);
});

test("wrong PIN revokes both sides before data is permitted", async (t) => {
  const { host, guest, pin } = await waiting(t);
  const wrong = pin === "000000" ? "999999" : "000000";
  assert.equal(
    (await host.action({ action: "allow", pin: wrong })).phase,
    "closed",
  );
  await until(guest, "closed");
  assert.equal((await host.action({ action: "allow", pin })).phase, "closed");
});

test("guest refuses a different leaf fingerprint", async (t) => {
  const host = link(t),
    guest = link(t);
  const fields = (await invitation(host)).split("|");
  fields[3] = "0".repeat(64);
  await guest.action({ action: "join", qr: fields.join("|") });
  assert.match((await until(guest, "closed")).error, /certificate/);
  const result = await until(host, "closed");
  assert.ok(!result.pin && !result.qr && !result.incoming.length);
});

test("unknown invitation token tears down the link", async (t) => {
  const host = link(t),
    guest = link(t);
  const fields = (await invitation(host)).split("|");
  fields[4] = "0".repeat(32);
  await guest.action({ action: "join", qr: fields.join("|") });
  assert.match((await until(host, "closed")).error, /rejected/);
  await until(guest, "closed");
});

test("invitation and linked session expire without polling", async (t) => {
  const host = link(t, { invitationMs: 150 });
  const qr = await invitation(host);
  await sleep(250);
  const ended = await status(host);
  assert.equal(ended.phase, "closed");
  assert.ok(!ended.qr);
  const late = link(t);
  await late.action({ action: "join", qr });
  await until(late, "closed");
  const pair = await paired(t, { sessionMs: 600 });
  await until(pair.guest, "closed");
  assert.equal((await status(pair.host)).phase, "closed");
});

test("cancel while generating leaves no delayed listener", async (t) => {
  const p = link(t);
  const pending = p.action({ action: "host", address });
  p.close();
  await pending;
  assert.equal((await status(p)).phase, "closed");
});

test("message and queue bounds revoke both endpoints", async (t) => {
  const { host, guest } = await paired(t);
  const result = await guest.action({
    action: "send",
    text: "ب".repeat(80 * 1024 + 1),
  });
  assert.equal(result.phase, "closed");
  await until(host, "closed");
  const second = await paired(t);
  for (let i = 0; i < 33; i++)
    await second.host.action({ action: "send", text: "x" });
  await until(second.host, "closed");
  assert.deepEqual((await status(second.guest)).incoming, []);
});

async function rawPeer(t, host) {
  const [, ip, port, hash, nonce] = (await invitation(host)).split("|");
  const socket = connect({
    host: ip,
    port: Number(port),
    rejectUnauthorized: false,
  });
  t.after(() => socket.destroy());
  socket.on("error", () => {});
  await once(socket, "secureConnect");
  assert.ok(
    socket
      .getPeerCertificate()
      .fingerprint256.replaceAll(":", "")
      .toLowerCase() === hash,
  );
  return { socket, nonce };
}

test("fragmented hello works, pre-approval data cannot enter queue", async (t) => {
  const host = link(t);
  const { socket, nonce } = await rawPeer(t, host);
  const hello = JSON.stringify({ type: "hello", nonce, pin: "000012" });
  socket.write(hello.slice(0, 5));
  await sleep(20);
  socket.write(hello.slice(5) + "\n");
  await until(host, "confirm");
  socket.write(JSON.stringify({ type: "data", text: "early" }) + "\n");
  assert.deepEqual((await until(host, "closed")).incoming, []);
});

test("oversized unterminated input is rejected before decoding", async (t) => {
  const host = link(t);
  const { socket } = await rawPeer(t, host);
  socket.write(Buffer.alloc(512 * 1024, 97));
  await until(host, "closed");
});
