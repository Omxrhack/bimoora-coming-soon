import { supabase } from '../lib/supabase'

export type TouchType = 'emoji' | 'phrase' | 'custom'

export interface QuickTouch {
    id: string
    couple_id: string
    sender_id: string
    touch_type: TouchType
    payload: string
    read_at?: string | null
    created_at: string
    sender?: {
        display_name: string | null
        avatar_url: string | null
    }
}

export interface SendTouchInput {
    couple_id: string
    touch_type: TouchType
    payload: string
}

// Predefined emojis for quick selection
export const QUICK_EMOJIS = [
    '😘', '❤️', '🥰', '💋', '💕', '🔥',
    '😍', '💖', '✨', '🌹', '💗', '💝',
    '🤗', '💞', '😻', '💜', '🦋', '🌙'
]

// Extended emoji picker categories
export const EMOJI_CATEGORIES = {
    love: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '💕', '💞', '💓', '💗', '💖', '💝', '💘', '💟'],
    faces: ['😍', '🥰', '😘', '😗', '😚', '😙', '🥲', '😊', '😇', '🤗', '🤭', '😉', '😏', '😌', '😴', '🥺', '😢', '🤤', '😋', '😜'],
    gestures: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎'],
    nature: ['🌹', '🌷', '🌺', '🌸', '💐', '🌻', '🌼', '🪻', '🪷', '🌙', '⭐', '🌟', '✨', '💫', '🌈', '☀️', '🌤️', '🦋', '🐝', '🌿'],
    objects: ['💋', '💌', '💍', '💎', '🎁', '🎀', '🎈', '🎉', '🎊', '🍫', '🍰', '🧁', '☕', '🍷', '🥂', '🌹', '🕯️', '🧸', '📸', '🎵']
}

// Predefined phrases
export const QUICK_PHRASES = [
    { text: 'Te extraño', emoji: '💭' },
    { text: 'Pensando en ti', emoji: '💕' },
    { text: 'Te amo', emoji: '❤️' },
    { text: 'Eres increíble', emoji: '✨' },
    { text: 'Quiero verte', emoji: '👀' },
    { text: 'Beso virtual', emoji: '💋' },
    { text: 'Buenas noches, amor', emoji: '🌙' },
    { text: 'Buenos días, mi vida', emoji: '☀️' },
]

// Cache for touches
let touchesCache: { data: QuickTouch[], timestamp: number, coupleId: string } | null = null
const CACHE_DURATION = 30000 // 30 seconds

/**
 * Send a quick touch to your partner using RPC to avoid RLS issues
 */
export async function sendQuickTouch(input: SendTouchInput): Promise<{
    success: boolean
    touchId?: string
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        // Use RPC function to avoid RLS stack depth issues
        const { data, error } = await supabase.rpc('send_quick_touch', {
            p_couple_id: input.couple_id,
            p_touch_type: input.touch_type,
            p_payload: input.payload
        })

        if (error) {
            console.error('[QuickTouchService] Error sending touch:', error)
            return { success: false, error: error.message }
        }

        // Send email notification to partner (fire and forget)
        fetch('/api/send-touch-notification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                couple_id: input.couple_id,
                sender_id: user.id,
                touch_type: input.touch_type,
                payload: input.payload
            })
        }).catch(err => console.error('[QuickTouchService] Email notification error:', err))

        // Invalidate cache
        touchesCache = null

        return { success: true, touchId: data as string }
    } catch (error) {
        console.error('[QuickTouchService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Get recent touches for a couple using RPC to avoid RLS issues
 */
export async function getRecentTouches(coupleId: string, limit = 20, forceRefresh = false): Promise<{
    success: boolean
    touches?: QuickTouch[]
    error?: string
}> {
    try {
        // Check cache
        if (!forceRefresh && touchesCache && touchesCache.coupleId === coupleId &&
            (Date.now() - touchesCache.timestamp < CACHE_DURATION)) {
            return { success: true, touches: touchesCache.data }
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        // Use RPC function to avoid RLS stack depth issues
        const { data, error } = await supabase.rpc('get_couple_touches', {
            p_couple_id: coupleId,
            p_limit: limit
        })

        if (error) {
            console.error('[QuickTouchService] Error fetching touches:', error)
            return { success: false, error: error.message }
        }

        // Map RPC response to QuickTouch format
        const touches = (data || []).map((t: any) => ({
            id: t.id,
            couple_id: t.couple_id,
            sender_id: t.sender_id,
            touch_type: t.touch_type as TouchType,
            payload: t.payload,
            read_at: t.read_at,
            created_at: t.created_at,
            sender: {
                display_name: t.sender_display_name,
                avatar_url: t.sender_avatar_url
            }
        })) as QuickTouch[]

        // Update cache
        touchesCache = { data: touches, timestamp: Date.now(), coupleId }

        return { success: true, touches }
    } catch (error) {
        console.error('[QuickTouchService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Get the last touch received (not sent by current user) using RPC
 */
export async function getLastReceivedTouch(coupleId: string): Promise<{
    success: boolean
    touch?: QuickTouch | null
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        // Use RPC function to avoid RLS stack depth issues
        const { data, error } = await supabase.rpc('get_last_received_touch', {
            p_couple_id: coupleId
        })

        if (error) {
            console.error('[QuickTouchService] Error fetching last touch:', error)
            return { success: false, error: error.message }
        }

        if (!data || data.length === 0) {
            return { success: true, touch: null }
        }

        // Map RPC response to QuickTouch format
        const t = data[0]
        const touch: QuickTouch = {
            id: t.id,
            couple_id: t.couple_id,
            sender_id: t.sender_id,
            touch_type: t.touch_type as TouchType,
            payload: t.payload,
            read_at: t.read_at,
            created_at: t.created_at,
            sender: {
                display_name: t.sender_display_name,
                avatar_url: t.sender_avatar_url
            }
        }

        return { success: true, touch }
    } catch (error) {
        console.error('[QuickTouchService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Get count of unread touches using RPC
 */
export async function getUnreadTouchCount(coupleId: string): Promise<{
    success: boolean
    count: number
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, count: 0, error: 'No autenticado' }
        }

        // Use RPC function to avoid RLS stack depth issues
        const { data, error } = await supabase.rpc('get_unread_touch_count', {
            p_couple_id: coupleId
        })

        if (error) {
            console.error('[QuickTouchService] Error counting unread:', error)
            return { success: false, count: 0, error: error.message }
        }

        return { success: true, count: data || 0 }
    } catch (error) {
        console.error('[QuickTouchService] Unexpected error:', error)
        return { success: false, count: 0, error: 'Error inesperado' }
    }
}

/**
 * Mark touches as read using RPC
 */
export async function markTouchesAsRead(coupleId: string): Promise<{
    success: boolean
    error?: string
}> {
    try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return { success: false, error: 'No autenticado' }
        }

        // Use RPC function to avoid RLS stack depth issues
        const { error } = await supabase.rpc('mark_touches_as_read', {
            p_couple_id: coupleId
        })

        if (error) {
            console.error('[QuickTouchService] Error marking as read:', error)
            return { success: false, error: error.message }
        }

        // Invalidate cache
        touchesCache = null

        return { success: true }
    } catch (error) {
        console.error('[QuickTouchService] Unexpected error:', error)
        return { success: false, error: 'Error inesperado' }
    }
}

/**
 * Format time ago for display
 */
export function formatTimeAgo(dateStr: string): string {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'ahora'
    if (diffMins < 60) return `hace ${diffMins} min`
    if (diffHours < 24) return `hace ${diffHours}h`
    if (diffDays < 7) return `hace ${diffDays}d`
    
    return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}
