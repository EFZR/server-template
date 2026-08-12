export abstract class CustomError extends Error {
  abstract readonly statusCode: number;
  abstract readonly errors: Record<string, unknown>;
  abstract readonly logging: boolean;

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export type ErrorParams = {
  code?: number;
  message?: string;
  logging?: boolean;
  context?: { [key: string]: string | boolean | number };
  error?: string;
};

type ErrorDefaults = {
  status: number;
  error: string;
  message: string;
};

// Base concreta para los errores HTTP. Cada subclase pasa sus defaults
// (statusCode, código machine-readable y mensaje); el caller puede sobreescribir
// mensaje/contexto/código para que el cliente distinga el motivo sin parsear el
// texto. `logging` controla si el ErrorMiddleware lo registra como crítico.
export class HttpError extends CustomError {
  private readonly _code: number;
  private readonly _logging: boolean;
  private readonly _context: { [key: string]: string | boolean | number };
  private readonly _error: string;

  constructor(defaults: ErrorDefaults, params?: ErrorParams) {
    super(params?.message || defaults.message);
    this._code = params?.code || defaults.status;
    this._logging = params?.logging ?? true;
    this._context = params?.context || {};
    this._error = params?.error ?? defaults.error;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  get errors() {
    return { message: this.message, error: this._error, context: this._context };
  }

  get statusCode() {
    return this._code;
  }

  get logging() {
    return this._logging;
  }
}

export class BadRequestError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 400, error: "bad_request", message: "Bad request" }, params);
    Object.setPrototypeOf(this, BadRequestError.prototype);
  }
}

export class UnauthorizedError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 401, error: "unauthorized", message: "Unauthorized" }, params);
    Object.setPrototypeOf(this, UnauthorizedError.prototype);
  }
}

export class ForbiddenError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 403, error: "forbidden", message: "Forbidden" }, params);
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

export class CorsError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 403, error: "cors_error", message: "Cors Error." }, params);
    Object.setPrototypeOf(this, CorsError.prototype);
  }
}

export class NotFoundError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 404, error: "not_found", message: "Not Found" }, params);
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class ConflictError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 409, error: "conflict", message: "Conflict" }, params);
    Object.setPrototypeOf(this, ConflictError.prototype);
  }
}

export class UnprocessableEntityError extends HttpError {
  constructor(params?: ErrorParams) {
    super(
      { status: 422, error: "unprocessable_entity", message: "Unprocessable Entity" },
      { logging: false, ...params },
    );
    Object.setPrototypeOf(this, UnprocessableEntityError.prototype);
  }
}

export class InternalServerError extends HttpError {
  constructor(params?: ErrorParams) {
    super({ status: 500, error: "internal_server_error", message: "Error Interno." }, params);
    Object.setPrototypeOf(this, InternalServerError.prototype);
  }
}

// 429 con soporte de Retry-After: el ErrorMiddleware lee `retryAfter` y emite el
// header además de exponerlo en el body (context.retryAfter).
export class TooManyRequestsError extends CustomError {
  private static readonly _defaultRetryAfter = 60;
  private readonly _code: number;
  private readonly _logging: boolean;
  private readonly _context: { [key: string]: string | boolean | number };
  private readonly _error: string;
  private readonly _retryAfter: number;

  constructor(params?: ErrorParams & { retryAfter?: number }) {
    super(params?.message || "Too Many Requests");
    this._code = params?.code || 429;
    this._logging = params?.logging ?? false;
    this._context = params?.context || {};
    this._error = params?.error ?? "too_many_requests";
    this._retryAfter = params?.retryAfter ?? TooManyRequestsError._defaultRetryAfter;
    Object.setPrototypeOf(this, TooManyRequestsError.prototype);
  }

  get errors() {
    return {
      message: this.message,
      error: this._error,
      context: { ...this._context, retryAfter: this._retryAfter },
    };
  }

  get retryAfter() {
    return this._retryAfter;
  }

  get statusCode() {
    return this._code;
  }

  get logging() {
    return this._logging;
  }
}
