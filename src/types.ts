import { Request } from "express";
import type { AnyZodObject, ZodEffects, ZodSchema } from "zod";

export type TypedRequest<T> = Request<unknown, unknown, T>;
export type TypedRequestParams<P> = Request<P, unknown, unknown>;
export type TypedRequestQuery<Q> = Request<unknown, unknown, unknown, Q>;
export type TypedRequestParamsQuery<P, Q> = Request<P, unknown, unknown, Q>;
export type TypedRequestBodyParams<T, P> = Request<P, unknown, T>;
export type TypedRequestBodyQuery<T, Q> = Request<unknown, unknown, T, Q>;

export type ZodObjectWithEffect =
  | AnyZodObject
  | ZodEffects<ZodObjectWithEffect, unknown, unknown>;
export type RequestZodSchemaType = {
  params?: ZodObjectWithEffect;
  query?: ZodObjectWithEffect;
  body?: ZodSchema;
};
