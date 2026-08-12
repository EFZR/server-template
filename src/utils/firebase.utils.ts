// Traduce errores de Firebase/Firestore a un mensaje en español apto para el
// cliente. Devuelve null si el error no parece de Firebase (para que el
// ErrorMiddleware siga con su fallback genérico). Mantener conservador: solo
// mapeamos códigos comunes; el resto cae en un mensaje neutro.
type MaybeFirebaseError = {
  code?: unknown;
  message?: unknown;
};

const FIRESTORE_MESSAGES: Record<string, string> = {
  "permission-denied": "Permiso denegado al acceder a la base de datos.",
  unauthenticated: "Credenciales inválidas al acceder a la base de datos.",
  unavailable: "La base de datos no está disponible temporalmente.",
  "deadline-exceeded": "La operación en la base de datos tardó demasiado.",
  "not-found": "El recurso solicitado no existe.",
  "already-exists": "El recurso ya existe.",
  "resource-exhausted": "Se excedió la cuota de la base de datos.",
  "failed-precondition": "La operación no cumple una precondición requerida.",
};

export function handleFirebaseErrorMessage(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;

  const { code } = error as MaybeFirebaseError;
  if (typeof code !== "string") return null;

  // Los códigos de Firebase suelen venir como "app/xxx" o gRPC status strings.
  const normalized = code.includes("/") ? code.split("/")[1] : code;

  if (normalized in FIRESTORE_MESSAGES) {
    return FIRESTORE_MESSAGES[normalized];
  }

  // Prefijos típicos del SDK admin de Firebase (auth/*, firestore/*, app/*).
  if (/^(auth|firestore|app|messaging)\//.test(code)) {
    return "Ocurrió un error al comunicarse con Firebase.";
  }

  return null;
}
