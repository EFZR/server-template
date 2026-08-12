import "./openapi/zod-extends";
import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import cors from "cors";
import morgan, { StreamOptions } from "morgan";
import swaggerUi from "swagger-ui-express";
import * as yaml from "yaml";

import apiRoutes from "./route/route";
import { corsConfig, corsConfigDev } from "./config/cors.config";
import { ENV_VARS } from "./config/env.config";
import { ErrorMiddleware } from "./middleware/error.middleware";
import { logger } from "./lib/logger.service";
import { convertDocumentToYaml } from "./openapi/swagger-doc-generator";
import "express-async-errors";

const server = express();

// Cabeceras de seguridad (HSTS, X-Content-Type-Options, X-Frame-Options, etc.).
// CSP se deshabilita: esto es una API JSON y el único HTML es Swagger UI.
server.use(helmet({ contentSecurityPolicy: false }));

// Confía en el proxy (Cloud Run) para resolver req.ip real desde X-Forwarded-For.
server.set("trust proxy", true);

// Morgan → Winston como JSON estructurado (una línea = un objeto).
const morganJsonFormat = JSON.stringify({
  method: ":method",
  url: ":url",
  status: ":status",
  responseTimeMs: ":response-time",
  contentLength: ":res[content-length]",
  remoteAddr: ":remote-addr",
  userAgent: ":user-agent",
});

const morganStream: StreamOptions = {
  write: (line: string) => {
    try {
      const payload = JSON.parse(line) as Record<string, unknown>;
      payload.status = Number(payload.status);
      payload.responseTimeMs = Number(payload.responseTimeMs);
      logger.http({ type: "http", ...payload });
    } catch (_err) {
      logger.warning(`morgan: línea no parseable -> ${line.trim()}`);
    }
  },
};

server.use(morgan(morganJsonFormat, { stream: morganStream }));

server.use(express.json());

// Cookies: si COOKIE_SECRET está definido, se pueden emitir/leer cookies
// firmadas (req.signedCookies). Ver utils/cookies.util.ts y el módulo session.
server.use(cookieParser(ENV_VARS.COOKIE_SECRET));

const activeCorsConfig = ENV_VARS.ENVIRONMENT === "development" ? corsConfigDev : corsConfig;
server.use(cors(activeCorsConfig));
server.options("*", cors(activeCorsConfig));

// Liveness/readiness para Cloud Run. Sin auth y fuera de /api a propósito.
server.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "server-template" });
});

server.use("/api", apiRoutes);

// Swagger solo en development: en producción no exponemos el esquema completo.
if (ENV_VARS.ENVIRONMENT === "development") {
  const swaggerDocuments = yaml.parse(convertDocumentToYaml());
  server.use("/swagger", swaggerUi.serve, swaggerUi.setup(swaggerDocuments));
}

server.use(ErrorMiddleware);

export default server;
