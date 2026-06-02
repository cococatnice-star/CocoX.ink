import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { bareServer } from "./lib/bare";

const app: Express = express();

// Directory of the running bundle (dist/), where build.mjs copies the
// Ultraviolet proxy engine browser assets.
const distDir = path.dirname(fileURLToPath(import.meta.url));

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());

// The Bare server consumes the raw request stream itself, so route to it before
// any body parsing happens. shouldRoute only matches requests under /api/bare/.
app.use((req, res, next) => {
  if (bareServer.shouldRoute(req)) {
    void bareServer.routeRequest(req, res);
    return;
  }
  next();
});

// Ultraviolet proxy engine browser assets (service worker, bundle, transports).
// The service worker is registered with scope /api/uv/service/, which lives
// inside the script's own path so no Service-Worker-Allowed header is required.
app.use(
  "/api/uv",
  express.static(path.join(distDir, "uv"), {
    setHeaders(res, filePath) {
      if (filePath.endsWith("sw.js")) {
        res.setHeader("Service-Worker-Allowed", "/api/uv/service/");
      }
    },
  }),
);
app.use("/api/baremux", express.static(path.join(distDir, "baremux")));
app.use("/api/baremod", express.static(path.join(distDir, "baremod")));

// The proxy route forwards raw request bodies upstream, so it must NOT have its
// body consumed by the JSON/urlencoded parsers.
const skipProxy =
  (mw: express.RequestHandler): express.RequestHandler =>
  (req, res, next) =>
    req.path.startsWith("/api/proxy") ? next() : mw(req, res, next);

app.use(skipProxy(express.json()));
app.use(skipProxy(express.urlencoded({ extended: true })));

app.use("/api", router);

export default app;
