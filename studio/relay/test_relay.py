"""Loopback-only tests. Run with python -B -m unittest discover -s studio/relay."""

import asyncio
import unittest

from relay import Limits, Quota, Relay


KEY = b"0123456789abcdef" * 2
HOST = b"CS2 H " + KEY + b"\n"
GUEST = b"CS2 G " + KEY + b"\n"
SECOND = b"CS2 H " + b"a" * 32 + b"\n"
SECOND_GUEST = b"CS2 G " + b"a" * 32 + b"\n"


class RelayTests(unittest.IsolatedAsyncioTestCase):
    async def start(self, **limits):
        self.errors = []
        loop = asyncio.get_running_loop()
        loop.set_debug(False)
        loop.set_exception_handler(
            lambda _, context: self.errors.append(context["message"])
        )
        self.writers = []
        self.relay = Relay(Limits(**limits))
        self.server = await self.relay.listen("127.0.0.1", 0)
        self.address = self.server.sockets[0].getsockname()

    async def asyncTearDown(self):
        self.server.close()
        for writer in self.writers:
            writer.close()
        for client in tuple(self.relay.clients):
            client.disconnect()
        await asyncio.wait_for(self.server.wait_closed(), 5)
        await self.idle()
        self.assertEqual(self.errors, [])

    async def idle(self):
        async def drained():
            while self.relay.clients:
                await asyncio.sleep(0.01)

        await asyncio.wait_for(drained(), 5)
        for q in (
            self.relay.connections,
            self.relay.handshakes,
            self.relay.invitations,
        ):
            self.assertEqual((q.total, dict(q.counts)), (0, {}))
        self.assertFalse(any(self.relay.rooms.values()))

    async def connect(self, data=b""):
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(*self.address), 5
        )
        self.writers.append(writer)
        if data:
            writer.write(data)
        return reader, writer

    async def read(self, reader, expected):
        result = await asyncio.wait_for(reader.readexactly(len(expected)), 5)
        self.assertEqual(result, expected)

    async def closed(self, reader):
        try:
            self.assertEqual(await asyncio.wait_for(reader.read(1), 5), b"")
        except ConnectionResetError:
            pass

    async def host(self, data=HOST):
        reader, writer = await self.connect(data)
        await self.read(reader, b"R")
        return reader, writer

    async def pair(self):
        host = await self.host()
        guest = await self.connect(GUEST)
        await self.read(guest[0], b"P")
        return host, guest

    async def test_exact_acks_fragmented_header_and_pipelined_tls(self):
        await self.start()
        h, hw = await self.connect(HOST[:8])
        await asyncio.sleep(0.02)
        hw.write(HOST[8:])
        await self.read(h, b"R")
        with self.assertRaises(asyncio.TimeoutError):
            await asyncio.wait_for(h.read(1), 0.05)
        payload = b"\x16\x03\x03\x00\x06\xfa\x00\n\xff\x00\x10"
        g, gw = await self.connect(GUEST + payload)
        await self.read(g, b"P")
        await self.read(h, payload)
        hw.write(payload[::-1])
        await self.read(g, payload[::-1])
        gw.close()
        await self.closed(h)
        await self.idle()

    async def test_binary_bidirectional_backpressure_and_final_bytes(self):
        await self.start()
        (h, hw), (g, gw) = await self.pair()
        one = bytes(range(256)) * 8192
        two = one[::-1]
        hw.write(one)
        gw.write(two)
        await asyncio.gather(self.read(g, one), self.read(h, two))
        hw.write(b"final\x00\n")
        hw.close()
        await self.read(g, b"final\x00\n")
        await self.closed(g)
        await self.idle()

    async def test_invalid_or_unknown_headers_are_silent(self):
        await self.start()
        for data in (
            GUEST,
            HOST.upper(),
            HOST[:-1] + b"\r\n",
            HOST.replace(b"H ", b"X "),
            HOST[:10] + b"\n",
            HOST[:-1] + b"a\n",
            b"X" * 4096,
        ):
            reader, _ = await self.connect(data)
            await self.closed(reader)
        await self.idle()
        self.assertEqual(self.relay.rooms, {})

    async def test_early_host_or_partial_header_cancel_releases_slots(self):
        await self.start(handshakes=(1, 1), invitations=(1, 1))
        _, partial = await self.connect(b"CS2")
        partial.close()
        await self.idle()
        _, hw = await self.host()
        hw.close()
        await self.idle()
        for data in (GUEST, HOST):
            reader, _ = await self.connect(data)
            await self.closed(reader)
        await self.host(SECOND)

    async def test_unpaired_host_must_wait_for_guest(self):
        await self.start()
        h, hw = await self.host()
        hw.write(b"unexpected")
        await self.closed(h)
        await self.idle()

    async def test_concurrent_rooms_are_isolated(self):
        await self.start()
        (a, aw), (b, bw) = await asyncio.gather(self.host(), self.host(SECOND))
        y, yw = await self.connect(SECOND_GUEST + b"B")
        x, xw = await self.connect(GUEST + b"A")
        await asyncio.gather(self.read(a, b"A"), self.read(b, b"B"))
        bw.write(b"2")
        aw.write(b"1")
        await asyncio.gather(self.read(x, b"P1"), self.read(y, b"P2"))
        xw.close()
        await self.closed(a)
        yw.write(b"still linked")
        await self.read(b, b"still linked")
        yw.close()
        await self.idle()

    async def test_guest_cancel_before_reading_ack(self):
        await self.start()
        h, _ = await self.host()
        _, gw = await self.connect(GUEST)
        gw.close()
        await self.closed(h)
        await self.idle()

    async def test_host_and_guest_races_only_one_winner_each(self):
        await self.start()

        async def race(data, ack):
            clients = await asyncio.gather(self.connect(data), self.connect(data))
            results = await asyncio.wait_for(
                asyncio.gather(*(r.read(1) for r, _ in clients)), 5
            )
            self.assertCountEqual(results, [ack, b""])
            return clients[results.index(ack)]

        h, hw = await race(HOST, b"R")
        g, gw = await race(GUEST, b"P")
        for data in (HOST, GUEST):
            rejected, _ = await self.connect(data)
            await self.closed(rejected)
        gw.write(b"guest")
        await self.read(h, b"guest")
        hw.close()
        await self.closed(g)
        await self.idle()
        for data in (HOST, GUEST):
            replay, _ = await self.connect(data)
            await self.closed(replay)

    async def test_header_and_invitation_timeouts_and_tombstone_cleanup(self):
        await self.start(header_seconds=0.15, invitation_seconds=0.2)
        partial, _ = await self.connect(b"CS2")
        await self.closed(partial)
        host, _ = await self.host()
        await self.closed(host)
        guest, _ = await self.connect(GUEST)
        await self.closed(guest)
        await self.idle()
        await asyncio.sleep(0.25)
        self.assertEqual(self.relay.rooms, {})

    async def test_session_timeout_closes_both_sides(self):
        await self.start(session_seconds=0.15)
        (h, _), (g, _) = await self.pair()
        await asyncio.gather(self.closed(h), self.closed(g))
        await self.idle()

    async def test_combined_byte_limit(self):
        await self.start(session_bytes=7)
        (h, hw), (g, gw) = await self.pair()
        hw.write(b"123")
        await self.read(g, b"123")
        gw.write(b"456789")
        await self.read(h, b"4567")
        await asyncio.gather(self.closed(h), self.closed(g))
        await self.idle()

    async def test_header_waiting_and_connection_quotas(self):
        await self.start(handshakes=(2, 1), invitations=(2, 1), connections=(2, 3))
        h, hw = await self.connect(b"CS2 ")
        excess, _ = await self.connect()
        await self.closed(excess)
        await self.wait_count(1)
        hw.write(HOST[4:])
        await self.read(h, b"R")
        busy, _ = await self.connect(SECOND)
        await self.closed(busy)
        await self.wait_count(1)
        guest, _ = await self.connect(GUEST)
        await self.read(guest, b"P")
        excess, _ = await self.connect()
        await self.closed(excess)
        hw.close()
        await self.idle()

    async def wait_count(self, count):
        async def ready():
            while self.relay.connections.total != count:
                await asyncio.sleep(0.01)

        await asyncio.wait_for(ready(), 5)

    async def test_rate_limit_survives_disconnect(self):
        await self.start(starts_per_minute=(10, 2))
        for _ in range(2):
            reader, _ = await self.connect(GUEST)
            await self.closed(reader)
        await self.idle()
        rejected, _ = await self.connect()
        await self.closed(rejected)
        self.assertEqual(self.relay.starts.total, 2)


class QuotaTests(unittest.TestCase):
    def test_address_and_aggregate_limits(self):
        quota = Quota((2, 1))
        quota.take("A")
        self.assertFalse(quota.available("A"))
        self.assertTrue(quota.available("B"))
        quota.take("B")
        self.assertFalse(quota.available("C"))
        quota.release("A")
        self.assertTrue(quota.available("C"))
        quota.release("B")
        self.assertEqual(quota.counts, {})


if __name__ == "__main__":
    unittest.main()
