import { Timestamp } from "firebase-admin/firestore";

import { firestore } from "../../lib/firebase.service";
import { cleanObject } from "../../common/common.utils";
import { EXAMPLE_COLLECTION } from "./example.constants";
import { ItemBody } from "./example.schema";

export function itemsCollection() {
  return firestore.collection(EXAMPLE_COLLECTION);
}

export function itemDocRef(sku: string) {
  return itemsCollection().doc(sku);
}

// Convierte el body validado a la forma persistida: fechas → Timestamp + campos
// de auditoría. cleanObject evita mandar `undefined` a Firestore.
export function toFirestoreCreate(body: ItemBody, client?: string) {
  const now = Timestamp.now();
  return cleanObject({
    ...body,
    releaseDate: body.releaseDate ? Timestamp.fromDate(body.releaseDate) : undefined,
    createdAt: now,
    updatedAt: now,
    createdBy: client,
    updatedBy: client,
  });
}

export function toFirestoreUpdate(
  fields: Record<string, unknown>,
  client?: string,
): Record<string, unknown> {
  const patch: Record<string, unknown> = { ...fields };
  if (patch.releaseDate instanceof Date) {
    patch.releaseDate = Timestamp.fromDate(patch.releaseDate);
  }
  patch.updatedAt = Timestamp.now();
  if (client) patch.updatedBy = client;
  return cleanObject(patch);
}

// Normaliza un documento a JSON: los Timestamp se serializan como ISO 8601.
export function toApiShape(data: FirebaseFirestore.DocumentData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    out[key] = value instanceof Timestamp ? value.toDate().toISOString() : value;
  }
  return out;
}
