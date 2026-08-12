import { ZodTypeAny } from "zod";
import { Request, Response, NextFunction, Router } from "express";
import asyncHandler from "express-async-handler";

import { errorResponseSchema, successResponseSchema } from "../common/common.schema";
import { ApiKeyMiddleware } from "../middleware/apiKey.middleware";
import { ValidateZodSchema } from "../middleware/requestValidation.middleware";
import { RequestZodSchemaType } from "../types";

import { camelCaseToTitleCase, parseRouteString, routeToClassName } from "./openapi-utils";
import { registry, apiKeyAuth } from "./swagger-instance";

type Method = "get" | "post" | "put" | "delete" | "patch" | "head" | "options" | "trace";

export type IDontKnow = unknown;
export type MaybePromise = void | Promise<void>;
export type RequestAny = Request<IDontKnow, IDontKnow, IDontKnow, IDontKnow>;
export type ResponseAny = Response<IDontKnow, Record<string, unknown>>;
export type SmartPathType = `/${string}`;
export type SmartRoutePType<PathSet extends boolean> = PathSet extends true
  ? [reqAndRes: RequestAndResponseType, ...handlers: SmartMiddleware[]]
  : [path: SmartPathType, reqAndRes: RequestAndResponseType, ...handlers: SmartMiddleware[]];
export type SmartRouteRType<PathSet extends boolean> = Omit<
  SmartRouter<PathSet>,
  "route" | "getRouter" | "use"
>;
export type SmartMiddleware = (
  req: RequestAny,
  res: ResponseAny,
  next?: NextFunction,
) => MaybePromise;
export type RequestAndResponseType = {
  requestType?: RequestZodSchemaType;
  responseModel?: ZodTypeAny;
  requestFile?: boolean;
};

export class SmartRouter<PathSet extends boolean = false> {
  private router: Router;
  private rootRoute: string;
  private currentPath?: SmartPathType;

  constructor(rootRoute: string, currentPath?: SmartPathType) {
    this.router = Router();
    this.rootRoute = rootRoute;
    this.currentPath = currentPath;
  }

  private getPath(path: string) {
    return this.rootRoute + parseRouteString(path);
  }

  private wrapper(
    method: Method,
    path: SmartPathType,
    requestAndResponseType: RequestAndResponseType,
    ...middleware: Array<SmartMiddleware>
  ) {
    const bodyType = requestAndResponseType.requestType?.body;
    const paramsType = requestAndResponseType.requestType?.params;
    const queryType = requestAndResponseType.requestType?.query;
    const responseType = requestAndResponseType.responseModel ?? successResponseSchema;

    const className = routeToClassName(this.rootRoute);
    const title = camelCaseToTitleCase(middleware[middleware.length - 1]?.name);

    const bodySchema = bodyType ? registry.register(`${title} Input`, bodyType) : null;

    // La seguridad en Swagger se infiere por la presencia (por nombre) del
    // ApiKeyMiddleware en la cadena de la ruta.
    const hasSecurity = middleware.some((m) => m.name === ApiKeyMiddleware.name);

    registry.registerPath({
      method,
      tags: [className],
      path: this.getPath(path),
      security: hasSecurity ? [{ [apiKeyAuth.name]: [] }] : [],
      description: title,
      summary: title,
      request: {
        params: paramsType,
        query: queryType,
        ...(bodySchema
          ? {
              body: {
                content: {
                  "application/json": {
                    schema: bodySchema,
                  },
                },
              },
            }
          : {}),
        ...(requestAndResponseType.requestFile
          ? {
              body: {
                content: {
                  "multipart/form-data": {
                    schema: {
                      type: "object",
                      properties: {
                        file: { type: "string", format: "binary" },
                      },
                    },
                  },
                },
              },
            }
          : {}),
      },
      responses: {
        200: {
          description: "",
          content: { "application/json": { schema: responseType } },
        },
        400: {
          description: "API Error Response",
          content: { "application/json": { schema: errorResponseSchema } },
        },
        404: {
          description: "API Error Response",
          content: { "application/json": { schema: errorResponseSchema } },
        },
        500: {
          description: "API Error Response",
          content: { "application/json": { schema: errorResponseSchema } },
        },
      },
    });

    const requestType = requestAndResponseType.requestType ?? {};

    const controller = asyncHandler(middleware[middleware.length - 1]);

    middleware.pop();

    // La validación Zod corre DESPUÉS de los middlewares (p. ej. ApiKeyMiddleware)
    // para que un cliente no autenticado reciba 401 antes que 400 y no se le
    // filtre el esquema del request.
    if (Object.keys(requestType).length) {
      this.router[method](path, ...middleware, ValidateZodSchema(requestType), controller);
    } else {
      this.router[method](path, ...middleware, controller);
    }
  }

  public get(...args: SmartRoutePType<PathSet>): SmartRouteRType<PathSet> {
    return this.routeHandler("get", ...args);
  }

  public post(...args: SmartRoutePType<PathSet>): SmartRouteRType<PathSet> {
    return this.routeHandler("post", ...args);
  }

  public put(...args: SmartRoutePType<PathSet>): SmartRouteRType<PathSet> {
    return this.routeHandler("put", ...args);
  }

  public delete(...args: SmartRoutePType<PathSet>): SmartRouteRType<PathSet> {
    return this.routeHandler("delete", ...args);
  }

  public patch(...args: SmartRoutePType<PathSet>): SmartRouteRType<PathSet> {
    return this.routeHandler("patch", ...args);
  }

  private routeHandler(method: Method, ...args: SmartRoutePType<PathSet>) {
    if (this.currentPath) {
      const [reqAndRes, ...handlers] = args as [RequestAndResponseType, ...SmartMiddleware[]];
      this.wrapper(method, this.currentPath, reqAndRes, ...handlers);
    } else {
      const [path, reqAndRes, ...handlers] = args as [
        SmartPathType,
        RequestAndResponseType,
        ...SmartMiddleware[],
      ];
      this.wrapper(method, path, reqAndRes, ...handlers);
    }
    return this;
  }

  public getRouter(): Router {
    return this.router;
  }
}
