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

// Generar mensaje romántico basado en el contexto
function generateRomanticMessage(data: AnniversaryData, isReminder: boolean): { subject: string, intro: string, message: string } {
    const { anniversary_type, months_together, years_together } = data
    
    if (anniversary_type === 'yearly') {
        if (isReminder) {
            return {
                subject: `💕 ¡En 5 días celebran ${years_together} ${years_together === 1 ? 'año' : 'años'} juntos!`,
                intro: `¡Se acerca una fecha muy especial!`,
                message: `En solo 5 días celebrarán ${years_together} ${years_together === 1 ? 'año' : 'años'} de amor juntos. 

Es el momento perfecto para planear algo especial. ¿Qué tal una cena romántica, un regalo sorpresa, o simplemente escribir una carta de amor?

${years_together === 1 ? '¡Su primer año juntos es muy especial! 🎉' : `${years_together} años de amor es algo increíble. ¡Felicidades! 🎊`}`
            }
        } else {
            return {
                subject: `🎉 ¡Feliz ${years_together}${years_together === 1 ? 'er' : 'º'} Aniversario!`,
                intro: `¡Hoy es el gran día!`,
                message: `¡Felicidades! Hoy celebran ${years_together} ${years_together === 1 ? 'año' : 'años'} de amor juntos.

${years_together === 1 ? 'Un año entero compartiendo risas, sueños y amor. ¡Es solo el comienzo! 💜' : 
`${years_together} años de aventuras, de superar retos juntos, de crecer como pareja. Su amor es inspirador. 💕`}

Que este día esté lleno de amor, recuerdos y nuevos sueños por cumplir.`
            }
        }
    } else {
        // Monthly anniversary
        if (isReminder) {
            const specialMonths = [6, 12, 18, 24, 36]
            const isSpecialMonth = specialMonths.includes(months_together)
            
            return {
                subject: `💜 ¡En 5 días cumplen ${months_together} ${months_together === 1 ? 'mes' : 'meses'}!`,
                intro: `¡Se acerca su mensiversario!`,
                message: `En 5 días celebrarán ${months_together} ${months_together === 1 ? 'mes' : 'meses'} juntos.

${isSpecialMonth ? `¡${months_together} meses es un número especial! Merece una celebración única. 🌟` : 
'Cada mes juntos es un logro. No olviden celebrar su amor. 💕'}

¿Ya pensaron cómo celebrarlo? Un detalle pequeño puede significar mucho.`
            }
        } else {
            return {
                subject: `💕 ¡Feliz ${months_together} ${months_together === 1 ? 'mes' : 'meses'} juntos!`,
                intro: `¡Feliz Mensiversario!`,
                message: `¡Hoy cumplen ${months_together} ${months_together === 1 ? 'mes' : 'meses'} de amor!

${months_together === 1 ? 'Su primer mes juntos. El comienzo de una hermosa historia. 🌱' :
months_together < 6 ? 'Cada día juntos es una bendición. Sigan construyendo su historia. 💜' :
months_together < 12 ? '¡Casi un año! Su amor crece más fuerte cada día. 🌸' :
'El tiempo pasa, pero el amor solo se hace más fuerte. ¡Felicidades! 💕'}

Aprovechen este día para recordar por qué se eligieron el uno al otro.`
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
    const { intro, message } = generateRomanticMessage(data, isReminder)
    const formattedDate = new Date(data.anniversary_date).toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    })

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #f8f4ff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8f4ff; padding: 40px 20px;">
        <tr>
            <td align="center">
                <table width="100%" style="max-width: 500px;" cellpadding="0" cellspacing="0">
                    
                    <!-- Logo -->
                    <tr>
                        <td style="text-align: center; padding-bottom: 24px;">
                            <span style="font-size: 32px;">💜</span>
                            <span style="font-size: 24px; font-weight: 700; color: #A89CFF; margin-left: 8px;">Bimoora</span>
                        </td>
                    </tr>

                    <!-- Main Card -->
                    <tr>
                        <td>
                            <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #ffffff 0%, #faf8ff 100%); border-radius: 24px; overflow: hidden; box-shadow: 0 4px 24px rgba(168, 156, 255, 0.15);">
                                
                                <!-- Header with hearts -->
                                <tr>
                                    <td style="background: linear-gradient(135deg, #A89CFF 0%, #E4A0B7 100%); padding: 32px; text-align: center;">
                                        <div style="font-size: 48px; margin-bottom: 16px;">
                                            ${isReminder ? '💕' : '🎉'}
                                        </div>
                                        <h1 style="margin: 0; color: white; font-size: 24px; font-weight: 700; line-height: 1.3;">
                                            ${intro}
                                        </h1>
                                    </td>
                                </tr>

                                <!-- Content -->
                                <tr>
                                    <td style="padding: 32px;">
                                        <p style="margin: 0 0 20px; color: #2D2A5F; font-size: 16px; line-height: 1.6;">
                                            Hola <strong>${recipientName}</strong> 👋
                                        </p>
                                        
                                        <p style="margin: 0 0 24px; color: #2D2A5F; font-size: 16px; line-height: 1.8; white-space: pre-line;">
                                            ${message}
                                        </p>

                                        <!-- Date Card -->
                                        <div style="background: linear-gradient(135deg, #f8f4ff 0%, #fff0f5 100%); border-radius: 16px; padding: 20px; margin: 24px 0; text-align: center;">
                                            <p style="margin: 0 0 8px; color: #A89CFF; font-size: 14px; font-weight: 600;">
                                                ${isReminder ? '📅 Fecha a celebrar' : '📅 Hoy'}
                                            </p>
                                            <p style="margin: 0; color: #2D2A5F; font-size: 18px; font-weight: 700; text-transform: capitalize;">
                                                ${formattedDate}
                                            </p>
                                            ${data.anniversary_type === 'yearly' ? `
                                                <p style="margin: 12px 0 0; color: #E4A0B7; font-size: 24px; font-weight: 700;">
                                                    ${data.years_together} ${data.years_together === 1 ? 'año' : 'años'} 💕
                                                </p>
                                            ` : `
                                                <p style="margin: 12px 0 0; color: #E4A0B7; font-size: 24px; font-weight: 700;">
                                                    ${data.months_together} ${data.months_together === 1 ? 'mes' : 'meses'} 💜
                                                </p>
                                            `}
                                        </div>

                                        <!-- Partner mention -->
                                        <p style="margin: 0 0 24px; color: #6B6B6B; font-size: 14px; text-align: center;">
                                            Tú y <strong style="color: #E4A0B7;">${partnerName}</strong> en ${data.space_title || 'vuestro espacio'}
                                        </p>

                                        <!-- CTA Button -->
                                        <a href="https://bimoora.com/dashboard/calendar" 
                                           style="display: block; background: linear-gradient(135deg, #A89CFF 0%, #E4A0B7 100%); color: white; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-weight: 600; font-size: 16px; text-align: center;">
                                            Ver Calendario 📅
                                        </a>

                                        <!-- Suggestion -->
                                        <div style="margin-top: 24px; padding: 16px; background-color: #faf8ff; border-radius: 12px; border-left: 4px solid #A89CFF;">
                                            <p style="margin: 0; color: #6B6B6B; font-size: 14px;">
                                                💡 <strong>Idea:</strong> ${isReminder ? 
                                                    'Envía un toque de amor en Bimoora para recordarle lo especial que es.' : 
                                                    'Marca este día con un 🔥 en el calendario para recordarlo siempre.'}
                                            </p>
                                        </div>
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding: 24px; text-align: center;">
                            <p style="margin: 0; color: #A89CFF; font-size: 14px;">
                                Hecho con 💜 por <strong>Bimoora</strong>
                            </p>
                            <p style="margin: 8px 0 0; color: #9B9B9B; font-size: 12px;">
                                La app para parejas que cuidan su amor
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
                const { subject } = generateRomanticMessage(data, true)
                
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
                const { subject } = generateRomanticMessage(data, false)
                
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
