import crypto from "node:crypto";
import { NextFunction, Request, Response } from "express";

import { ENV_VARS } from "../config/env.config";
import { UnauthorizedError } from "../errors/custom.errors";
import { logger } from "../lib/logger.service";

const API_KEY_HEADER = "x-api-key";

// Compara dos digests SHA-256 (hex) en tiempo constante. Ambos son de 32 bytes,
// así que timingSafeEqual nunca lanza por longitudes distintas.
function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Autenticación del cliente externo (M2M). El cliente manda una única cabecera
 * `x-api-key: <clave>`; el servidor guarda SOLO el hash SHA-256 de las claves
 * permitidas (ENV_VARS.API_KEYS), así que una filtración de config no expone
 * claves usables. La comparación es en tiempo constante para no filtrar cuál
 * clave coincide por timing. En éxito fija `req.client = keyId` (para auditoría
 * y `createdBy`); en fallo limpia y lanza 401.
 *
 * Upgrade futuro (sin cambiar rutas): firmar el body con HMAC-SHA256 + ventana
 * de timestamp para anti-replay. Este mismo middleware es el punto de cambio.
 */
export function ApiKeyMiddleware(req: Request, _res: Response, next: NextFunction) {
  const provided = req.header(API_KEY_HEADER);

  if (!provided || provided.trim().length === 0) {
    throw new UnauthorizedError({
      message: "Falta la cabecera de autenticación x-api-key.",
      error: "missing_api_key",
      logging: false,
    });
  }

  const providedHash = crypto.createHash("sha256").update(provided.trim()).digest("hex");

  // Iteramos todas las claves (sin cortar en el primer match) para no filtrar
  // por timing cuántas claves se evaluaron.
  let matchedKeyId: string | null = null;
  for (const entry of ENV_VARS.API_KEYS) {
    if (timingSafeEqualHex(providedHash, entry.hash)) {
      matchedKeyId = entry.keyId;
    }
  }

  if (!matchedKeyId) {
    logger.warning(`Intento de acceso con x-api-key inválida (ip=${req.ip}).`);
    throw new UnauthorizedError({
      message: "Clave de API inválida.",
      error: "invalid_api_key",
      logging: false,
    });
  }

  req.client = matchedKeyId;
  next();
}
