import { useState, useEffect, useMemo } from "react"
import { createPortal } from "react-dom"
import { supabase } from "@/lib/supabase"
import { 
    getCalendarData, 
    markSpecialDay, 
    unmarkSpecialDay, 
    isMonthlyAnniversary,
    type CalendarData,
    type CalendarEvent
} from "@/services/calendarService"
import { createEvent } from "@/services/eventService"

interface Props {
    fullPage?: boolean
}

interface DayInfo {
    date: Date
    isCurrentMonth: boolean
    isToday: boolean
    isAnniversary: boolean
    isSpecialDay: boolean
    hasEvents: boolean
    events?: CalendarEvent[]
}

/**
 * Helper function to get date string in YYYY-MM-DD format from a local Date
 * Avoids timezone issues by using local date components
 */
const getLocalDateString = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

/**
 * Helper function to extract date part from ISO string (from DB)
 * The DB stores dates with T12:00:00.000Z to avoid day shifts
 */
const getDateFromISO = (isoString: string): string => {
    // If it's already just a date string, return it
    if (isoString.length === 10) return isoString
    // Extract just the date part (YYYY-MM-DD)
    return isoString.split('T')[0]
}

/**
 * Helper function to parse a date string into a local Date object
 * Handles "YYYY-MM-DD" format correctly without timezone issues
 */
const parseDateString = (dateStr: string): Date => {
    const cleanDate = dateStr.split('T')[0]
    const [year, month, day] = cleanDate.split('-').map(Number)
    return new Date(year, month - 1, day) // month is 0-indexed
}

/**
 * Helper to get day number from date string without timezone conversion
 */
const getDayFromDateString = (dateStr: string): number => {
    const cleanDate = dateStr.split('T')[0]
    return parseInt(cleanDate.split('-')[2], 10)
}

// Componente de confetti animado
const ConfettiEffect = () => {
    const [particles, setParticles] = useState<Array<{id: number, x: number, emoji: string, delay: number}>>([])
    
    useEffect(() => {
        const emojis = ['💜', '💕', '✨', '🎉', '💗', '🌸', '💖', '❤️']
        const newParticles = Array.from({ length: 30 }, (_, i) => ({
            id: i,
            x: Math.random() * 100,
            emoji: emojis[Math.floor(Math.random() * emojis.length)],
            delay: Math.random() * 2
        }))
        setParticles(newParticles)
    }, [])

    return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-[60]">
            {particles.map(p => (
                <div
                    key={p.id}
                    className="absolute text-2xl animate-confetti-fall"
                    style={{
                        left: `${p.x}%`,
                        top: '-20px',
                        animationDelay: `${p.delay}s`,
                        animationDuration: `${3 + Math.random() * 2}s`
                    }}
                >
                    {p.emoji}
                </div>
            ))}
            <style>{`
                @keyframes confetti-fall {
                    0% { transform: translateY(0) rotate(0deg); opacity: 1; }
                    100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
                }
                .animate-confetti-fall {
                    animation: confetti-fall 4s ease-in forwards;
                }
            `}</style>
        </div>
    )
}

// Modal de celebración de aniversario
interface AnniversaryModalProps {
    isOpen: boolean
    onClose: () => void
    date: Date
    relationshipStartDate: string
    partnerName?: string
    onShowEvents: () => void
}

const ANNIVERSARY_MESSAGES = [
    "Cada mes juntos es un regalo 💜",
    "El amor crece con cada día compartido ✨",
    "Gracias por elegirme cada día 💕",
    "Juntos somos invencibles 🌟",
    "Nuestro amor es mi lugar favorito 🏠",
    "Contigo, cada momento es especial 💗",
    "Eres mi persona favorita del mundo 🌍",
    "Gracias por hacerme tan feliz 😊"
]

const AnniversaryModal: React.FC<AnniversaryModalProps> = ({ 
    isOpen, onClose, date, relationshipStartDate, partnerName, onShowEvents
}) => {
    const [showConfetti, setShowConfetti] = useState(false)
    const [randomMessage] = useState(() => 
        ANNIVERSARY_MESSAGES[Math.floor(Math.random() * ANNIVERSARY_MESSAGES.length)]
    )

    const monthsTogether = useMemo(() => {
        // Parse relationship start date correctly to avoid timezone issues
        const start = parseDateString(relationshipStartDate)
        const current = new Date(date)
        return (current.getFullYear() - start.getFullYear()) * 12 + (current.getMonth() - start.getMonth())
    }, [date, relationshipStartDate])

    const yearsTogether = Math.floor(monthsTogether / 12)
    const isYearlyAnniversary = monthsTogether > 0 && monthsTogether % 12 === 0

    useEffect(() => {
        if (isOpen) {
            setShowConfetti(true)
            const timer = setTimeout(() => setShowConfetti(false), 4000)
            return () => clearTimeout(timer)
        }
    }, [isOpen])

    if (!isOpen) return null

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
            {showConfetti && <ConfettiEffect />}
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            
            <div 
                className="relative bg-white rounded-3xl p-8 max-w-sm w-full border border-pink-200 shadow-2xl animate-modal-pop"
                onClick={e => e.stopPropagation()}
            >
                <div className="absolute -top-4 -right-4 text-4xl animate-float">💕</div>
                <div className="absolute -bottom-3 -left-3 text-3xl animate-float-delayed">💜</div>
                
                <div className="text-center">
                    <div className="text-7xl mb-6 animate-heartbeat">
                        {isYearlyAnniversary ? '🎉' : '💜'}
                    </div>
                    
                    <h2 className="text-3xl font-bold text-gray-800 mb-3">
                        {isYearlyAnniversary ? '¡Feliz Aniversario!' : '¡Feliz Mensiversario!'}
                    </h2>
                    
                    <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl p-5 mb-5 border border-pink-200">
                        <p className="text-pink-500 text-sm mb-2">Llevan juntos</p>
                        <p className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                            {isYearlyAnniversary 
                                ? `${yearsTogether} ${yearsTogether === 1 ? 'año' : 'años'}`
                                : `${monthsTogether} ${monthsTogether === 1 ? 'mes' : 'meses'}`
                            }
                        </p>
                        {partnerName && (
                            <p className="text-sm text-gray-500 mt-3">Tú y {partnerName} 💕</p>
                        )}
                    </div>
                    
                    <p className="text-purple-600/80 italic mb-6 text-lg">"{randomMessage}"</p>
                    
                    <div className="flex gap-3">
                        <button
                            onClick={() => { onClose(); onShowEvents() }}
                            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3.5 px-4 rounded-2xl font-medium transition-all border border-gray-200"
                        >
                            Ver detalles
                        </button>
                        <button
                            onClick={onClose}
                            className="flex-1 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white py-3.5 px-4 rounded-2xl font-semibold transition-all shadow-lg shadow-pink-500/30"
                        >
                            ¡Celebrar! 🎉
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes modal-pop {
                    0% { transform: scale(0.8); opacity: 0; }
                    50% { transform: scale(1.02); }
                    100% { transform: scale(1); opacity: 1; }
                }
                @keyframes heartbeat {
                    0%, 100% { transform: scale(1); }
                    25% { transform: scale(1.15); }
                    50% { transform: scale(1); }
                    75% { transform: scale(1.15); }
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0) rotate(-5deg); }
                    50% { transform: translateY(-10px) rotate(5deg); }
                }
                @keyframes float-delayed {
                    0%, 100% { transform: translateY(0) rotate(5deg); }
                    50% { transform: translateY(-8px) rotate(-5deg); }
                }
                .animate-modal-pop { animation: modal-pop 0.4s ease-out; }
                .animate-heartbeat { animation: heartbeat 1.5s ease-in-out infinite; }
                .animate-float { animation: float 3s ease-in-out infinite; }
                .animate-float-delayed { animation: float-delayed 3s ease-in-out infinite 0.5s; }
            `}</style>
        </div>,
        document.body
    )
}

// Modal de detalles del día
interface DayDetailsModalProps {
    isOpen: boolean
    onClose: () => void
    date: Date
    dayInfo: DayInfo
    isSpecialDay: boolean
    onToggleSpecialDay: () => void
    isTogglingSpecial: boolean
    events: CalendarEvent[]
    onCreateEvent: (title: string, description: string) => void
    isCreatingEvent: boolean
}

const DayDetailsModal: React.FC<DayDetailsModalProps> = ({ 
    isOpen, onClose, date, dayInfo, isSpecialDay, onToggleSpecialDay, isTogglingSpecial, events, onCreateEvent, isCreatingEvent
}) => {
    const [showEventForm, setShowEventForm] = useState(false)
    const [eventTitle, setEventTitle] = useState('')
    const [eventDescription, setEventDescription] = useState('')

    if (!isOpen) return null

    const formattedDate = date.toLocaleDateString('es-ES', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    })

    const handleCreateEvent = () => {
        if (!eventTitle.trim()) return
        onCreateEvent(eventTitle.trim(), eventDescription.trim())
        setEventTitle('')
        setEventDescription('')
        setShowEventForm(false)
    }

    const dayEvents = events.filter(e => {
        const eventDate = getDateFromISO(e.starts_at)
        return eventDate === getLocalDateString(date)
    })

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={onClose}>
            <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
            
            <div 
                className="relative bg-white rounded-t-3xl sm:rounded-3xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto border-t border-purple-200 sm:border animate-slide-up"
                onClick={e => e.stopPropagation()}
            >
                <div className="sm:hidden w-12 h-1 bg-gray-300 rounded-full mx-auto mb-4" />
                
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xl font-bold text-gray-800 capitalize">{formattedDate}</h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="flex flex-wrap gap-2 mb-6">
                    {dayInfo.isToday && (
                        <span className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full text-sm font-medium border border-blue-200">
                            📍 Hoy
                        </span>
                    )}
                    {dayInfo.isAnniversary && (
                        <span className="px-3 py-1.5 bg-pink-50 text-pink-600 rounded-full text-sm font-medium border border-pink-200">
                            💜 Mensiversario
                        </span>
                    )}
                    {isSpecialDay && (
                        <span className="px-3 py-1.5 bg-orange-50 text-orange-600 rounded-full text-sm font-medium border border-orange-200">
                            🔥 Sexo
                        </span>
                    )}
                </div>

                {dayEvents.length > 0 && (
                    <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-500 mb-3 flex items-center gap-2">
                            <span>📅</span> Eventos
                        </h3>
                        <div className="space-y-3">
                            {dayEvents.map(event => (
                                <div key={event.id} className="p-4 bg-purple-50 rounded-2xl border border-purple-100">
                                    <p className="text-gray-800 font-medium">{event.title}</p>
                                    {event.description && (
                                        <p className="text-gray-500 text-sm mt-1">{event.description}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Formulario para crear evento */}
                {showEventForm ? (
                    <div className="space-y-3 mb-4 p-4 bg-purple-50 rounded-2xl border border-purple-200">
                        <input
                            type="text"
                            placeholder="Título del evento"
                            value={eventTitle}
                            onChange={(e) => setEventTitle(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-purple-200 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
                            autoFocus
                        />
                        <textarea
                            placeholder="Descripción (opcional)"
                            value={eventDescription}
                            onChange={(e) => setEventDescription(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-purple-200 bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
                            rows={2}
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={() => setShowEventForm(false)}
                                className="flex-1 py-3 px-4 rounded-xl bg-gray-100 text-gray-600 font-medium hover:bg-gray-200 transition-all"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleCreateEvent}
                                disabled={!eventTitle.trim() || isCreatingEvent}
                                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:opacity-90 transition-all disabled:opacity-50"
                            >
                                {isCreatingEvent ? '⏳' : 'Crear'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={() => setShowEventForm(true)}
                        className="w-full py-4 px-4 rounded-2xl font-medium transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-purple-50 to-pink-50 text-purple-600 border border-purple-200 hover:from-purple-100 hover:to-pink-100 mb-3"
                    >
                        <span className="text-xl">➕</span>
                        Añadir evento
                    </button>
                )}

                <button
                    onClick={onToggleSpecialDay}
                    disabled={isTogglingSpecial}
                    className={`w-full py-4 px-4 rounded-2xl font-medium transition-all flex items-center justify-center gap-2 ${
                        isSpecialDay 
                            ? 'bg-gradient-to-r from-orange-50 to-red-50 text-orange-600 border border-orange-200'
                            : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200'
                    }`}
                >
                    {isTogglingSpecial ? (
                        <span className="animate-spin">⏳</span>
                    ) : (
                        <>
                            <span className="text-xl">🔥</span>
                            {isSpecialDay ? 'Quitar día especial' : 'Marcar como día especial'}
                        </>
                    )}
                </button>
            </div>

            <style>{`
                @keyframes slide-up {
                    from { transform: translateY(100%); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .animate-slide-up { animation: slide-up 0.3s ease-out; }
            `}</style>
        </div>,
        document.body
    )
}

export default function CoupleCalendar({ fullPage = false }: Props) {
    const [currentDate, setCurrentDate] = useState(new Date())
    const [calendarData, setCalendarData] = useState<CalendarData | null>(null)
    const [loading, setLoading] = useState(true)
    const [selectedDay, setSelectedDay] = useState<DayInfo | null>(null)
    const [showDayModal, setShowDayModal] = useState(false)
    const [showAnniversaryModal, setShowAnniversaryModal] = useState(false)
    const [isTogglingSpecial, setIsTogglingSpecial] = useState(false)
    const [isCreatingEvent, setIsCreatingEvent] = useState(false)
    const [partnerName, setPartnerName] = useState<string>('')
    const [spaceId, setSpaceId] = useState<string | null>(null)
    const [userId, setUserId] = useState<string | null>(null)
    const [relationshipStartDate, setRelationshipStartDate] = useState<string | null>(null)

    useEffect(() => {
        const loadUserSpace = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser()
                if (!user) return
                
                setUserId(user.id)
                const { data: spaces } = await supabase.rpc('get_user_couple_spaces_secure')
                
                if (spaces && spaces.length > 0) {
                    const space = spaces[0]
                    setSpaceId(space.id)
                    setRelationshipStartDate(space.relationship_started_on)
                    
                    const { data: details } = await supabase.rpc('get_couple_space_details', { p_space_id: space.id })
                    if (details?.members) {
                        const partner = details.members.find((m: any) => m.id !== user.id)
                        if (partner) setPartnerName(partner.display_name || 'tu pareja')
                    }
                }
            } catch (error) {
                console.error("Error loading user space:", error)
            }
        }
        loadUserSpace()
    }, [])

    useEffect(() => {
        const loadCalendarData = async () => {
            if (!spaceId) return
            setLoading(true)
            try {
                const year = currentDate.getFullYear()
                const month = currentDate.getMonth() + 1
                const result = await getCalendarData(spaceId, year, month)
                if (result.success && result.data) setCalendarData(result.data)
            } catch (error) {
                console.error("Error loading calendar:", error)
            } finally {
                setLoading(false)
            }
        }
        loadCalendarData()
    }, [spaceId, currentDate])

    const checkIsAnniversary = (date: Date): boolean => {
        if (!relationshipStartDate) return false
        // Pass the string directly to avoid timezone conversion issues
        return isMonthlyAnniversary(date, relationshipStartDate)
    }

    const calendarGrid = useMemo(() => {
        const year = currentDate.getFullYear()
        const month = currentDate.getMonth()
        const firstDay = new Date(year, month, 1)
        const lastDay = new Date(year, month + 1, 0)
        const startPadding = (firstDay.getDay() + 6) % 7
        const totalDays = lastDay.getDate()
        
        const days: DayInfo[] = []
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        
        const prevMonth = new Date(year, month, 0)
        for (let i = startPadding - 1; i >= 0; i--) {
            const date = new Date(year, month - 1, prevMonth.getDate() - i)
            days.push({ date, isCurrentMonth: false, isToday: false, isAnniversary: checkIsAnniversary(date), isSpecialDay: false, hasEvents: false })
        }
        
        for (let day = 1; day <= totalDays; day++) {
            const date = new Date(year, month, day)
            const dateStr = getLocalDateString(date)
            
            const isSpecialDay = calendarData?.special_days.some(sd => sd.day_date === dateStr) || false
            const hasEvents = calendarData?.events.some(e => getDateFromISO(e.starts_at) === dateStr) || false
            const dayEvents = calendarData?.events.filter(e => getDateFromISO(e.starts_at) === dateStr)
            
            days.push({
                date, isCurrentMonth: true, isToday: date.getTime() === today.getTime(),
                isAnniversary: checkIsAnniversary(date), isSpecialDay, hasEvents, events: dayEvents
            })
        }
        
        const remainingDays = 42 - days.length
        for (let day = 1; day <= remainingDays; day++) {
            const date = new Date(year, month + 1, day)
            days.push({ date, isCurrentMonth: false, isToday: false, isAnniversary: checkIsAnniversary(date), isSpecialDay: false, hasEvents: false })
        }
        
        return days
    }, [currentDate, calendarData, relationshipStartDate])

    const goToPrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
    const goToNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
    const goToToday = () => setCurrentDate(new Date())

    const handleDayClick = (day: DayInfo) => {
        if (!day.isCurrentMonth) return
        setSelectedDay(day)
        if (day.isAnniversary && relationshipStartDate) {
            setShowAnniversaryModal(true)
        } else {
            setShowDayModal(true)
        }
    }

    const handleToggleSpecialDay = async () => {
        if (!selectedDay || isTogglingSpecial || !spaceId) return
        
        setIsTogglingSpecial(true)
        try {
            const dateStr = selectedDay.date.toISOString().split('T')[0]
            
            if (selectedDay.isSpecialDay) {
                await unmarkSpecialDay(spaceId, dateStr)
            } else {
                await markSpecialDay(spaceId, dateStr)
            }
            
            const year = currentDate.getFullYear()
            const month = currentDate.getMonth() + 1
            const result = await getCalendarData(spaceId, year, month)
            if (result.success && result.data) setCalendarData(result.data)
            
            setSelectedDay(prev => prev ? { ...prev, isSpecialDay: !prev.isSpecialDay } : null)
        } catch (error) {
            console.error("Error toggling special day:", error)
        } finally {
            setIsTogglingSpecial(false)
        }
    }

    const handleCreateEvent = async (title: string, description: string) => {
        if (!selectedDay || !spaceId) return
        
        setIsCreatingEvent(true)
        try {
            const dateStr = selectedDay.date.toISOString().split('T')[0]
            
            // Usar el servicio para crear el evento (usa RPC y envía notificación)
            const result = await createEvent({
                couple_id: spaceId,
                title,
                description: description || null,
                starts_at: `${dateStr}T12:00:00`,
                all_day: true
            })
            
            if (!result.success) throw new Error(result.error)
            
            // Recargar datos del calendario
            const year = currentDate.getFullYear()
            const month = currentDate.getMonth() + 1
            const calendarResult = await getCalendarData(spaceId, year, month)
            if (calendarResult.success && calendarResult.data) setCalendarData(calendarResult.data)
            
            // Actualizar día seleccionado
            setSelectedDay(prev => prev ? { ...prev, hasEvents: true } : null)
        } catch (error) {
            console.error("Error creating event:", error)
        } finally {
            setIsCreatingEvent(false)
        }
    }

    const monthName = currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

    if (!spaceId && !loading) {
        return (
            <div className={`bg-white rounded-3xl p-8 border border-purple-100 shadow-sm ${fullPage ? 'min-h-[70vh]' : ''} flex items-center justify-center`}>
                <div className="text-center">
                    <div className="text-6xl mb-4">📅</div>
                    <p className="text-gray-500 mb-4 text-lg">No tienes un espacio de pareja</p>
                    <a href="/onboarding/create-space" className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-xl font-semibold hover:opacity-90 transition-all">
                        Crear espacio 💜
                    </a>
                </div>
            </div>
        )
    }

    return (
        <div className={`${fullPage ? 'min-h-[70vh]' : ''}`}>
            {/* Header elegante */}
            <div className="bg-gradient-to-r from-purple-100 via-pink-50 to-purple-100 rounded-3xl p-6 mb-4 border border-purple-200 shadow-sm">
                <div className="flex items-center justify-between">
                    <button
                        onClick={goToPrevMonth}
                        className="w-12 h-12 flex items-center justify-center bg-white hover:bg-gray-50 rounded-2xl transition-all border border-purple-200 shadow-sm"
                    >
                        <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    
                    <div className="text-center">
                        <button onClick={goToToday} className="group">
                            <h2 className="text-2xl font-bold text-gray-800 capitalize group-hover:text-purple-600 transition-colors">
                                {monthName}
                            </h2>
                            <p className="text-sm text-purple-400 mt-1">Toca para ir a hoy</p>
                        </button>
                    </div>
                    
                    <button
                        onClick={goToNextMonth}
                        className="w-12 h-12 flex items-center justify-center bg-white hover:bg-gray-50 rounded-2xl transition-all border border-purple-200 shadow-sm"
                    >
                        <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Calendario principal */}
            <div className="bg-white rounded-3xl p-5 border border-purple-100 shadow-lg">
                {/* Días de la semana */}
                <div className="grid grid-cols-7 gap-2 mb-3">
                    {weekDays.map((day, i) => (
                        <div key={day} className={`text-center text-sm font-semibold py-3 rounded-xl ${
                            i >= 5 ? 'text-pink-500' : 'text-purple-500'
                        }`}>
                            {day}
                        </div>
                    ))}
                </div>

                {/* Grid del calendario */}
                {loading ? (
                    <div className="h-80 flex items-center justify-center">
                        <div className="relative">
                            <div className="w-16 h-16 border-4 border-purple-100 rounded-full animate-pulse" />
                            <div className="absolute inset-0 w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-7 gap-2">
                        {calendarGrid.map((day, index) => {
                            const isWeekend = index % 7 >= 5
                            
                            return (
                                <button
                                    key={index}
                                    onClick={() => handleDayClick(day)}
                                    disabled={!day.isCurrentMonth}
                                    className={`
                                        aspect-square rounded-2xl transition-all relative flex flex-col items-center justify-center group
                                        ${day.isCurrentMonth 
                                            ? 'hover:scale-105 hover:shadow-md' 
                                            : 'opacity-30 cursor-default'
                                        }
                                        ${day.isToday 
                                            ? 'bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg shadow-purple-300' 
                                            : day.isAnniversary && day.isCurrentMonth
                                                ? 'bg-gradient-to-br from-pink-100 to-purple-100 border-2 border-pink-300'
                                                : day.isSpecialDay
                                                    ? 'bg-gradient-to-br from-orange-50 to-red-50 border border-orange-300'
                                                    : isWeekend && day.isCurrentMonth
                                                        ? 'bg-pink-50/50'
                                                        : 'bg-gray-50 hover:bg-purple-50'
                                        }
                                    `}
                                >
                                    {/* Número del día */}
                                    <span className={`
                                        text-base font-semibold z-10
                                        ${day.isToday 
                                            ? 'text-white' 
                                            : day.isCurrentMonth 
                                                ? isWeekend ? 'text-pink-600' : 'text-gray-700'
                                                : 'text-gray-300'
                                        }
                                    `}>
                                        {day.date.getDate()}
                                    </span>
                                    
                                    {/* Indicadores */}
                                    <div className="flex gap-1 mt-1 items-center">
                                        {day.isAnniversary && day.isCurrentMonth && !day.isToday && (
                                            <span className="text-xs animate-pulse">💜</span>
                                        )}
                                        {day.isSpecialDay && (
                                            <span className="text-xs">🔥</span>
                                        )}
                                        {day.hasEvents && (
                                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-sm shadow-blue-300" />
                                        )}
                                    </div>

                                    {/* Tooltip hover */}
                                    {day.isCurrentMonth && (day.isAnniversary || day.isSpecialDay || day.hasEvents) && (
                                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-20">
                                            <div className="bg-gray-800 text-white text-xs px-2 py-1 rounded-lg whitespace-nowrap shadow-lg">
                                                {day.isAnniversary && 'Mensiversario '}
                                                {day.isSpecialDay && '• Especial '}
                                                {day.hasEvents && '• Eventos'}
                                            </div>
                                        </div>
                                    )}
                                </button>
                            )
                        })}
                    </div>
                )}

                {/* Leyenda */}
                <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap justify-center gap-6 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                        <span className="text-base">💜</span>
                        <span>Mensiversario</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-base">🔥</span>
                        <span>Sexo</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-blue-500 rounded-full shadow-sm shadow-blue-300" />
                        <span>Evento</span>
                    </div>
                </div>
            </div>

            {/* Modales */}
            {selectedDay && relationshipStartDate && (
                <AnniversaryModal
                    isOpen={showAnniversaryModal}
                    onClose={() => setShowAnniversaryModal(false)}
                    date={selectedDay.date}
                    relationshipStartDate={relationshipStartDate}
                    partnerName={partnerName}
                    onShowEvents={() => setShowDayModal(true)}
                />
            )}

            {selectedDay && (
                <DayDetailsModal
                    isOpen={showDayModal}
                    onClose={() => setShowDayModal(false)}
                    date={selectedDay.date}
                    dayInfo={selectedDay}
                    isSpecialDay={selectedDay.isSpecialDay}
                    onToggleSpecialDay={handleToggleSpecialDay}
                    isTogglingSpecial={isTogglingSpecial}
                    events={calendarData?.events || []}
                    onCreateEvent={handleCreateEvent}
                    isCreatingEvent={isCreatingEvent}
                />
            )}
        </div>
    )
}
