import { isIPv4 } from "node:net";

// For installed apps pack.mjs substitutes both values at compile time. Never
// accept an address, port, or alternate relay from a QR or renderer request.
export function relayEndpoint(
  host = process.env.STUDIO_RELAY_HOST,
  port = process.env.STUDIO_RELAY_PORT || "8443",
) {
  if (!host) return null;
  if (!isIPv4(host) || !/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535)
    throw new Error("Invalid Studio relay IPv4 address or port");
  return { host, port: Number(port) };
}
