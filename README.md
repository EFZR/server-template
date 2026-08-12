# Server Template

Plantilla de servidor **TypeScript + Express + Firestore** lista para producción, opinada y con
todo lo que un servicio real necesita. Se despliega como contenedor a **Google Cloud Run**.

## ¿Qué trae incluido?

| Bloque                    | Dónde                                                | Qué hace                                                                          |
| ------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| **SmartRouter + OpenAPI** | `src/openapi/`                                       | Declara ruta + validación Zod + doc Swagger en una sola llamada                   |
| **Errores tipados**       | `src/errors/` + `src/middleware/error.middleware.ts` | `BadRequest`, `NotFound`, `Conflict`, `TooManyRequests`, … + handler de cola      |
| **Auth API Key**          | `src/middleware/apiKey.middleware.ts`                | `x-api-key` con claves hasheadas (SHA-256), comparación en tiempo constante       |
| **Cookies**               | `src/utils/cookies.util.ts` + `src/middleware/cookie.middleware.ts` + módulo `session`       | Cookies httpOnly (firmadas si `COOKIE_SECRET`); `SessionCookieMiddleware` protege rutas y expone `req.session`                    |
| **Email**                 | `src/lib/email.service.ts` + `src/email/templates/`  | Envío SMTP con nodemailer + plantillas HTML                                       |
| **Rate limiting**         | `src/middleware/rateLimit.middleware.ts`             | Limitador de ventana fija en memoria                                              |
| **Logging**               | `src/lib/logger.service.ts`                          | Winston + Morgan (JSON a stdout en prod; consola + rotación de archivos en local) |
| **Config validada**       | `src/config/env.config.ts`                           | Valida `process.env` con Zod; **falla al arrancar** si falta algo                 |
| **Firestore (ADC)**       | `src/lib/firebase.service.ts`                        | Singleton `firestore` con Application Default Credentials                         |
| **Módulos de ejemplo**    | `src/modules/example`, `src/modules/session`         | CRUD genérico (con filtros, paginación, bulk, email) y demo de cookies            |
| **Infra + CI/CD**         | `terraform/`, `.github/workflows/`                   | Terraform (dev/prod) + GitHub Actions a Cloud Run vía WIF                         |

## Requisitos

- Node 24+
- `gcloud` con ADC para correr local: `gcloud auth application-default login`

## Setup local

```bash
npm install
cp .env.example .env          # ajusta GOOGLE_PROJECT y API_KEYS
npm run hash-key -- demo      # genera una API key; pega la "entrada" en API_KEYS
npm run dev                   # http://localhost:3000  (Swagger en /swagger)
```

## Comandos

```bash
npm run dev       # tsx watch
npm run build     # tsc → dist/ (build de CI/Docker; debe pasar limpio)
npm run start     # node dist/index.js
npm run lint      # eslint (no explicit any; unused vars = error)
npm run hash-key  # genera par keyId:sha256hex para API_KEYS
```

## Cómo agregar un módulo

Copia `src/modules/example/` como referencia. Cada módulo tiene:

- `*.schema.ts` — Zod + tipos inferidos (fuente de verdad de request/response)
- `*.controller.ts` — clase con métodos **estáticos** `(req, res)`
- `*.router.ts` — cablea rutas con `SmartRouter` y exporta `default router` + `X_ROUTER_ROOT`
- `*.utils.ts` / `*.constants.ts` — lógica y constantes

Luego regístralo en `src/route/route.ts`.

## Autenticación

El cliente manda `x-api-key: <clave>`. El servidor guarda solo el **hash** de las claves
permitidas (`API_KEYS`, pares `keyId:sha256hex`). Genera claves con `npm run hash-key`. En Cloud
Run, `API_KEYS` viene de Secret Manager (ver `terraform/`).

## Endpoints de ejemplo

| Método                    | Ruta                             | Qué muestra                                         |
| ------------------------- | -------------------------------- | --------------------------------------------------- |
| POST/GET/PUT/PATCH/DELETE | `/api/examples[...]`             | CRUD + filtros + paginación por cursor + rate limit |
| POST                      | `/api/examples/bulk`             | Upsert masivo (≤450)                                |
| POST                      | `/api/examples/:sku/notify`      | Envío de correo (email.service)                     |
| POST/GET/POST             | `/api/session/{login,me,logout}` | Cookies httpOnly                                    |
| GET                       | `/health`                        | Liveness (sin auth)                                 |

> Estos módulos son **ejemplos**: elimínalos o adáptalos a tu dominio.

## Personalizar el template para tu proyecto

1. `package.json` → `name`/`description`.
2. `terraform/` y `.github/workflows/` → reemplaza los placeholders `YOUR_*` por tu proyecto GCP,
   número de proyecto, SA deployer y WIF.
3. `service_name` en `terraform/modules/service/variables.tf` (afecta nombre de servicio, SA,
   secreto y repo de imágenes) y `logName` en `src/lib/logger.service.ts`.
4. Sustituye los módulos `example`/`session` por los tuyos.

## Deploy

- **Dockerfile** multi-stage (`node:24-alpine`), escucha en `3000`.
- **Terraform** (`terraform/`): Artifact Registry, SA de runtime (`roles/datastore.user`), secreto de
  API keys, servicio Cloud Run + permisos al deployer de CI. Ver `terraform/README.md`.
- **CI/CD**: push a `dev` → dev; push a `main` → prod. WIF (OIDC, sin llaves).
