import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema } from "zod";
import { BadRequestError } from "../errors/custom.errors";
import { RequestZodSchemaType } from "../types";

export function ValidateZodSchema(payload: RequestZodSchemaType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      for (const [key, value] of Object.entries(payload)) {
        const typedProp = [key, value] as [keyof RequestZodSchemaType, ZodSchema];
        const [typedKey, typedValue] = typedProp;
        req[typedKey] = typedValue.parse(req[typedKey]);
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const context = error.errors.reduce(
          (acc, issue) => {
            acc[issue.path.join(",")] = issue.message;
            return acc;
          },
          {} as Record<string, string>,
        );
        throw new BadRequestError({ message: "Datos Invalidos.", context });
      } else {
        throw new BadRequestError({ message: "Datos Invalidos." });
      }
    }
  };
}
