import type { APIRoute } from "astro"
import { createClient } from "@supabase/supabase-js"
import { Resend } from "resend"

interface AnniversaryData {
    couple_id: string
    space_title: string
    relationship_started_on: string
    anniversary_date: string
    anniversary_type: 'monthly' | 'yearly'
    months_together: number
    years_together: number
    days_until: number
    member1_id: string
    member1_email: string
    member1_name: string
    member2_id: string
    member2_email: string
    member2_name: string
}

// Generar mensaje basado en el contexto
function generateMessage(data: AnniversaryData, isReminder: boolean): { subject: string, title: string, message: string } {
    const { anniversary_type, months_together, years_together } = data
    
    if (anniversary_type === 'yearly') {
        if (isReminder) {
            return {
                subject: `En 5 dias celebran ${years_together} ${years_together === 1 ? 'ano' : 'anos'} juntos`,
                title: `Se acerca una fecha especial`,
                message: `En solo 5 dias celebraran ${years_together} ${years_together === 1 ? 'ano' : 'anos'} de amor juntos. Es el momento perfecto para planear algo especial.`
            }
        } else {
            return {
                subject: `Feliz ${years_together} ${years_together === 1 ? 'ano' : 'anos'} juntos`,
                title: `Feliz Aniversario`,
                message: `Hoy celebran ${years_together} ${years_together === 1 ? 'ano' : 'anos'} de amor juntos. Que este dia este lleno de amor, recuerdos y nuevos suenos por cumplir.`
            }
        }
    } else {
        // Monthly anniversary
        if (isReminder) {
            return {
                subject: `En 5 dias cumplen ${months_together} ${months_together === 1 ? 'mes' : 'meses'}`,
                title: `Se acerca su mensiversario`,
                message: `En 5 dias celebraran ${months_together} ${months_together === 1 ? 'mes' : 'meses'} juntos. Cada mes es un logro, no olviden celebrar su amor.`
            }
        } else {
            return {
                subject: `Feliz ${months_together} ${months_together === 1 ? 'mes' : 'meses'} juntos`,
                title: `Feliz Mensiversario`,
                message: `Hoy cumplen ${months_together} ${months_together === 1 ? 'mes' : 'meses'} de amor. Aprovechen este dia para recordar por que se eligieron el uno al otro.`
            }
        }
    }
}

// Generar HTML del email
function generateEmailHTML(
    recipientName: string, 
    partnerName: string, 
    data: AnniversaryData, 
    isReminder: boolean
): string {
    const { title, message } = generateMessage(data, isReminder)
    const formattedDate = new Date(data.anniversary_date).toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    })

    const timeLabel = data.anniversary_type === 'yearly' 
        ? `${data.years_together} ${data.years_together === 1 ? 'ano' : 'anos'}`
        : `${data.months_together} ${data.months_together === 1 ? 'mes' : 'meses'}`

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
                    <span style="display:inline-block; padding:6px 12px; background:#F3F4F6; border-radius:6px; font-size:11px; font-weight:600; color:#6B7280; text-transform:uppercase; letter-spacing:0.5px;">Aniversario</span>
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
                      ${isReminder ? 'Recordatorio' : 'Celebracion'}
                    </p>
                    <h1 style="margin:0; font-size:22px; font-weight:700; color:#111827; line-height:1.3;">
                      ${title}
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
                      ${message}
                    </p>

                    <!-- Info Box -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB; border-radius:12px; margin-bottom:24px;">
                      <tr>
                        <td style="padding:20px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Fecha</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827; text-transform:capitalize;">${formattedDate}</p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Tiempo juntos</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${timeLabel}</p>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-bottom:12px;">
                                <span style="font-size:12px; color:#6B7280;">Tu pareja</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${partnerName}</p>
                              </td>
                            </tr>
                            ${data.space_title ? `
                            <tr>
                              <td>
                                <span style="font-size:12px; color:#6B7280;">Espacio</span>
                                <p style="margin:4px 0 0 0; font-size:14px; font-weight:600; color:#111827;">${data.space_title}</p>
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
                      ${isReminder ? 'Aprovecha para planear algo especial con tu pareja.' : 'No olvides enviar un toque de amor para celebrar.'}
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

export const GET: APIRoute = async ({ request }) => {
    // Verificar API key para seguridad del cron
    const authHeader = request.headers.get('authorization')
    const cronSecret = import.meta.env.CRON_SECRET
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { 
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        })
    }

    // Create clients inside the handler to ensure env vars are available
    const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL
    const supabaseServiceKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY
    const resendApiKey = import.meta.env.RESEND_API_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
        console.error('[anniversary-cron] Missing Supabase credentials')
        return new Response(JSON.stringify({ error: 'Server configuration error' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
    const resend = new Resend(resendApiKey)

    try {
        // Obtener aniversarios pendientes de notificar
        const { data: anniversariesData, error: fetchError } = await supabaseAdmin
            .rpc('get_anniversaries_to_notify')

        if (fetchError) {
            console.error('[anniversary-cron] Error fetching:', fetchError)
            return new Response(JSON.stringify({ error: fetchError.message }), { 
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            })
        }

        const reminders: AnniversaryData[] = anniversariesData?.reminders || []
        const dayOf: AnniversaryData[] = anniversariesData?.day_of || []

        let emailsSent = 0
        const errors: string[] = []

        // Enviar recordatorios (5 días antes)
        for (const data of reminders) {
            try {
                const { subject } = generateMessage(data, true)
                
                // Email al miembro 1
                if (data.member1_email) {
                    await resend.emails.send({
                        from: 'Bimoora <amor@bimoora.com>',
                        to: data.member1_email,
                        subject: subject,
                        html: generateEmailHTML(data.member1_name, data.member2_name, data, true)
                    })
                    emailsSent++
                }

                // Email al miembro 2
                if (data.member2_email) {
                    await resend.emails.send({
                        from: 'Bimoora <amor@bimoora.com>',
                        to: data.member2_email,
                        subject: subject,
                        html: generateEmailHTML(data.member2_name, data.member1_name, data, true)
                    })
                    emailsSent++
                }

                // Marcar como enviado
                await supabaseAdmin.rpc('mark_anniversary_notification_sent', {
                    p_couple_id: data.couple_id,
                    p_notification_type: 'reminder_5_days',
                    p_anniversary_type: data.anniversary_type,
                    p_anniversary_date: data.anniversary_date,
                    p_months_together: data.months_together,
                    p_years_together: data.years_together
                })
            } catch (err: any) {
                errors.push(`Reminder error for ${data.couple_id}: ${err.message}`)
            }
        }

        // Enviar notificaciones del día
        for (const data of dayOf) {
            try {
                const { subject } = generateMessage(data, false)
                
                // Email al miembro 1
                if (data.member1_email) {
                    await resend.emails.send({
                        from: 'Bimoora <amor@bimoora.com>',
                        to: data.member1_email,
                        subject: subject,
                        html: generateEmailHTML(data.member1_name, data.member2_name, data, false)
                    })
                    emailsSent++
                }

                // Email al miembro 2
                if (data.member2_email) {
                    await resend.emails.send({
                        from: 'Bimoora <amor@bimoora.com>',
                        to: data.member2_email,
                        subject: subject,
                        html: generateEmailHTML(data.member2_name, data.member1_name, data, false)
                    })
                    emailsSent++
                }

                // Marcar como enviado
                await supabaseAdmin.rpc('mark_anniversary_notification_sent', {
                    p_couple_id: data.couple_id,
                    p_notification_type: 'day_of',
                    p_anniversary_type: data.anniversary_type,
                    p_anniversary_date: data.anniversary_date,
                    p_months_together: data.months_together,
                    p_years_together: data.years_together
                })
            } catch (err: any) {
                errors.push(`Day-of error for ${data.couple_id}: ${err.message}`)
            }
        }

        return new Response(JSON.stringify({
            success: true,
            stats: {
                reminders_processed: reminders.length,
                day_of_processed: dayOf.length,
                emails_sent: emailsSent,
                errors: errors.length
            },
            errors: errors.length > 0 ? errors : undefined
        }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        })

    } catch (error: any) {
        console.error('[anniversary-cron] Error:', error)
        return new Response(JSON.stringify({ error: error.message }), { 
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
}

// También permitir POST para testing manual
export const POST = GET
