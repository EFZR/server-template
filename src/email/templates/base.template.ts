// Plantillas de correo simples basadas en funciones (sin motor externo). Cada
// plantilla devuelve { subject, html, text }. Reemplaza/añade las tuyas.

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

// Layout HTML mínimo y responsivo, reutilizable por todas las plantillas.
function layout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="es">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
  <body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;padding:32px;">
          <tr><td>
            <h1 style="margin:0 0 16px;font-size:20px;">${title}</h1>
            ${bodyHtml}
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

// Ejemplo: correo de bienvenida. Duplica este patrón para nuevas plantillas.
export function welcomeEmail(params: { name: string }): RenderedEmail {
  const subject = "Bienvenido 👋";
  const html = layout(
    subject,
    `<p style="margin:0 0 12px;line-height:1.5;">Hola <strong>${params.name}</strong>,</p>
     <p style="margin:0;line-height:1.5;">Tu cuenta quedó lista. ¡Gracias por unirte!</p>`,
  );
  const text = `Hola ${params.name}, tu cuenta quedó lista. ¡Gracias por unirte!`;
  return { subject, html, text };
}
