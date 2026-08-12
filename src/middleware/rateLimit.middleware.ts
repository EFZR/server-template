import { NextFunction, Request, Response } from "express";

import { TooManyRequestsError } from "../errors/custom.errors";

// Rate limiter de ventana fija, en memoria. Sencillo y sin dependencias, ideal
// para proteger endpoints puntuales (login, envíos de correo, escrituras caras).
//
// LIMITACIÓN: el estado vive en el proceso. Con varias instancias de Cloud Run
// el límite es por instancia, no global. Para un límite global usa un store
// compartido (Redis/Firestore). Suficiente como defensa básica.

type Bucket = { count: number; resetAt: number };

type RateLimitOptions = {
  windowMs: number; // tamaño de la ventana
  max: number; // máximo de peticiones por ventana
  // Cómo derivar la clave del cliente. Default: IP + método + ruta base.
  keyGenerator?: (req: Request) => string;
  message?: string;
};

export function rateLimit(options: RateLimitOptions) {
  const { windowMs, max, message } = options;
  const buckets = new Map<string, Bucket>();

  const keyGenerator =
    options.keyGenerator ?? ((req: Request) => `${req.ip}:${req.method}:${req.baseUrl}${req.path}`);

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = keyGenerator(req);
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfter));
      throw new TooManyRequestsError({
        message: message ?? "Demasiadas peticiones. Intenta de nuevo más tarde.",
        retryAfter,
      });
    }

    return next();
  };
}
