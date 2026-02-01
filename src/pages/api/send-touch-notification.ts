import type { APIRoute } from "astro"
import { createClient } from "@supabase/supabase-js"
import { Resend } from "resend"

// Mensajes según el tipo de toque
function getTouchMessage(touchType: string, payload: string): string {
    if (touchType === 'emoji') {
        return 'te envió un toque de amor'
    }
    if (touchType === 'phrase') {
        const [text] = payload.split('|')
        return `te dice: "${text}"`
    }
    return 'te envió un mensaje especial'
}

function generateEmailHTML(
    recipientName: string,
    senderName: string,
    touchType: string,
    payload: string,
    spaceTitle?: string
): string {
    const description = getTouchMessage(touchType, payload)
    const now = new Date()
    const formattedDate = now.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })
    
    return `<!DOCTYPE html>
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
                      Nuevo mensaje recibido
                    </p>
                    <h1 style="margin:0; font-size:22px; font-weight:700; color:#111827; line-height:1.3;">
                      ${senderName} ${description}
                    </h1>
                  </td>
                </tr>

                <!-- Card Body -->
                <tr>
                  <td style="padding:24px 32px;">
                    <p style="margin:0 0 20px 0; font-size:15px; color:#374151; line-height:1.6;">
                      Hola <strong>${recipientName}</strong>,
                    </p>
                    <p style="margin:0 0 24px 0; font-size:15px; color:#374151; line-height:1.6;">
                      Tienes un nuevo toque en tu espacio compartido. Entra a Bimoora para ver el mensaje completo y responder.
                    </p>

                    <!-- Info Box -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB; border-radius:12px; margin-bottom:24px;">
                      <tr>
                        <td style="padding:20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Remitente</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${senderName}</p>
                              </td>
                            </tr>
                            ${spaceTitle ? `
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Espacio</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${spaceTitle}</p>
                              </td>
                            </tr>
                            ` : ''}
                            <tr>
                              <td>
                                <span style="font-size:12px; color:#6B7280;">Fecha</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${formattedDate}</p>
                              </td>
                            </tr>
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
                            Ver mensaje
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
                      Si no reconoces esta actividad, revisa tu cuenta en Bimoora.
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
}

export const POST: APIRoute = async ({ request }) => {
    try {
        // Create clients inside the handler to ensure env vars are available
        const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL
        const supabaseServiceKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY
        const resendApiKey = import.meta.env.RESEND_API_KEY

        if (!supabaseUrl || !supabaseServiceKey) {
            console.error('[touch-notification] Missing Supabase credentials')
            return new Response(JSON.stringify({ error: 'Server configuration error' }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
        const resend = new Resend(resendApiKey)

        const body = await request.json()
        const { couple_id, sender_id, touch_type, payload } = body

        if (!couple_id || !sender_id) {
            return new Response(JSON.stringify({ error: 'Missing required fields' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        // Obtener info del sender
        const { data: senderProfile } = await supabaseAdmin
            .from('profiles')
            .select('display_name')
            .eq('id', sender_id)
            .single()

        // Obtener el partner (receptor)
        const { data: members } = await supabaseAdmin
            .from('couple_members')
            .select('user_id')
            .eq('couple_id', couple_id)
            .neq('user_id', sender_id)

        if (!members || members.length === 0) {
            return new Response(JSON.stringify({ error: 'Partner not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        const partnerId = members[0].user_id

        // Obtener info del partner desde profiles
        const { data: partnerProfile } = await supabaseAdmin
            .from('profiles')
            .select('display_name')
            .eq('id', partnerId)
            .single()

        // Obtener email del partner desde auth.users (usando admin API)
        const { data: partnerAuth, error: authError } = await supabaseAdmin.auth.admin.getUserById(partnerId)
        
        if (authError || !partnerAuth?.user?.email) {
            console.error('[touch-notification] Partner auth error:', authError)
            return new Response(JSON.stringify({ error: 'Partner email not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        const partnerEmail = partnerAuth.user.email

        // Obtener titulo del espacio
        const { data: spaceData } = await supabaseAdmin
            .from('couple_spaces')
            .select('title')
            .eq('id', couple_id)
            .single()

        const senderName = senderProfile?.display_name || 'Tu pareja'
        const recipientName = partnerProfile?.display_name || 'Hola'
        const spaceTitle = spaceData?.title

        // Enviar email
        await resend.emails.send({
            from: 'Bimoora <amor@bimoora.com>',
            to: partnerEmail,
            subject: `${senderName} te envio un toque en Bimoora`,
            html: generateEmailHTML(recipientName, senderName, touch_type, payload, spaceTitle)
        })

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        })

    } catch (error: any) {
        console.error('[touch-notification] Error:', error)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}
