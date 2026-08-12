import z from "zod";

// Módulo de ejemplo que demuestra el manejo de cookies (httpOnly, opcionalmente
// firmadas). NO es un sistema de auth real: es una referencia de mecánica de
// cookies. Sustitúyelo/elimínalo según tu caso.

export const loginBodySchema = z.object({
  name: z.string().min(1).max(100),
});

export const sessionResponseSchema = z.object({
  message: z.string(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type LoginBody = z.infer<typeof loginBodySchema>;
