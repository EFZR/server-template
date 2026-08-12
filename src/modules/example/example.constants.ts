// Colección de Firestore del recurso de ejemplo. El id del documento es el `sku`
// (clave natural provista por el cliente).
export const EXAMPLE_COLLECTION = "items";

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;

// Firestore limita a 500 escrituras por WriteBatch; dejamos margen.
export const MAX_BULK_ITEMS = 450;
