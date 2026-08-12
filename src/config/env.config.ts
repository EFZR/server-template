import z from "zod";
import dotenv from "dotenv";

dotenv.config();

function getEnvVar() {
  const result = envVarsSchema.safeParse(process.env);
  if (result.success) {
    return result.data;
  }

  const details = result.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");

  throw new Error(`Variables de entorno inválidas o faltantes:\n${details}`);
}

// Par keyId → hash SHA-256 (hex) de una clave de API permitida. La clave cruda
// nunca vive en el servidor: solo su hash. Ver apiKey.middleware.ts.
export type ApiKeyEntry = { keyId: string; hash: string };

function parseApiKeys(raw: string): ApiKeyEntry[] {
  return raw
    .split(",")
    .map((pair) => pair.trim())
    .filter((pair) => pair.length > 0)
    .map((pair) => {
      const [keyId, hash] = pair.split(":").map((part) => part.trim());
      if (!keyId || !hash || !/^[a-f0-9]{64}$/i.test(hash)) {
        throw new Error(
          `API_KEYS entry "${pair}" inválido. Formato esperado keyId:sha256hex (64 hex).`,
        );
      }
      return { keyId, hash: hash.toLowerCase() };
    });
}

const envVarsSchema = z.object({
  ENVIRONMENT: z.enum(["development", "staging", "production"]),
  PORT_SERVER: z.string().optional(),

  GOOGLE_PROJECT: z.string().min(1),
  GOOGLE_LOCATION: z.string().min(1).default("us-central1"),

  // Claves de API permitidas (pares keyId:sha256hex, coma-separados).
  API_KEYS: z
    .string({ message: "API_KEYS es obligatorio." })
    .min(1)
    .transform((value, ctx) => {
      try {
        const entries = parseApiKeys(value);
        if (entries.length === 0) {
          ctx.addIssue({ code: "custom", message: "API_KEYS no puede estar vacío." });
          return z.NEVER;
        }
        return entries;
      } catch (err) {
        ctx.addIssue({
          code: "custom",
          message: err instanceof Error ? err.message : "API_KEYS inválido.",
        });
        return z.NEVER;
      }
    }),

  // Orígenes permitidos por CORS (coma-separados). Vacío = sin whitelist.
  CORS_ORIGINS: z
    .string()
    .optional()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    ),

  LOG_LEVEL: z.enum(["error", "warn", "info", "http", "debug"]).optional().default("info"),

  // Secreto para firmar cookies (opcional). Si se define, las cookies emitidas
  // por cookies.util van firmadas (req.signedCookies). Ver utils/cookies.util.ts.
  COOKIE_SECRET: z.string().min(1).optional(),

  // --- Email (opcional): si SMTP_HOST está vacío, email.service lanza un error
  // claro al intentar enviar. Deja estas vars vacías si no usas correo. ---
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
});

type EnvVars = z.infer<typeof envVarsSchema>;

export const ENV_VARS: EnvVars = getEnvVar();
