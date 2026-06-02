import app from "./app";
import { logger } from "./lib/logger";
import { bareServer } from "./lib/bare";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const server = app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

// Proxy WebSocket upgrades for sites loaded through the Bare server. Non-Bare
// upgrades are destroyed so we don't leave dangling sockets.
server.on("upgrade", (req, socket, head) => {
  if (bareServer.shouldRoute(req)) {
    void bareServer.routeUpgrade(req, socket, head);
  } else {
    socket.destroy();
  }
});
