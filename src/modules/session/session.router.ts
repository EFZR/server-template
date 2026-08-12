import { SmartRouter } from "../../openapi/smart-router";
import { SessionCookieMiddleware } from "../../middleware/cookie.middleware";
import { SessionController } from "./session.controller";
import { loginBodySchema, sessionResponseSchema } from "./session.schema";

export const SESSION_ROUTER_ROOT = "/session";
const sessionRouter = new SmartRouter(SESSION_ROUTER_ROOT);

// Demo de cookies. login/logout no van detrás del guard (uno abre sesión, el
// otro la cierra); /me sí exige la cookie vía SessionCookieMiddleware.
sessionRouter.post(
  "/login",
  { requestType: { body: loginBodySchema }, responseModel: sessionResponseSchema },
  SessionController.login,
);

sessionRouter.get(
  "/me",
  { responseModel: sessionResponseSchema },
  SessionCookieMiddleware,
  SessionController.me,
);

sessionRouter.post("/logout", { responseModel: sessionResponseSchema }, SessionController.logout);

export default sessionRouter.getRouter();
