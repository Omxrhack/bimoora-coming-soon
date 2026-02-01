import { supabase } from '../lib/supabase'

export type EventType = 'anniversary' | 'birthday' | 'valentine' | 'special' | 'custom'

export interface CoupleEvent {
    id: string
    couple_id: string
    creator_id: string
    title: string
    description?: string | null
    starts_at: string
    ends_at?: string | null
    all_day: boolean
    recurrence_rule?: string | null
    event_type?: EventType
    created_at: string
    updated_at: string
}

export interface CreateEventInput {
    couple_id: string
    title: string
    description?: string
    starts_at: string
    ends_at?: string
    all_day?: boolean
    recurrence_rule?: string
    event_type?: EventType
}

export interface UpdateEventInput {
    title?: string
    description?: string
    starts_at?: string
    ends_at?: string
    all_day?: boolean
    recurrence_rule?: string
    event_type?: EventType
}

// Cache for events
let eventsCache: { data: CoupleEvent[], timestamp: number, coupleId: string } | null = null
const CACHE_DURATION = 60000 // 1 minute

/**
 * Get events for a couple space
 */
export async function getCoupleEvents(coupleId: string, forceRefresh = false): Promise<{
    success: boolean
    events?: CoupleEvent[]
    error?: string
}> {
    try {
        // Check cache
        if (!forceRefresh && eventsCache && eventsCache.coupleId === coupleId && 
            (Date.now() - eventsCache.timestamp < CACHE_DURATION)) {
            return { success: true, events: eventsCache.data }
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const { data, error } = await supabase
            .from('events')
            .select('*')
            .eq('couple_id', coupleId)
            .order('starts_at', { ascending: true })

        if (error) {
            console.error('[EventService] Error fetching events:', error)
            return { success: false, error: error.message }
        }

        const events = data as CoupleEvent[]
        
        // Update cache
        eventsCache = { data: events, timestamp: Date.now(), coupleId }

        return { success: true, events }
    } catch (error) {
        console.error('[EventService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Get upcoming events (future events only)
 */
export async function getUpcomingEvents(coupleId: string, limit = 5): Promise<{
    success: boolean
    events?: CoupleEvent[]
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const now = new Date().toISOString()

        const { data, error } = await supabase
            .from('events')
            .select('*')
            .eq('couple_id', coupleId)
            .gte('starts_at', now)
            .order('starts_at', { ascending: true })
            .limit(limit)

        if (error) {
            console.error('[EventService] Error fetching upcoming events:', error)
            return { success: false, error: error.message }
        }

        return { success: true, events: data as CoupleEvent[] }
    } catch (error) {
        console.error('[EventService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Create a new event
 */
export async function createEvent(input: CreateEventInput): Promise<{
    success: boolean
    event?: CoupleEvent
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const { data, error } = await supabase
            .from('events')
            .insert({
                couple_id: input.couple_id,
                creator_id: user.id,
                title: input.title,
                description: input.description || null,
                starts_at: input.starts_at,
                ends_at: input.ends_at || null,
                all_day: input.all_day ?? true,
                recurrence_rule: input.recurrence_rule || null
            })
            .select()
            .single()

        if (error) {
            console.error('[EventService] Error creating event:', error)
            return { success: false, error: error.message }
        }

        // Invalidate cache
        eventsCache = null

        return { success: true, event: data as CoupleEvent }
    } catch (error) {
        console.error('[EventService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Update an existing event
 */
export async function updateEvent(eventId: string, input: UpdateEventInput): Promise<{
    success: boolean
    event?: CoupleEvent
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const updateData: any = {}
        if (input.title !== undefined) updateData.title = input.title
        if (input.description !== undefined) updateData.description = input.description
        if (input.starts_at !== undefined) updateData.starts_at = input.starts_at
        if (input.ends_at !== undefined) updateData.ends_at = input.ends_at
        if (input.all_day !== undefined) updateData.all_day = input.all_day
        if (input.recurrence_rule !== undefined) updateData.recurrence_rule = input.recurrence_rule

        const { data, error } = await supabase
            .from('events')
            .update(updateData)
            .eq('id', eventId)
            .select()
            .single()

        if (error) {
            console.error('[EventService] Error updating event:', error)
            return { success: false, error: error.message }
        }

        // Invalidate cache
        eventsCache = null

        return { success: true, event: data as CoupleEvent }
    } catch (error) {
        console.error('[EventService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Delete an event
 */
export async function deleteEvent(eventId: string): Promise<{
    success: boolean
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const { error } = await supabase
            .from('events')
            .delete()
            .eq('id', eventId)

        if (error) {
            console.error('[EventService] Error deleting event:', error)
            return { success: false, error: error.message }
        }

        // Invalidate cache
        eventsCache = null

        return { success: true }
    } catch (error) {
        console.error('[EventService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Generate automatic anniversary events for a couple
 * Creates monthly anniversaries for the first year, then yearly after
 */
export async function generateAnniversaryEvents(
    coupleId: string, 
    relationshipStartDate: string,
    partnerName?: string
): Promise<{ success: boolean; created: number; error?: string }> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, created: 0, error: 'No autenticado' }
        }

        const startDate = new Date(relationshipStartDate)
        const now = new Date()
        const eventsToCreate: CreateEventInput[] = []

        // Calculate months since start
        const monthsDiff = (now.getFullYear() - startDate.getFullYear()) * 12 + 
                          (now.getMonth() - startDate.getMonth())

        // Generate monthly anniversaries for first 12 months
        for (let i = 1; i <= 12; i++) {
            const anniversaryDate = new Date(startDate)
            anniversaryDate.setMonth(startDate.getMonth() + i)
            
            // Only create future events
            if (anniversaryDate > now) {
                eventsToCreate.push({
                    couple_id: coupleId,
                    title: `Aniversario ${i} ${i === 1 ? 'Mes' : 'Meses'}`,
                    description: `¡${i} ${i === 1 ? 'mes' : 'meses'} juntos! 🎉`,
                    starts_at: anniversaryDate.toISOString(),
                    all_day: true,
                    event_type: 'anniversary'
                })
            }
        }

        // Generate yearly anniversaries (up to 10 years ahead)
        for (let year = 1; year <= 10; year++) {
            const anniversaryDate = new Date(startDate)
            anniversaryDate.setFullYear(startDate.getFullYear() + year)
            
            if (anniversaryDate > now) {
                eventsToCreate.push({
                    couple_id: coupleId,
                    title: `Aniversario ${year} ${year === 1 ? 'Año' : 'Años'}`,
                    description: `¡${year} ${year === 1 ? 'año' : 'años'} de amor! 💕`,
                    starts_at: anniversaryDate.toISOString(),
                    all_day: true,
                    event_type: 'anniversary'
                })
            }
        }

        // Add Valentine's Day for next 3 years
        for (let yearOffset = 0; yearOffset < 3; yearOffset++) {
            const valentineDate = new Date(now.getFullYear() + yearOffset, 1, 14) // Feb 14
            if (valentineDate > now) {
                eventsToCreate.push({
                    couple_id: coupleId,
                    title: 'San Valentín',
                    description: 'Día del amor y la amistad 💝',
                    starts_at: valentineDate.toISOString(),
                    all_day: true,
                    event_type: 'valentine'
                })
            }
        }

        // Batch insert events
        if (eventsToCreate.length > 0) {
            const insertData = eventsToCreate.map(e => ({
                couple_id: e.couple_id,
                creator_id: user.id,
                title: e.title,
                description: e.description,
                starts_at: e.starts_at,
                all_day: e.all_day ?? true
            }))

            const { error } = await supabase
                .from('events')
                .insert(insertData)

            if (error) {
                console.error('[EventService] Error creating anniversary events:', error)
                return { success: false, created: 0, error: error.message }
            }
        }

        // Invalidate cache
        eventsCache = null

        return { success: true, created: eventsToCreate.length }
    } catch (error) {
        console.error('[EventService] Unexpected error:', error)
        return { success: false, created: 0, error: 'Error inesperado' }
    }
}

/**
 * Helper to determine event type from title
 */
export function inferEventType(title: string): EventType {
    const lowerTitle = title.toLowerCase()
    if (lowerTitle.includes('aniversario')) return 'anniversary'
    if (lowerTitle.includes('cumple') || lowerTitle.includes('birthday')) return 'birthday'
    if (lowerTitle.includes('valentín') || lowerTitle.includes('valentine')) return 'valentine'
    if (lowerTitle.includes('especial') || lowerTitle.includes('special')) return 'special'
    return 'custom'
}

/**
 * Calculate days until an event
 */
export function getDaysUntilEvent(startsAt: string): number {
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const eventDate = new Date(startsAt)
    eventDate.setHours(0, 0, 0, 0)
    const diff = eventDate.getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
}
