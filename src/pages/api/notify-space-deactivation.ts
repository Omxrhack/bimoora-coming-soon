import type { APIRoute } from 'astro';
import { Resend } from 'resend';

export const POST: APIRoute = async ({ request }) => {
    try {
        const RESEND_API_KEY = import.meta.env.RESEND_API_KEY;

        if (!RESEND_API_KEY) {
            console.error('RESEND_API_KEY no está configurada');
            return new Response(
                JSON.stringify({ error: 'Configuración de email no disponible' }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const resend = new Resend(RESEND_API_KEY);

        let data;
        try {
            const text = await request.text();
            if (!text || text.trim() === '') {
                return new Response(
                    JSON.stringify({ error: 'El cuerpo de la solicitud está vacío' }),
                    { status: 400, headers: { 'Content-Type': 'application/json' } }
                );
            }
            data = JSON.parse(text);
        } catch (parseError) {
            console.error('Error al parsear JSON:', parseError);
            return new Response(
                JSON.stringify({ error: 'Formato de datos inválido' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const { partnerEmail, partnerName, spaceName, deactivatorName } = data;

        if (!partnerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partnerEmail)) {
            return new Response(
                JSON.stringify({ error: 'Email del partner inválido' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Enviar email de notificación
        const { error: emailError } = await resend.emails.send({
            from: 'Bimoora <notificaciones@suport.bimoora.com>',
            to: [partnerEmail],
            subject: ` Aviso: ${deactivatorName || 'Tu pareja'} está desactivando el espacio "${spaceName || 'de pareja'}"`,
            html: `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Notificación Bimoora</title>
</head>

<body style="margin:0; padding:0; background-color:#F7F5FF; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" style="width:100%; border-collapse:collapse; background-color:#F7F5FF;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" style="width:100%; max-width:560px; border-collapse:collapse;">
          
          <!-- Header / Brand -->
          <tr>
            <td align="center" style="padding-bottom:20px;">
              <div style="font-size:28px; font-weight:800; letter-spacing:0.2px; color:#6D5BD0;">
                Bimoora
              </div>
              <div style="margin-top:6px; font-size:13px; color:#6B7280;">
                Acompañamiento emocional y comunicación consciente
              </div>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td style="background-color:#FFFFFF; border:1px solid #E9E5FF; border-radius:20px; padding:34px 28px; box-shadow:0 10px 30px rgba(109, 91, 208, 0.10);">
              
              <!-- Top tag -->
              <div style="display:inline-block; padding:8px 12px; border-radius:999px; background-color:#F2F0FF; border:1px solid #E9E5FF; color:#4C3FB2; font-size:12px; font-weight:700;">
                Notificación importante
              </div>

              <h1 style="margin:18px 0 10px 0; font-size:22px; line-height:1.25; color:#111827;">
                Hola ${partnerName || 'querido/a'}
              </h1>

              <p style="margin:0 0 18px 0; font-size:15px; line-height:1.7; color:#374151;">
                Te avisamos que <strong style="color:#6D5BD0;">${deactivatorName || 'tu pareja'}</strong> desactivó el espacio
                <strong style="color:#111827;">"${spaceName || 'de pareja'}"</strong> en Bimoora.
              </p>

              <!-- Neutral info panel -->
              <table role="presentation" style="width:100%; border-collapse:collapse; margin:0 0 18px 0;">
                <tr>
                  <td style="background:#FBFAFF; border:1px solid #EEEAFE; border-radius:16px; padding:16px 16px;">
                    <p style="margin:0; font-size:14px; line-height:1.65; color:#4B5563;">
                      <strong style="color:#111827;">¿Qué significa esto?</strong><br />
                      El espacio quedará marcado como <strong style="color:#6D5BD0;">inactivo</strong>.
                      Los recuerdos y datos no se eliminarán, pero el espacio ya no estará disponible para uso activo.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Emotional support section -->
              <table role="presentation" style="width:100%; border-collapse:collapse; margin:0 0 16px 0;">
                <tr>
                  <td style="border-left:4px solid #6D5BD0; padding:8px 0 8px 14px;">
                    <p style="margin:0 0 10px 0; font-size:14px; line-height:1.7; color:#374151;">
                      Si esto te movió emocionalmente, puede ayudar hacer una pausa breve y nombrar lo que estás sintiendo.
                      No tienes que resolverlo todo ahora.
                    </p>
                    <p style="margin:0; font-size:14px; line-height:1.7; color:#374151;">
                      Aquí tienes algunas preguntas para acompañarte con calma:
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Questions list (no emojis) -->
              <ul style="margin:0 0 18px 18px; padding:0; color:#374151; font-size:14px; line-height:1.8;">
                <li style="margin:0 0 6px 0;">¿Qué es lo primero que pensaste al leer este mensaje?</li>
                <li style="margin:0 0 6px 0;">¿Qué emoción está más presente ahora mismo (tristeza, enojo, alivio, confusión, miedo, otra)?</li>
                <li style="margin:0 0 6px 0;">¿Qué parte de esta situación te duele o te preocupa más?</li>
                <li style="margin:0 0 6px 0;">¿Qué significado le estás dando a la desactivación del espacio?</li>
                <li style="margin:0 0 6px 0;">¿Qué te gustaría que tu pareja entendiera sobre cómo te sientes?</li>
                <li style="margin:0 0 6px 0;">¿Qué necesitas hoy: claridad, contención, conversación, tiempo, límites, apoyo?</li>
                <li style="margin:0 0 6px 0;">Si pudieras pedir una cosa concreta, ¿cuál sería?</li>
                <li style="margin:0;">¿Qué acción pequeña y cuidadosa contigo mismo/a puedes hacer en las próximas 2 horas?</li>
              </ul>

              <!-- Optional next step -->
              <table role="presentation" style="width:100%; border-collapse:collapse; margin:0 0 18px 0;">
                <tr>
                  <td style="background:#F9FAFB; border:1px solid #EEF2F7; border-radius:16px; padding:14px 16px;">
                    <p style="margin:0; font-size:13px; line-height:1.65; color:#4B5563;">
                      <strong style="color:#111827;">Siguiente paso sugerido:</strong>
                      si lo sientes apropiado, intenta iniciar una conversación breve con tu pareja usando una frase clara como
                      “Me gustaría entender qué te llevó a tomar esta decisión y compartirte cómo me está afectando”.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Support note -->
              <p style="margin:0; font-size:13px; line-height:1.7; color:#6B7280;">
                Si tienes preguntas o crees que esto fue un error, puedes comunicarte con tu pareja o con nuestro equipo de soporte.
              </p>

              <!-- Divider -->
              <div style="height:1px; background:#EFEAFE; margin:22px 0;"></div>

              <p style="margin:0; font-size:12px; line-height:1.6; color:#9CA3AF;">
                Nota: Bimoora ofrece acompañamiento y herramientas de comunicación. Si sientes que estás en riesgo o necesitas ayuda inmediata,
                busca apoyo profesional o servicios de emergencia en tu localidad.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding-top:18px; text-align:center;">
              <p style="margin:0 0 6px 0; font-size:12px; color:#9CA3AF;">
                Este es un mensaje automático de notificación.
              </p>
              <p style="margin:0; font-size:12px; color:#9CA3AF;">
                © 2026 Bimoora. Todos los derechos reservados.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>

            `
        });

        if (emailError) {
            console.error('Error enviando email de notificación:', emailError);
            return new Response(
                JSON.stringify({ error: 'Error enviando notificación', details: emailError }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
        }

        return new Response(
            JSON.stringify({ success: true, message: 'Notificación enviada' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
        );

    } catch (error) {
        console.error('Error en notify-space-deactivation:', error);
        return new Response(
            JSON.stringify({ error: 'Error interno del servidor' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
};
