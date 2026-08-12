# CLAUDE.md

Guía para Claude Code al trabajar en este repositorio.

## Overview

Plantilla de servidor TypeScript/Express + Firestore, desplegable a Cloud Run. Trae listos:
SmartRouter + OpenAPI/Swagger, errores tipados + middleware de cola, auth `x-api-key`, cookies,
email (nodemailer), rate limiting, logging Winston/Morgan, config Zod que revienta al arrancar, y
módulos de ejemplo (`example`, `session`). Infra en Terraform + CI/CD en GitHub Actions.

## Commands
```bash
npm run dev      # tsx watch
npm run build    # tsc → dist/ (build de CI/Docker; debe pasar limpio)
npm run lint     # eslint (no explicit any; unused vars = error)
npm run hash-key -- <keyId> [claveCruda]   # genera par keyId:sha256hex para API_KEYS
```

## Arquitectura

### Layout de módulos
`src/modules/<name>/` con: `*.schema.ts` (Zod + tipos), `*.controller.ts` (clase con métodos
**estáticos**), `*.router.ts` (SmartRouter + `X_ROUTER_ROOT`), `*.utils.ts` / `*.constants.ts`.
Se montan bajo `/api` en `src/route/route.ts`. Referencia: `src/modules/example/`.

### SmartRouter (`src/openapi/smart-router.ts`)
Una llamada registra el path en OpenAPI (`/swagger`), instala validación Zod y envuelve el handler
en `express-async-handler`. El **último** middleware es el handler (su nombre → título Swagger). La
seguridad en Swagger se infiere por la presencia de `ApiKeyMiddleware`. La validación corre
**después** de los middlewares (auth antes que validación → 401 antes que 400).

### Auth
`x-api-key` (`src/middleware/apiKey.middleware.ts`): el servidor guarda solo el hash SHA-256 de las
claves (`ENV_VARS.API_KEYS`); comparación en tiempo constante; fija `req.client`.

### Bloques reutilizables
- **Cookies:** `src/utils/cookies.util.ts` (httpOnly, firmadas si `COOKIE_SECRET`) + `SessionCookieMiddleware` (`src/middleware/cookie.middleware.ts`, exige la cookie y expone `req.session`); demo en `session`.
- **Email:** `src/lib/email.service.ts` (nodemailer SMTP, lazy) + `src/email/templates/`.
- **Rate limit:** `src/middleware/rateLimit.middleware.ts` (`rateLimit({ windowMs, max })`). En memoria
  → por instancia; para límite global usa un store compartido.

### Errores
Lanza los errores de `src/errors/custom.errors.ts`. `ErrorMiddleware` da forma
`{ errors: { message, error, context } }`, mapea errores de Firebase y cae a 500.

### Firestore / Config
`src/lib/firebase.service.ts` exporta `firestore` (ADC + `projectId` de `GOOGLE_PROJECT`).
`src/config/env.config.ts` valida `process.env` con Zod y lanza al arrancar; agrega vars ahí y en
`.env.example`.

## Convenciones
- **No `any`** (`@typescript-eslint/no-explicit-any` = error): usa `unknown` + narrowing, `z.unknown()`.
- **Nunca mandes `undefined` a Firestore**: usa `cleanObject` (`src/common/common.utils.ts`).
- Usa los helpers de `src/types.ts` (`TypedRequest<Body>`, …). Prefija con `_` lo no usado.
- Mensajes al usuario en **español**.

## Deploy
Dockerfile multi-stage (`node:24-alpine`, puerto 3000). Terraform en `terraform/` (dev/prod) — ver
`terraform/README.md`; reemplaza los placeholders `YOUR_*`. CI: push `dev`→dev, `main`→prod (WIF).

## Logging
Winston + Morgan (HTTP como JSON). Local: consola + rotación diaria en `logs/`. Prod: JSON a stdout →
Cloud Logging.
