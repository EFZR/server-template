import { Timestamp } from "firebase-admin/firestore";

export function getTodayDateFormatted(): Timestamp {
  return Timestamp.now();
}

export function getIsoDateFromTimestamp(timestamp: Timestamp) {
  return timestamp.toDate().toISOString();
}

// Elimina claves con valor `undefined`. Obligatorio antes de escribir en
// Firestore: el SDK rechaza valores `undefined` (no así `null`).
export function cleanObject<T extends Record<string, unknown>>(obj: T): T {
  const newObj = { ...obj };

  (Object.keys(newObj) as Array<keyof T>).forEach((key) => {
    if (newObj[key] === undefined) {
      delete newObj[key];
    }
  });

  return newObj;
}
