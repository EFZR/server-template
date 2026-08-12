import { NextFunction, Request, Response } from "express";

import { UnauthorizedError } from "../errors/custom.errors";
import { readCookie, SESSION_COOKIE_NAME } from "../utils/cookies.util";

/**
 * Guard de sesión basado en cookie. Análogo a ApiKeyMiddleware pero para auth de
 * navegador: exige la cookie de sesión, y si existe la expone en `req.session`
 * para los handlers siguientes. Si falta, corta con 401.
 *
 * En un servicio real, aquí también validarías el valor de la cookie contra tu
 * store de sesiones (Firestore/Redis/JWT) en vez de solo comprobar presencia.
 */
export function SessionCookieMiddleware(req: Request, _res: Response, next: NextFunction) {
  const sid = readCookie(req, SESSION_COOKIE_NAME);

  if (!sid) {
    throw new UnauthorizedError({
      message: "No hay sesión activa.",
      error: "no_session",
      logging: false,
    });
  }

  req.session = { id: sid };
  next();
}
