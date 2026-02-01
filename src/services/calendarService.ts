import { supabase } from '../lib/supabase'

export type MarkerType = 'fire' | 'star' | 'heart'

export interface SpecialDay {
    id: string
    day_date: string
    marker_type: MarkerType
    note: string | null
    marked_by: string
    is_mine: boolean
}

export interface CalendarEvent {
    id: string
    title: string
    description: string | null
    starts_at: string
    ends_at: string | null
    all_day: boolean
    event_type: string | null
}

export interface CalendarData {
    year: number
    month: number
    relationship_started_on: string | null
    events: CalendarEvent[]
    special_days: SpecialDay[]
}

/**
 * Get calendar data for a specific month
 */
export async function getCalendarData(
    coupleId: string,
    year: number,
    month: number
): Promise<{
    success: boolean
    data?: CalendarData
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const { data, error } = await supabase.rpc('get_calendar_data', {
            p_couple_id: coupleId,
            p_year: year,
            p_month: month
        })

        if (error) {
            console.error('[CalendarService] Error fetching calendar data:', error)
            return { success: false, error: error.message }
        }

        // Parse the JSON response
        const result = typeof data === 'string' ? JSON.parse(data) : data

        return { 
            success: true, 
            data: result as CalendarData
        }
    } catch (error) {
        console.error('[CalendarService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Mark a day as special with a fire/star/heart marker
 */
export async function markSpecialDay(
    coupleId: string,
    dayDate: string,
    markerType: MarkerType = 'fire',
    note?: string
): Promise<{
    success: boolean
    id?: string
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const { data, error } = await supabase.rpc('mark_special_day', {
            p_couple_id: coupleId,
            p_day_date: dayDate,
            p_marker_type: markerType,
            p_note: note || null
        })

        if (error) {
            console.error('[CalendarService] Error marking special day:', error)
            return { success: false, error: error.message }
        }

        const result = typeof data === 'string' ? JSON.parse(data) : data
        return { success: true, id: result.id }
    } catch (error) {
        console.error('[CalendarService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Remove a special day marker
 */
export async function unmarkSpecialDay(
    coupleId: string,
    dayDate: string
): Promise<{
    success: boolean
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        const { data, error } = await supabase.rpc('unmark_special_day', {
            p_couple_id: coupleId,
            p_day_date: dayDate
        })

        if (error) {
            console.error('[CalendarService] Error unmarking special day:', error)
            return { success: false, error: error.message }
        }

        return { success: true }
    } catch (error) {
        console.error('[CalendarService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Check if a date is a monthly anniversary
 * Handles timezone issues by parsing dates correctly
 */
export function isMonthlyAnniversary(
    date: Date,
    relationshipStartDate: Date | string | null
): boolean {
    if (!relationshipStartDate) return false
    
    // Get the day from the relationship start date
    // If it's a string like "2024-01-15", extract the day directly to avoid timezone issues
    let startDay: number
    if (typeof relationshipStartDate === 'string') {
        // Parse the day from the string directly (YYYY-MM-DD format)
        const parts = relationshipStartDate.split('T')[0].split('-')
        startDay = parseInt(parts[2], 10)
    } else {
        startDay = relationshipStartDate.getDate()
    }
    
    const checkDay = date.getDate()
    
    // Same day of month = monthly anniversary
    return startDay === checkDay
}

/**
 * Format date for display in Spanish
 */
export function formatCalendarDate(date: Date): string {
    return date.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    })
}

/**
 * Get the days in a month as a 2D array for calendar grid
 */
export function getCalendarGrid(year: number, month: number): (Date | null)[][] {
    const firstDay = new Date(year, month - 1, 1)
    const lastDay = new Date(year, month, 0)
    const daysInMonth = lastDay.getDate()
    
    // Get the day of week (0 = Sunday, adjust for Monday start)
    let startDayOfWeek = firstDay.getDay()
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1 // Monday = 0
    
    const weeks: (Date | null)[][] = []
    let currentWeek: (Date | null)[] = []
    
    // Fill initial empty cells
    for (let i = 0; i < startDayOfWeek; i++) {
        currentWeek.push(null)
    }
    
    // Fill days
    for (let day = 1; day <= daysInMonth; day++) {
        currentWeek.push(new Date(year, month - 1, day))
        
        if (currentWeek.length === 7) {
            weeks.push(currentWeek)
            currentWeek = []
        }
    }
    
    // Fill remaining cells in last week
    if (currentWeek.length > 0) {
        while (currentWeek.length < 7) {
            currentWeek.push(null)
        }
        weeks.push(currentWeek)
    }
    
    return weeks
}
