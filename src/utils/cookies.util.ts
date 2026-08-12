import { CookieOptions, Request, Response } from "express";

import { ENV_VARS } from "../config/env.config";

// Helpers de cookies con defaults seguros. Si COOKIE_SECRET está definido, las
// cookies se emiten FIRMADAS (se leen desde req.signedCookies); si no, van
// planas (req.cookies). El módulo `session` de ejemplo muestra el uso.

// Nombre de la cookie de sesión. Compartido por el módulo session y por
// SessionCookieMiddleware.
export const SESSION_COOKIE_NAME = "sid";

// httpOnly: no accesible desde JS del navegador (mitiga XSS robando la cookie).
// sameSite lax: se envía en navegación normal, no en requests cross-site (CSRF).
// secure: solo por HTTPS fuera de desarrollo.
export function baseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: ENV_VARS.ENVIRONMENT !== "development",
    path: "/",
    signed: Boolean(ENV_VARS.COOKIE_SECRET),
  };
}

export function setCookie(
  res: Response,
  name: string,
  value: string,
  options: CookieOptions = {},
): void {
  res.cookie(name, value, { ...baseCookieOptions(), ...options });
}

// Lee una cookie sin importar si está firmada o no.
export function readCookie(req: Request, name: string): string | undefined {
  const signed = req.signedCookies?.[name];
  if (typeof signed === "string") return signed;
  const plain = req.cookies?.[name];
  return typeof plain === "string" ? plain : undefined;
}

export function clearCookie(res: Response, name: string): void {
  const { signed: _signed, ...options } = baseCookieOptions();
  res.clearCookie(name, options);
}
