import * as yaml from "yaml";
import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { OpenAPIObjectConfigV31 } from "@asteasolutions/zod-to-openapi/dist/v3.1/openapi-generator";
import { registry } from "./swagger-instance";

export function getOpenApiDocumentation(): OpenAPIObjectConfigV31 {
  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      version: "1",
      title: "Server Template",
      description:
        "Plantilla de servidor TypeScript/Express + Firestore. Autenticación por API Key en la cabecera x-api-key.",
    },
    servers: [{ url: "/api" }],
  });
}

export function convertDocumentToYaml() {
  const docs = getOpenApiDocumentation();
  return yaml.stringify(docs);
}
