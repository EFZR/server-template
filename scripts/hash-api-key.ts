import crypto from "node:crypto";

/**
 * Genera un par `keyId:sha256hex` para la variable API_KEYS a partir de una
 * clave cruda. Si no pasas la clave, se genera una aleatoria segura y se imprime
 * (guárdala: es lo único que el cliente necesita; el servidor solo verá el hash).
 *
 *   npm run hash-key -- <keyId> [claveCruda]
 *
 * Ej:  npm run hash-key -- cliente-acme
 *      npm run hash-key -- cliente-acme mi-clave-secreta
 */
function main() {
  const [keyId, rawArg] = process.argv.slice(2);

  if (!keyId) {
    console.error("Uso: npm run hash-key -- <keyId> [claveCruda]");
    process.exit(1);
  }

  const raw = rawArg ?? crypto.randomBytes(24).toString("base64url");
  const hash = crypto.createHash("sha256").update(raw).digest("hex");

  console.log("");
  console.log(`  keyId:            ${keyId}`);
  console.log(`  clave (cliente):  ${raw}`);
  console.log(`  entrada API_KEYS: ${keyId}:${hash}`);
  console.log("");
  console.log("  → Entrega la 'clave (cliente)' al cliente (header x-api-key).");
  console.log("  → Agrega la 'entrada API_KEYS' a la env/secret del servidor.");
  console.log("");
}

main();
