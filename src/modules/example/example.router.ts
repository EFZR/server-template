import { SmartRouter } from "../../openapi/smart-router";
import { ApiKeyMiddleware } from "../../middleware/apiKey.middleware";
import { rateLimit } from "../../middleware/rateLimit.middleware";
import { ExampleController } from "./example.controller";
import {
  itemBodySchema,
  itemBulkResponseSchema,
  itemBulkSchema,
  itemListQuerySchema,
  itemListResponseSchema,
  itemPatchSchema,
  itemReplaceSchema,
  itemResponseSchema,
  itemSkuParamSchema,
  notifyBodySchema,
} from "./example.schema";

export const EXAMPLE_ROUTER_ROOT = "/examples";
const exampleRouter = new SmartRouter(EXAMPLE_ROUTER_ROOT);

// Rate limit de ejemplo: máx. 20 escrituras cada 10s por IP+ruta.
const writeLimit = rateLimit({ windowMs: 10_000, max: 20 });
// Más estricto para el envío de correo.
const notifyLimit = rateLimit({ windowMs: 60_000, max: 5 });

exampleRouter.post(
  "/",
  { requestType: { body: itemBodySchema }, responseModel: itemResponseSchema },
  ApiKeyMiddleware,
  writeLimit,
  ExampleController.createItem,
);

exampleRouter.post(
  "/bulk",
  { requestType: { body: itemBulkSchema }, responseModel: itemBulkResponseSchema },
  ApiKeyMiddleware,
  writeLimit,
  ExampleController.bulkUpsertItems,
);

exampleRouter.get(
  "/",
  { requestType: { query: itemListQuerySchema }, responseModel: itemListResponseSchema },
  ApiKeyMiddleware,
  ExampleController.listItems,
);

exampleRouter.get(
  "/:sku",
  { requestType: { params: itemSkuParamSchema }, responseModel: itemResponseSchema },
  ApiKeyMiddleware,
  ExampleController.getItem,
);

exampleRouter.put(
  "/:sku",
  {
    requestType: { params: itemSkuParamSchema, body: itemReplaceSchema },
    responseModel: itemResponseSchema,
  },
  ApiKeyMiddleware,
  writeLimit,
  ExampleController.replaceItem,
);

exampleRouter.patch(
  "/:sku",
  {
    requestType: { params: itemSkuParamSchema, body: itemPatchSchema },
    responseModel: itemResponseSchema,
  },
  ApiKeyMiddleware,
  writeLimit,
  ExampleController.patchItem,
);

exampleRouter.delete(
  "/:sku",
  { requestType: { params: itemSkuParamSchema }, responseModel: itemResponseSchema },
  ApiKeyMiddleware,
  ExampleController.deleteItem,
);

exampleRouter.post(
  "/:sku/notify",
  {
    requestType: { params: itemSkuParamSchema, body: notifyBodySchema },
    responseModel: itemResponseSchema,
  },
  ApiKeyMiddleware,
  notifyLimit,
  ExampleController.notifyItem,
);

export default exampleRouter.getRouter();
