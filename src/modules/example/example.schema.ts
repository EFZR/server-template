import z from "zod";
import { Timestamp } from "firebase-admin/firestore";

import { DEFAULT_PAGE_SIZE, MAX_BULK_ITEMS, MAX_PAGE_SIZE } from "./example.constants";

// ---------------------------------------------------------------------------
// Recurso de ejemplo: `item`. Demuestra los patrones del template — coerción de
// tipos desde JSON/HTTP, fechas, clave natural como id de documento, filtros,
// paginación por cursor y upsert masivo. Copia este archivo para tu recurso real.
// ---------------------------------------------------------------------------

export const itemBodySchema = z.object({
  // Clave natural (id del documento). El cliente la controla → create idempotente.
  sku: z.string().min(1).max(40),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z.string().min(1).max(50),
  // Los números pueden venir como number o string numérico (query/JSON).
  price: z.coerce.number().nonnegative(),
  quantity: z.coerce.number().int().nonnegative(),
  // En el body JSON `active` es un boolean real (no usamos coerce: z.coerce.boolean
  // convierte cualquier string no vacío en true).
  active: z.boolean().default(true),
  releaseDate: z.coerce.date().optional(),
});

export const itemPatchSchema = itemBodySchema
  .omit({ sku: true })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Debe enviar al menos un campo para actualizar.",
  });

export const itemReplaceSchema = itemBodySchema.omit({ sku: true });

export const itemSkuParamSchema = z.object({
  sku: z.string({ message: "El parámetro 'sku' es requerido." }).min(1),
});

export const itemListQuerySchema = z.object({
  category: z.string().optional(),
  // En query todo es string: parseamos "true"/"false" explícitamente.
  active: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  limit: z.coerce.number().int().positive().max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  cursor: z.string().optional(),
});

export const itemBulkSchema = z.object({
  items: z.array(itemBodySchema).min(1).max(MAX_BULK_ITEMS),
});

export const notifyBodySchema = z.object({
  to: z.string().email(),
});

// Forma persistida en Firestore (fechas como Timestamp + auditoría).
export const itemDocSchema = itemBodySchema.extend({
  releaseDate: z.instanceof(Timestamp).optional(),
  createdAt: z.instanceof(Timestamp),
  updatedAt: z.instanceof(Timestamp),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
});

// --- Respuestas (para OpenAPI) ---
export const itemResponseSchema = z.object({
  message: z.string(),
  payload: z.record(z.string(), z.unknown()),
});

export const itemListResponseSchema = z.object({
  message: z.string(),
  payload: z.object({
    items: z.array(z.record(z.string(), z.unknown())),
    nextCursor: z.string().nullable(),
    count: z.number(),
  }),
});

export const itemBulkResponseSchema = z.object({
  message: z.string(),
  payload: z.object({ upserted: z.number() }),
});

export type ItemBody = z.infer<typeof itemBodySchema>;
export type ItemPatch = z.infer<typeof itemPatchSchema>;
export type ItemReplace = z.infer<typeof itemReplaceSchema>;
export type ItemSkuParam = z.infer<typeof itemSkuParamSchema>;
export type ItemListQuery = z.infer<typeof itemListQuerySchema>;
export type ItemBulk = z.infer<typeof itemBulkSchema>;
export type NotifyBody = z.infer<typeof notifyBodySchema>;
