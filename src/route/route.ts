import { Router } from "express";

import exampleRouter, { EXAMPLE_ROUTER_ROOT } from "../modules/example/example.router";
import sessionRouter, { SESSION_ROUTER_ROOT } from "../modules/session/session.router";

const router = Router();

// Registra aquí cada módulo: crea la carpeta en src/modules/<name>, exporta
// `default router` + su constante ROOT, e impórtalo abajo.
router.use(EXAMPLE_ROUTER_ROOT, exampleRouter);
router.use(SESSION_ROUTER_ROOT, sessionRouter);

export default router;
