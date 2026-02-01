import type { APIRoute } from 'astro'
import { Resend } from 'resend'

export const POST: APIRoute = async ({ request }) => {
    try {
        // Create Resend client inside handler to ensure env vars are available
        const resendApiKey = import.meta.env.RESEND_API_KEY
        if (!resendApiKey) {
            console.error('[EventNotification] Missing RESEND_API_KEY')
            return new Response(
                JSON.stringify({ error: 'Server configuration error' }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            )
        }
        const resend = new Resend(resendApiKey)

        const body = await request.json()
        const { 
            partner_email, 
            partner_name, 
            creator_name, 
            space_title, 
            event_title, 
            event_date, 
            event_description 
        } = body

        if (!partner_email || !event_title || !event_date) {
            return new Response(
                JSON.stringify({ error: 'Missing required fields' }),
                { status: 400, headers: { 'Content-Type': 'application/json' } }
            )
        }

        // Format date for display
        const formattedDate = new Date(event_date).toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })

        const { error } = await resend.emails.send({
            from: 'Bimoora <no-reply@bimoora.com>',
            to: partner_email,
            subject: `Nuevo evento: ${event_title}`,
            html: `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#F9FAFB; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F9FAFB; padding:48px 20px;">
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
                    <span style="display:inline-block; padding:6px 12px; background:#F3F4F6; border-radius:6px; font-size:11px; font-weight:600; color:#6B7280; text-transform:uppercase; letter-spacing:0.5px;">Calendario</span>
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
                      Nuevo evento agregado
                    </p>
                    <h1 style="margin:0; font-size:22px; font-weight:700; color:#111827; line-height:1.3;">
                      ${event_title}
                    </h1>
                  </td>
                </tr>

                <!-- Card Body -->
                <tr>
                  <td style="padding:24px 32px;">
                    <p style="margin:0 0 20px 0; font-size:15px; color:#374151; line-height:1.6;">
                      Hola <strong>${partner_name}</strong>,
                    </p>
                    <p style="margin:0 0 24px 0; font-size:15px; color:#374151; line-height:1.6;">
                      <strong>${creator_name}</strong> ha agregado un nuevo evento al calendario de <strong>${space_title}</strong>.
                    </p>

                    <!-- Event Details Box -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB; border-radius:12px; margin-bottom:24px;">
                      <tr>
                        <td style="padding:20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Evento</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${event_title}</p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Fecha</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${formattedDate}</p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Creado por</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${creator_name}</p>
                              </td>
                            </tr>
                            <tr>
                              <td>
                                <span style="font-size:12px; color:#6B7280;">Espacio</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${space_title}</p>
                              </td>
                            </tr>
                            ${event_description ? `
                            <tr>
                              <td style="padding-top:12px; border-top:1px solid #E5E7EB; margin-top:12px;">
                                <span style="font-size:12px; color:#6B7280;">Descripcion</span>
                                <p style="margin:4px 0 0 0; font-size:14px; color:#374151; line-height:1.5;">${event_description}</p>
                              </td>
                            </tr>
                            ` : ''}
                          </table>
                        </td>
                      </tr>
                    </table>

                    <!-- CTA Button -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td>
                          <a href="https://bimoora.com/dashboard" 
                             style="display:inline-block; background:#111827; color:#FFFFFF; text-decoration:none; padding:14px 28px; border-radius:10px; font-weight:600; font-size:14px;">
                            Ver calendario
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
                      Revisa el calendario para confirmar que la fecha te funciona.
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
                2026 Bimoora. Todos los derechos reservados.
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
</html>`
        });

        if (error) {
            console.error('[EventNotification] Resend error:', error)
            return new Response(
                JSON.stringify({ error: 'Failed to send email' }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            )
        }

        return new Response(
            JSON.stringify({ success: true }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
    } catch (error) {
        console.error('[EventNotification] Unexpected error:', error)
        return new Response(
            JSON.stringify({ error: 'Internal server error' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        )
    }
}
