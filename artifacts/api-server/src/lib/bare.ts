import { createBareServer } from "@tomphttp/bare-server-node";

/**
 * Self-hosted Bare server backing the Ultraviolet proxy engine. The browser's
 * service worker forwards every proxied request here over HTTP, so the whole
 * proxy flow stays same-origin (cocox.wtf).
 *
 * SSRF protection: `blockLocal` defaults to `true`, which blocks requests to
 * private/reserved IP ranges and local DNS records. The built-in
 * connectionLimiter also guards against resource-exhaustion attacks.
 */
export const bareServer = createBareServer("/api/bare/", {
  logErrors: false,
  blockLocal: true,
  // Requests reach us through Replit's shared reverse proxy, so most clients
  // share a small set of upstream IPs. The default cap of 10 connections per IP
  // throttles a single user loading a media-heavy site (e.g. YouTube), so raise
  // it well above what one page realistically opens.
  connectionLimiter: {
    maxConnectionsPerIP: 1000,
  },
});
