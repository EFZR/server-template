import crypto from "node:crypto";
import { Request, Response } from "express";

import { clearCookie, setCookie, SESSION_COOKIE_NAME } from "../../utils/cookies.util";
import { TypedRequest } from "../../types";
import { LoginBody } from "./session.schema";

const SESSION_MAX_AGE_MS = 60 * 60 * 1000; // 1 hora

export class SessionController {
  // POST /session/login — emite una cookie de sesión httpOnly (demo).
  static async login(req: TypedRequest<LoginBody>, res: Response) {
    const token = crypto.randomUUID();
    setCookie(res, SESSION_COOKIE_NAME, token, { maxAge: SESSION_MAX_AGE_MS });
    res.send({ message: "Sesión iniciada.", payload: { user: req.body.name } });
  }

  // GET /session/me — protegido por SessionCookieMiddleware, que ya resolvió
  // req.session a partir de la cookie.
  static async me(req: Request, res: Response) {
    res.send({ message: "Sesión activa.", payload: { sid: req.session?.id } });
  }

  // POST /session/logout — borra la cookie.
  static async logout(_req: Request, res: Response) {
    clearCookie(res, SESSION_COOKIE_NAME);
    res.send({ message: "Sesión cerrada." });
  }
}
