import winston, { Logger } from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import { LoggingWinston } from "@google-cloud/logging-winston";
import colors from "colors";

import { ENV_VARS } from "../config/env.config";

export type LogLevel = "critical" | "warning" | "success";

type LoggerConfig = {
  color: (message: string) => string;
};

type LoggerSystem = {
  log: (level: LogLevel, message: string) => void;
  critical: (message: string, err?: unknown) => void;
  warning: (message: string) => void;
  success: (message: string) => void;
  // Expuesto para el stream de Morgan (payload HTTP estructurado).
  http: (meta: Record<string, unknown>) => void;
};

const isProduction =
  ENV_VARS.ENVIRONMENT === "production" || ENV_VARS.ENVIRONMENT === "staging";

const logLevelColors: Record<LogLevel, LoggerConfig> = {
  critical: { color: (msg) => colors.red.bold(msg) },
  warning: { color: (msg) => colors.bgYellow.black(msg) },
  success: { color: (msg) => colors.cyan.bold(msg) },
};

// Transporte según entorno:
// - prod/staging (Cloud Run): JSON estructurado a stdout → Cloud Logging.
// - local/dev: Console (JSON) + rotación diaria de archivos en logs/.
const buildTransports = (): winston.transport[] => {
  if (isProduction) {
    return [new LoggingWinston({ redirectToStdout: true, logName: "server-template" })];
  }

  return [
    new winston.transports.Console({
      format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
    }),
    new DailyRotateFile({
      dirname: "logs",
      filename: "app-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "14d",
    }),
  ];
};

const loggerConfig: Logger = winston.createLogger({
  level: ENV_VARS.LOG_LEVEL,
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: buildTransports(),
});

const logMessage = (level: LogLevel, message: string) => {
  if (isProduction) return;

  const line = logLevelColors[level].color(`[${level.toUpperCase()}] ${message}`);
  if (level === "critical") console.error(line);
  else if (level === "warning") console.warn(line);
  else console.log(line);
};

export const logger: LoggerSystem = {
  log: (level, message) => {
    logMessage(level, message);
    loggerConfig.info(message, { appLevel: level });
  },
  critical: (message, err) => {
    logMessage("critical", message);

    let detail = message;
    if (err instanceof Error) {
      detail = `${err.name}: ${err.message}\n${err.stack ?? ""}`;
    } else if (typeof err === "object" && err !== null) {
      try {
        detail = JSON.stringify(err, null, 2);
      } catch {
        detail = "[Unserializable object error]";
      }
    } else if (typeof err !== "undefined") {
      detail = String(err);
    }

    loggerConfig.error(message, { detail });
  },
  warning: (message) => {
    logMessage("warning", message);
    loggerConfig.warn(message);
  },
  success: (message) => {
    logMessage("success", message);
    loggerConfig.info(message);
  },
  http: (meta) => {
    const summary = `${meta.method ?? ""} ${meta.url ?? ""} ${meta.status ?? ""}`.trim();
    loggerConfig.info(summary, meta);
  },
};
