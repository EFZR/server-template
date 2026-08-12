import { NextFunction, Request, Response } from "express";

import { CustomError, TooManyRequestsError } from "../errors/custom.errors";
import { handleFirebaseErrorMessage } from "../utils/firebase.utils";
import { logger } from "../lib/logger.service";

function logErrorDetails(...args: unknown[]) {
  logger.critical(JSON.stringify(args, null, 2));
}

// Único manejador de cola: captura todo lo que llegue por next(err) o throw en
// handlers async (express-async-errors + express-async-handler). Da forma
// estándar { errors: { message, error, context } } a los errores tipados,
// mapea errores de Firebase a un mensaje limpio, y cae a un 500 genérico.
export function ErrorMiddleware(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof CustomError) {
    const { statusCode, errors, logging, stack } = err;
    if (logging) {
      logErrorDetails({ statusCode, errors, stack });
    }
    if (err instanceof TooManyRequestsError) {
      res.setHeader("Retry-After", String(err.retryAfter));
    }
    return res.status(statusCode).send({ errors });
  }

  const firebaseErrorMessage = handleFirebaseErrorMessage(err);
  if (firebaseErrorMessage) {
    logErrorDetails(
      { message: firebaseErrorMessage, cause: err.cause, stack: err.stack },
      { firebaseError: true },
    );
    return res.status(400).send({ errors: { message: firebaseErrorMessage } });
  }

  logErrorDetails(
    { message: err.message, cause: err.cause, stack: err.stack },
    { internalError: true },
  );
  return res.status(500).json({ errors: { message: "Error Interno." } });
}
