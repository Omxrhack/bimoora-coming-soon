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

        const { partnerEmail, partnerName, spaceName, reactivatorName } = data;

        if (!partnerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(partnerEmail)) {
            return new Response(
                JSON.stringify({ error: 'Email del partner inválido' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Enviar email de notificación de reactivación
        const { error: emailError } = await resend.emails.send({
            from: 'Bimoora <notificaciones@suport.bimoora.com>',
            to: [partnerEmail],
            subject: `¡Buenas noticias! ${reactivatorName || 'Tu pareja'} reactivó el espacio "${spaceName || 'de pareja'}"`,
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

              <!-- Top tag - Calm Positive -->
              <div style="display:inline-block; padding:8px 12px; border-radius:999px; background-color:#EFF6FF; border:1px solid #DBEAFE; color:#1D4ED8; font-size:12px; font-weight:700;">
                Actualización del espacio
              </div>

              <h1 style="margin:18px 0 10px 0; font-size:22px; line-height:1.25; color:#111827;">
                Hola ${partnerName || 'querido/a'}
              </h1>

              <p style="margin:0 0 18px 0; font-size:15px; line-height:1.7; color:#374151;">
                Te contamos que <strong style="color:#6D5BD0;">${reactivatorName || 'tu pareja'}</strong> decidió
                <strong style="color:#1D4ED8;">reactivar</strong> el espacio
                <strong style="color:#111827;">"${spaceName || 'de pareja'}"</strong> en Bimoora.
              </p>

              <!-- Info panel -->
              <table role="presentation" style="width:100%; border-collapse:collapse; margin:0 0 18px 0;">
                <tr>
                  <td style="background:#F8FAFF; border:1px solid #E6ECFF; border-radius:16px; padding:16px 16px;">
                    <p style="margin:0; font-size:14px; line-height:1.65; color:#374151;">
                      <strong style="color:#111827;">¿Qué significa esto?</strong><br />
                      El espacio vuelve a estar <strong>activo</strong> y disponible para ambos. Podrán retomar el uso del
                      espacio para registrar recuerdos, acordar objetivos y cuidar su comunicación.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Emotional support section (more therapist-like) -->
              <table role="presentation" style="width:100%; border-collapse:collapse; margin:0 0 16px 0;">
                <tr>
                  <td style="border-left:4px solid #6D5BD0; padding:8px 0 8px 14px;">
                    <p style="margin:0 0 10px 0; font-size:14px; line-height:1.7; color:#374151;">
                      Reactivar un espacio puede sentirse esperanzador, pero también puede traer dudas, cautela o emociones mezcladas.
                      No hay una forma “correcta” de vivirlo. Lo importante es darles un lugar a lo que cada uno siente y necesita.
                    </p>
                    <p style="margin:0; font-size:14px; line-height:1.7; color:#374151;">
                      Si te sirve, aquí tienes preguntas para reflexionar y conversar con calma:
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Questions list (no emojis, more psychological depth) -->
              <ul style="margin:0 0 18px 18px; padding:0; color:#374151; font-size:14px; line-height:1.85;">
                <li style="margin:0 0 6px 0;">¿Qué sentiste al enterarte de que el espacio fue reactivado?</li>
                <li style="margin:0 0 6px 0;">¿Qué te gustaría que cambiara, de manera concreta, a partir de esta reactivación?</li>
                <li style="margin:0 0 6px 0;">¿Qué necesidades tuyas te gustaría que fueran tomadas en cuenta (seguridad, claridad, cercanía, respeto, tiempo)?</li>
                <li style="margin:0 0 6px 0;">¿Qué límites o acuerdos te harían sentir más tranquilo/a para retomar el espacio?</li>
                <li style="margin:0 0 6px 0;">¿Qué temas conviene hablar antes de “volver a lo de antes” para evitar malentendidos?</li>
                <li style="margin:0 0 6px 0;">¿Qué señales te indicarían que están avanzando en una dirección saludable?</li>
                <li style="margin:0 0 6px 0;">¿Qué te gustaría reconocer de tu pareja en este paso, si es que lo hay?</li>
                <li style="margin:0 0 6px 0;">Si aparece un conflicto, ¿cómo les gustaría manejarlo esta vez (pausas, tono, tiempos, reparación)?</li>
                <li style="margin:0;">¿Qué pequeña acción podrían hacer hoy que sea realista y cuide la conexión?</li>
              </ul>

              <!-- Next step: conversation structure -->
              <table role="presentation" style="width:100%; border-collapse:collapse; margin:0 0 18px 0;">
                <tr>
                  <td style="background:#F9FAFB; border:1px solid #EEF2F7; border-radius:16px; padding:14px 16px;">
                    <p style="margin:0; font-size:13px; line-height:1.7; color:#4B5563;">
                      <strong style="color:#111827;">Siguiente paso sugerido:</strong><br />
                      Propón una conversación breve con estructura simple:
                      <strong>1)</strong> cómo te sientes,
                      <strong>2)</strong> qué necesitas,
                      <strong>3)</strong> una petición concreta.
                      Por ejemplo: “Al ver que el espacio volvió a estar activo, me siento con esperanza y también con cautela.
                      Me gustaría que acordemos cómo vamos a usarlo y qué cambia a partir de ahora. ¿Podemos hablar 15 minutos hoy o mañana?”
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0; font-size:13px; line-height:1.7; color:#6B7280;">
                Si tienes dudas o necesitas apoyo técnico, puedes contactar a nuestro equipo de soporte.
              </p>

              <!-- Divider -->
              <div style="height:1px; background:#EFEAFE; margin:22px 0;"></div>

              <p style="margin:0; font-size:12px; line-height:1.6; color:#9CA3AF;">
                Nota: Bimoora ofrece acompañamiento y herramientas de comunicación. Si en algún momento te sientes en riesgo
                o necesitas ayuda inmediata, busca apoyo profesional o servicios de emergencia en tu localidad.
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
            console.error('Error enviando email de reactivación:', emailError);
            return new Response(
                JSON.stringify({ error: 'Error enviando notificación', details: emailError }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
        }

        return new Response(
            JSON.stringify({ success: true, message: 'Notificación de reactivación enviada' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
        );

    } catch (error) {
        console.error('Error en notify-space-reactivation:', error);
        return new Response(
            JSON.stringify({ error: 'Error interno del servidor' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
};
