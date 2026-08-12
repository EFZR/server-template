import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";

export const registry = new OpenAPIRegistry();

// Esquema de seguridad para Swagger: el cliente se autentica con una API Key
// opaca en la cabecera `x-api-key`. La presencia de ApiKeyMiddleware en la
// cadena de una ruta hace que SmartRouter la marque con esta seguridad.
export const apiKeyAuth = registry.registerComponent("securitySchemes", "apiKeyAuth", {
  type: "apiKey",
  in: "header",
  name: "x-api-key",
});
