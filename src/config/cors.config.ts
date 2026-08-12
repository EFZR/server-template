import { CorsOptions } from "cors";
import { ENV_VARS } from "./env.config";
import { CorsError } from "../errors/custom.errors";

// Producción/staging: whitelist estricta desde CORS_ORIGINS. El tráfico
// máquina-a-máquina (sin header Origin: curl, server-to-server, health checks,
// el cliente externo) siempre pasa — CORS solo protege a los navegadores.
export const corsConfig: CorsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (ENV_VARS.CORS_ORIGINS.includes(origin)) {
      callback(null, true);
    } else {
      callback(
        new CorsError({
          message:
            "El servidor no permite solicitudes desde este origen. Verifica los encabezados CORS.",
        }),
        false,
      );
    }
  },
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "x-api-key"],
};

// Development: refleja cualquier origen para no estorbar el desarrollo local.
export const corsConfigDev: CorsOptions = {
  origin(_origin, callback) {
    callback(null, true);
  },
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "x-api-key"],
};
