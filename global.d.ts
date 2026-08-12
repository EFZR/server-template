// Augmenta el Request de Express con datos que resuelven los middlewares.
declare namespace Express {
  interface Request {
    // Identificador del cliente API resuelto por ApiKeyMiddleware (el `keyId` de
    // la clave que autenticó la petición). Usado para auditoría / createdBy.
    client?: string;

    // Sesión resuelta por SessionCookieMiddleware a partir de la cookie de sesión.
    session?: { id: string };
  }
}
