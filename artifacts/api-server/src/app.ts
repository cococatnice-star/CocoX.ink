import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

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
