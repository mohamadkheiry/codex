"""Single-process Codex Studio TCP rendezvous. Run with Python 3.9+.

The room ID is a random, disposable routing token, distinct from the private
invitation. Clients authenticate each other and use end-to-end TLS after the
one-byte acknowledgements. This service never opens an outbound connection.
"""

import argparse
import asyncio
import ipaddress
import re
import signal
import sys
from collections import Counter
from typing import NamedTuple


HEADER = re.compile(rb"CS2 ([HG]) ([0-9a-f]{32})\n")
HEADER_SIZE = 39


class Limits(NamedTuple):
    header_seconds: float = 5
    invitation_seconds: float = 125
    session_seconds: float = 35 * 60
    session_bytes: int = 32 * 1024 * 1024
    connections: tuple[int, int] = (256, 12)
    handshakes: tuple[int, int] = (64, 4)
    invitations: tuple[int, int] = (96, 4)
    starts_per_minute: tuple[int, int] = (1200, 60)


class Quota:
    """Global and per-address counts, updated on a single event loop."""

    def __init__(self, limits):
        self.maximum, self.per_ip = limits
        self.total = 0
        self.counts = Counter()

    def available(self, ip):
        return self.total < self.maximum and self.counts[ip] < self.per_ip

    def take(self, ip):
        self.total += 1
        self.counts[ip] += 1

    def release(self, ip):
        self.total -= 1
        self.counts[ip] -= 1
        if not self.counts[ip]:
            del self.counts[ip]


class Relay:
    def __init__(self, limits=Limits()):
        self.loop = asyncio.get_running_loop()
        self.limits = limits
        self.starts = Quota(limits.starts_per_minute)
        self.connections = Quota(limits.connections)
        self.handshakes = Quota(limits.handshakes)
        self.invitations = Quota(limits.invitations)
        self.clients = set()
        self.rooms = {}

    async def listen(self, bind="127.0.0.1", port=8443):
        return await self.loop.create_server(lambda: Client(self), bind, port)

    def accept(self, client):
        ip = client.ip
        if not self.starts.available(ip):
            return False
        self.starts.take(ip)
        self.loop.call_later(60, self.starts.release, ip)
        if not self.connections.available(ip) or not self.handshakes.available(ip):
            return False
        self.connections.take(ip)
        self.handshakes.take(ip)
        self.clients.add(client)
        return True

    def register(self, client, role, key, payload):
        # No await between checking a room and claiming it. A guest may send
        # the first TLS record in the same TCP segment as the routing header.
        if role == b"H":
            if (
                payload
                or key in self.rooms
                or not self.invitations.available(client.ip)
            ):
                client.close()
                return
            self.invitations.take(client.ip)
            self.rooms[key] = client.room = Room(self, key, client)
            client.transport.write(b"R")
            return

        room = self.rooms.get(key)
        if room is None or room.guest is not None or room.expired():
            client.close()
            return
        room.pair(client)
        client.transport.write(b"P")
        if payload:
            room.forward(client, payload)


class Room:
    def __init__(self, relay, key, host):
        self.relay = relay
        self.key = key
        self.host = host
        self.guest = None
        self.remaining = relay.limits.session_bytes
        self.deadline = relay.loop.time() + relay.limits.invitation_seconds
        self.timer = relay.loop.call_at(self.deadline, self.close)

    def expired(self):
        # A readable socket can be dispatched before an already due timer.
        return self.relay.loop.time() >= self.deadline

    def pair(self, guest):
        self.relay.invitations.release(self.host.ip)
        self.guest = guest
        guest.room = self
        self.timer.cancel()
        self.deadline = self.relay.loop.time() + self.relay.limits.session_seconds
        self.timer = self.relay.loop.call_at(self.deadline, self.close)

    def other(self, sender):
        return self.guest if sender is self.host else self.host

    def forward(self, sender, data):
        target = self.other(sender)
        if target is None or self.expired():
            self.close()
            return
        size = min(len(data), self.remaining)
        target.transport.write(data[:size])
        self.remaining -= size
        if self.remaining == 0:
            self.close()

    def close(self):
        self.timer.cancel()
        # Keep a tombstone through the entire invitation lifetime. The start
        # rate also bounds the number of these short-lived entries.
        self.relay.rooms[self.key] = None
        self.relay.loop.call_later(
            self.relay.limits.invitation_seconds, self.relay.rooms.pop, self.key
        )
        self.host.close()
        if self.guest is None:
            self.relay.invitations.release(self.host.ip)
        else:
            self.guest.close()


class Client(asyncio.Protocol):
    def __init__(self, relay):
        self.relay = relay
        self.header = bytearray()
        self.timer = None
        self.room = None
        self.closing = False

    def connection_made(self, transport):
        self.transport = transport
        self.ip = transport.get_extra_info("peername")[0]
        if not self.relay.accept(self):
            self.closing = True
            transport.close()
            return
        self.deadline = self.relay.loop.time() + self.relay.limits.header_seconds
        self.timer = self.relay.loop.call_at(self.deadline, self.close)

    def data_received(self, data):
        if self.closing:
            return
        if self.room is not None:
            self.room.forward(self, data)
            return

        take = min(HEADER_SIZE - len(self.header), len(data))
        self.header.extend(data[:take])
        if len(self.header) < HEADER_SIZE and b"\n" not in self.header:
            return
        match = HEADER.fullmatch(self.header)
        if match is None or self.relay.loop.time() >= self.deadline:
            self.close()
            return
        role, key = match.groups()
        self._finish_header()
        self.relay.register(self, role, key, data[take:])

    def _finish_header(self):
        self.timer.cancel()
        self.timer = None
        self.header.clear()
        self.relay.handshakes.release(self.ip)

    # Flow control in both directions keeps slow readers from accumulating
    # unbounded write buffers. Closing resumes neither direction.
    def pause_writing(self):
        if self.room and self.room.guest:
            self.room.other(self).transport.pause_reading()

    def resume_writing(self):
        if self.room and self.room.guest:
            self.room.other(self).transport.resume_reading()

    def disconnect(self):
        if self.room:
            self.room.close()
        else:
            self.close()

    def eof_received(self):
        self.disconnect()
        return False

    def close(self):
        if self.closing:
            return
        self.closing = True
        self.room = None
        if self.timer:
            self._finish_header()
        # Flush queued data on ordinary EOF, but never hold a slot indefinitely
        # for a peer that stopped reading.
        self.transport.close()
        self.timer = self.relay.loop.call_later(2, self.transport.abort)

    def connection_lost(self, exc):
        self.disconnect()
        if self.timer:
            self.timer.cancel()
        if self in self.relay.clients:
            self.relay.clients.remove(self)
            self.relay.connections.release(self.ip)


async def serve(bind, port):
    relay = Relay()
    # asyncio debug traces and callback representations can include raw data.
    relay.loop.set_exception_handler(
        lambda *_: print("Relay event loop error", file=sys.stderr)
    )
    stopped = asyncio.Event()
    try:
        relay.loop.add_signal_handler(signal.SIGTERM, stopped.set)
        relay.loop.add_signal_handler(signal.SIGINT, stopped.set)
    except NotImplementedError:  # Windows
        pass
    async with await relay.listen(bind, port) as server:
        try:
            await stopped.wait()
        finally:
            server.close()
            for client in tuple(relay.clients):
                client.disconnect()
                client.transport.abort()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", type=ipaddress.ip_address, default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8443)
    args = parser.parse_args()
    try:
        asyncio.run(serve(str(args.bind), args.port), debug=False)
    except KeyboardInterrupt:
        pass
