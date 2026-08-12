import { logger } from "./lib/logger.service";
import { ENV_VARS } from "./config/env.config";
import server from "./server";

const PORT = ENV_VARS.PORT_SERVER || 3000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

const httpServer = server.listen(PORT, () => {
  logger.success(`Wink Tickets API escuchando en el puerto ${PORT}`);
});

// Apagado ordenado: Cloud Run envía SIGTERM antes de retirar la instancia.
// Dejamos de aceptar conexiones nuevas y esperamos las que están en vuelo; si
// algo se cuelga, forzamos la salida tras un timeout.
let shuttingDown = false;
function gracefulShutdown(signal: string, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.warning(`Recibido ${signal}, cerrando servidor...`);

  httpServer.close(() => {
    logger.success("Servidor cerrado, no quedan conexiones activas.");
    process.exit(exitCode);
  });

  setTimeout(() => {
    logger.critical("Cierre forzado: timeout esperando conexiones en vuelo.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

process.on("uncaughtException", (err) => {
  logger.critical("uncaughtException", err);
  gracefulShutdown("uncaughtException", 1);
});

process.on("unhandledRejection", (reason) => {
  logger.critical("unhandledRejection", reason);
});
