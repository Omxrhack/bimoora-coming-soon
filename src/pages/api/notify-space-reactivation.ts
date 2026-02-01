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
            subject: `${reactivatorName || 'Tu pareja'} reactivo el espacio "${spaceName || 'de pareja'}"`,
            html: `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#FFFFFF; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF; padding:48px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

          <!-- Header -->
          <tr>
            <td style="padding-bottom:32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <span style="font-size:24px; font-weight:700; color:#1F2937; letter-spacing:-0.5px;">bimoora</span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block; padding:6px 12px; background:#F3F4F6; border-radius:6px; font-size:11px; font-weight:600; color:#6B7280; text-transform:uppercase; letter-spacing:0.5px;">Notificacion</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF; border-radius:16px; border:1px solid #E5E7EB; overflow:hidden;">
                
                <!-- Card Header -->
                <tr>
                  <td style="padding:32px 32px 24px 32px; border-bottom:1px solid #F3F4F6;">
                    <p style="margin:0 0 8px 0; font-size:13px; color:#6B7280; font-weight:500;">
                      Espacio reactivado
                    </p>
                    <h1 style="margin:0; font-size:22px; font-weight:700; color:#111827; line-height:1.3;">
                      ${reactivatorName || 'Tu pareja'} reactivo el espacio
                    </h1>
                  </td>
                </tr>

                <!-- Card Body -->
                <tr>
                  <td style="padding:24px 32px;">
                    <p style="margin:0 0 20px 0; font-size:15px; color:#374151; line-height:1.6;">
                      Hola <strong>${partnerName || 'querido/a'}</strong>,
                    </p>
                    <p style="margin:0 0 24px 0; font-size:15px; color:#374151; line-height:1.6;">
                      Te contamos que <strong>${reactivatorName || 'tu pareja'}</strong> decidio reactivar el espacio <strong>"${spaceName || 'de pareja'}"</strong> en Bimoora.
                    </p>

                    <!-- Info Box -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB; border-radius:12px; margin-bottom:24px;">
                      <tr>
                        <td style="padding:20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Espacio</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${spaceName || 'de pareja'}</p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Reactivado por</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${reactivatorName || 'Tu pareja'}</p>
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <span style="font-size:12px; color:#6B7280;">Estado</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">Activo</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>

                    <p style="margin:0 0 24px 0; font-size:14px; color:#374151; line-height:1.6;">
                      El espacio vuelve a estar activo y disponible para ambos. Podran retomar el uso del espacio para registrar recuerdos, acordar objetivos y cuidar su comunicacion.
                    </p>

                    <!-- CTA Button -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td>
                          <a href="https://bimoora.com/dashboard" 
                             style="display:inline-block; background:#111827; color:#FFFFFF; text-decoration:none; padding:14px 28px; border-radius:10px; font-weight:600; font-size:14px;">
                            Ir a Bimoora
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Card Footer -->
                <tr>
                  <td style="padding:20px 32px; background:#F9FAFB; border-top:1px solid #F3F4F6;">
                    <p style="margin:0; font-size:13px; color:#6B7280; line-height:1.5;">
                      Si tienes dudas o necesitas apoyo, puedes contactar a nuestro equipo de soporte.
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:32px 0 0 0; text-align:center;">
              <p style="margin:0 0 8px 0; font-size:12px; color:#9CA3AF;">
                Este es un mensaje automatico de Bimoora.
              </p>
              <p style="margin:0 0 16px 0; font-size:12px; color:#9CA3AF;">
                2025 Bimoora. Todos los derechos reservados.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="padding:0 8px;">
                    <a href="https://bimoora.com" style="font-size:12px; color:#6B7280; text-decoration:none;">Inicio</a>
                  </td>
                  <td style="color:#D1D5DB;">|</td>
                  <td style="padding:0 8px;">
                    <a href="https://bimoora.com/help" style="font-size:12px; color:#6B7280; text-decoration:none;">Ayuda</a>
                  </td>
                  <td style="color:#D1D5DB;">|</td>
                  <td style="padding:0 8px;">
                    <a href="https://bimoora.com/privacy" style="font-size:12px; color:#6B7280; text-decoration:none;">Privacidad</a>
                  </td>
                </tr>
              </table>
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
