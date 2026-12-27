# Studio Internet relay

The relay pairs two outgoing TCP connections. Desktop Studio 0.5.0 and Android Studio 0.6.0 support this optional transport. A normal source build has no relay address and continues to support LAN pairing.

## Run your own service

Use a dedicated public IPv4 listener with Python 3.10 or later. No third-party packages, OpenAI credentials, cloud accounts or TLS termination are required on the server. Run the tests from this directory.

```sh
python3 -m unittest -v test_relay
python3 -I -B relay.py --bind 127.0.0.1 --port 8443
```

For a Linux deployment, review [the sample systemd unit](studio-link.service). It expects `/usr/bin/python3.12`, listens on all IPv4 interfaces, runs under a dynamic unprivileged user and uses a read-only application directory. Adjust the Python executable and the bind address for your system. Choose an unused TCP port, restrict inbound access to the intended networks where practical, and account for provider firewall rules. A public listener can carry traffic for **any** two clients that agree on a room ID. This is a bandwidth cost and availability risk. Monitor aggregate traffic and use provider limits. The service has no accounts, chat archive, administration endpoint or connection to a Codex account.

On a new host with that directory and unit name available, run the following as an administrator.

```sh
install -d -m 755 /opt/studio-link
install -m 644 relay.py /opt/studio-link/
install -m 644 studio-link.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now studio-link
systemctl is-active studio-link
```

Stop the service with `systemctl disable --now studio-link`. Stopping or restarting it ends any active links.

## Build both clients

Set the same environment variables in **both** build environments. Replace the documentation address below with the IPv4 address of your relay. The address and port are public information in the resulting apps. Never embed administrative credentials, API keys or an invitation.

```sh
export STUDIO_RELAY_HOST=203.0.113.10
export STUDIO_RELAY_PORT=8443
```

- In `codex/studio`, run `npm ci` and `npm run pack`. For development run `npm run build` then `npm run desktop`.
- In [codex-android](https://github.com/mohamadkheiry/codex-android), follow the Android build and signing instructions with the same variables set.
- In `codex/studio`, run `node --test test/internet.test.mjs` to test with a local fixture. To exercise your own configured service with synthetic messages, run `STUDIO_LIVE_TEST=1 node --test test/internet.test.mjs`.
- [Link a chat](../LINK-DEVICES.md) using the Internet option. Browser Studio stays on loopback. Do not expose the browser server to the Internet.

## What crosses the network

1. The host generates a disposable TLS identity, a random 128-bit room identifier and a separate 128-bit invitation secret. The QR contains `cs2|room|sha256-certificate|invitation` in lowercase hexadecimal. It carries no relay endpoint.
2. The host writes `CS2 H <room>\n` to the relay and waits for one ASCII byte `R`. The guest writes `CS2 G <room>\n` and waits for `P`. These routing headers are plaintext. The service only joins two already connected peers. It never dials a destination supplied by a client.
3. The devices establish TLS through the byte stream. The guest checks the exact host certificate fingerprint from the QR before sending the invitation secret and six digits. The host checks the secret and asks the user to confirm the same six digits. Each proposed prompt needs another host approval.
4. The relay and network path can observe the routing identifier, timing, addresses and data volume. Interference or claiming a room early can disrupt an invitation. Cancel and generate a new QR if anything looks wrong. The relay code does not log room identifiers or traffic. Protect the **whole QR** as a temporary invitation.

The defaults are 5 seconds for a routing header, 125 seconds for a waiting room, 35 minutes and 32 MiB combined per joined pair. Clients expire invitations after two minutes and approved links after 30 minutes. Connection and rate caps in `Limits` apply globally and per source address. Shared networks can hit those caps together. There is no offline queue or automatic reconnection.
