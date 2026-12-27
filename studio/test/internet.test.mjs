import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { PairLink } from "../pair.mjs";
import { relayEndpoint } from "../relay-config.mjs";

const status = (peer) => peer.action({ action: "status" });
async function wait(peer, phase, text) {
  const end = Date.now() + 12000;
  while (Date.now() < end) {
    const s = await status(peer);
    if (s.phase === phase && (!text || s.incoming.includes(text))) return s;
    if (s.phase === "closed") assert.fail(s.error || "Disconnected");
    await sleep(20);
  }
  assert.fail("Timed out waiting for " + phase);
}

// A transparent local wire records only what the routing service could see.
// An explicit opt-in integration run can also exercise the deployed relay.
async function bridge(t) {
  if (process.env.STUDIO_LIVE_TEST === "1") {
    const endpoint = relayEndpoint();
    assert.ok(endpoint);
    return { endpoint };
  }
  const bytes = [],
    sockets = new Set(),
    rooms = new Map();
  const server = createServer((s) => {
    sockets.add(s);
    s.on("error", () => {});
    s.once("data", (chunk) => {
      const match = /^CS2 ([HG]) ([a-f0-9]{32})\n$/.exec(
        chunk.toString("ascii"),
      );
      if (!match) return s.destroy();
      const [, role, id] = match;
      s.on("data", (b) => bytes.push(b));
      if (role === "H") {
        rooms.set(id, s);
        s.on("close", () => rooms.delete(id));
        s.write("R");
      } else {
        const h = rooms.get(id);
        if (!h) return s.destroy();
        rooms.delete(id);
        s.write("P");
        s.pipe(h).pipe(s);
      }
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    for (const s of sockets) s.destroy();
    server.close();
  });
  return {
    endpoint: { host: "127.0.0.1", port: server.address().port },
    bytes,
  };
}

async function start(t) {
  const { endpoint, bytes } = await bridge(t);
  const host = new PairLink({ relay: endpoint });
  const guest = new PairLink({ relay: endpoint });
  t.after(() => {
    guest.close();
    host.close();
  });
  const invite = await host.action({ action: "host", internet: true });
  assert.equal(invite.phase, "showing", invite.error);
  assert.equal(invite.transport, "internet");
  assert.ok(/^cs2\|[a-f0-9]{32}\|[a-f0-9]{64}\|[a-f0-9]{32}$/.test(invite.qr));
  return { host, guest, qr: invite.qr, bytes };
}

test("no build configuration or malformed invite cannot enable Internet mode", async () => {
  const peer = new PairLink({ relay: null });
  assert.equal((await status(peer)).internet, false);
  assert.throws(() => relayEndpoint("bad", "8443"));
  assert.throws(() => relayEndpoint("127.0.0.1", "65536"));
  assert.equal(
    (await peer.action({ action: "host", internet: true, relay: {} })).phase,
    "closed",
  );
  for (const qr of ["cs2|example.org|80|0", "cs2|" + "a".repeat(130)]) {
    assert.equal((await peer.action({ action: "join", qr })).phase, "closed");
  }
});

test("Internet invitation, consent and TLS in both directions", async (t) => {
  const { host, guest, qr, bytes } = await start(t);
  await guest.action({ action: "join", qr });
  const a = await wait(host, "confirm");
  const b = await wait(guest, "waiting");
  assert.ok(a.pin === b.pin && /^\d{6}$/.test(a.pin));
  assert.equal(b.transport, "internet");
  assert.ok(!a.qr && !b.qr);
  await host.action({ action: "allow", pin: a.pin });
  await wait(guest, "linked");
  const text = "Studio integration test / سلام";
  await guest.action({ action: "send", text });
  await wait(host, "linked", text);
  await host.action({ action: "send", text: text.repeat(1000) });
  await wait(guest, "linked", text.repeat(1000));
  if (bytes) {
    const seen = Buffer.concat(bytes);
    assert.ok(seen.length > text.length * 1000);
    for (const secret of [text, qr.split("|")[3], '"type":"hello"'])
      assert.ok(!seen.includes(secret));
  }
  guest.close();
  await wait(host, "closed");
  await guest.action({ action: "join", qr });
  await wait(guest, "closed");
});

test("Internet guest checks the certificate before sending a hello", async (t) => {
  const { host, guest, qr } = await start(t);
  const fields = qr.split("|");
  fields[2] = "0".repeat(64);
  await guest.action({ action: "join", qr: fields.join("|") });
  assert.match((await wait(guest, "closed")).error, /certificate/);
  assert.ok(!(await wait(host, "closed")).pin);
});

test("Internet routing ID alone cannot authorize a guest", async (t) => {
  const { host, guest, qr } = await start(t);
  const fields = qr.split("|");
  fields[3] = "0".repeat(32);
  await guest.action({ action: "join", qr: fields.join("|") });
  assert.match((await wait(host, "closed")).error, /rejected/);
  await wait(guest, "closed");
});
