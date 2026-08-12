import z from "zod";
import { Timestamp } from "firebase-admin/firestore";

import { getTodayDateFormatted } from "./common.utils";

// Campos de auditoría gestionados por el servidor. `createdBy`/`updatedBy` se
// pueblan con el `keyId` del cliente API (req.client).
export const timeStampSchema = z.object({
  createdAt: z.instanceof(Timestamp).default(getTodayDateFormatted()),
  createdBy: z.string().optional(),
  updatedAt: z.instanceof(Timestamp).default(getTodayDateFormatted()),
  updatedBy: z.string().optional(),
});

export const successResponseSchema = z.object({
  message: z.string({ message: "El mensaje de la respuesta es obligatorio." }),
  payload: z.unknown().optional(),
});

export const customErrorContentSchema = z.object({
  message: z.string(),
  error: z.string().optional(),
  context: z.record(z.string(), z.unknown()).optional(),
});

export const errorResponseSchema = z.object({
  errors: customErrorContentSchema,
});

export type SuccessResponse = z.infer<typeof successResponseSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type CustomErrorContent = z.infer<typeof customErrorContentSchema>;
