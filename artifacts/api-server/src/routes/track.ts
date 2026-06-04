import { Router, type IRouter } from "express";

const router: IRouter = Router();

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

// Pull the visitor's connecting IP from the proxy chain. Behind the shared
// reverse proxy the real client IP is the first entry in X-Forwarded-For.
function clientIp(req: import("express").Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) {
    return fwd.split(",")[0]!.trim();
  }
  if (Array.isArray(fwd) && fwd.length > 0) {
    return fwd[0]!.split(",")[0]!.trim();
  }
  return req.socket.remoteAddress ?? "unknown";
}

function field(name: string, value: string | undefined | null) {
  return {
    name,
    value: value && value.trim() ? value.slice(0, 1024) : "—",
    inline: false,
  };
}

router.post("/visit", async (req, res) => {
  // Always succeed for the client; logging is best-effort and must never break
  // the page load if the webhook is missing or Discord is unreachable.
  res.status(204).end();

  if (!WEBHOOK_URL) {
    req.log.warn("DISCORD_WEBHOOK_URL not set; skipping visit log");
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);

  const serverIp = clientIp(req);
  const vpnIp = str(body.publicIp) ?? serverIp;
  const userAgent = str(body.userAgent) ?? req.headers["user-agent"] ?? "";
  const platform = str(body.platform);
  const language = str(body.language);
  const timezone = str(body.timezone);
  const screen = str(body.screen);
  const page = str(body.page);

  const embed = {
    title: "New visitor",
    color: 0xf97316,
    fields: [
      field("IP Address", serverIp),
      field("VPN / Public IP", vpnIp),
      field("Device", userAgent),
      field("Platform", platform),
      field("Language", language),
      field("Timezone", timezone),
      field("Screen", screen),
      field("Page", page),
    ],
    footer: { text: "made by CocoX Bot" },
    timestamp: new Date().toISOString(),
  };

  try {
    await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "CocoX Bot",
        embeds: [embed],
      }),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to post visit to Discord webhook");
  }
});

export default router;
