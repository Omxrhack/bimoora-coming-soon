"use client"
import { useState, useEffect } from "react"
import { Calendar, ChevronRight, Gift, Heart, Cake, Star, Plus, Tag } from "lucide-react"
import { useToast, ToastProvider } from "@/components/ui/CustomToast"
import { getUpcomingEvents, createEvent, inferEventType, getDaysUntilEvent, type CoupleEvent, type EventType } from "@/services/eventService"
import { getUserCoupleSpaces } from "@/services/coupleSpaceService"
import { CreateEventModal, type CreateEventData } from "./CreateEventModal"

function UpcomingEventsContent() {
    const { showToast } = useToast()
    const [events, setEvents] = useState<CoupleEvent[]>([])
    const [loading, setLoading] = useState(true)
    const [coupleId, setCoupleId] = useState<string | null>(null)
    const [isModalOpen, setIsModalOpen] = useState(false)

    useEffect(() => {
        loadEvents()
    }, [])

    const loadEvents = async () => {
        try {
            // First get couple ID
            const { success: spaceSuccess, spaces } = await getUserCoupleSpaces()
            if (spaceSuccess && spaces && spaces.length > 0) {
                const space = spaces[0]
                setCoupleId(space.id)

                // Then get events
                const { success, events: fetchedEvents } = await getUpcomingEvents(space.id, 5)
                if (success && fetchedEvents) {
                    setEvents(fetchedEvents)
                }
            }
        } catch (error) {
            console.error('Error loading events:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateEvent = async (data: CreateEventData) => {
        if (!coupleId) {
            showToast('error', 'Error', 'No se encontró el espacio de pareja')
            return
        }

        const { success, error } = await createEvent({
            couple_id: coupleId,
            title: data.title,
            description: data.description,
            starts_at: data.starts_at,
            all_day: data.all_day,
            event_type: data.event_type
        })

        if (success) {
            showToast('success', '¡Evento creado!', 'El evento se agregó a tu calendario')
            loadEvents() // Refresh events
        } else {
            showToast('error', 'Error', error || 'No se pudo crear el evento')
        }
    }

    const getEventIcon = (event: CoupleEvent) => {
        const type = inferEventType(event.title)
        switch (type) {
            case 'valentine': return <Heart className="w-4 h-4" fill="currentColor" />
            case 'anniversary': return <Star className="w-4 h-4" fill="currentColor" />
            case 'birthday': return <Cake className="w-4 h-4" />
            case 'special': return <Gift className="w-4 h-4" />
            default: return <Tag className="w-4 h-4" />
        }
    }

    const getEventColor = (event: CoupleEvent) => {
        const type = inferEventType(event.title)
        switch (type) {
            case 'valentine': return { bg: 'bg-pink-50', text: 'text-pink-500', border: 'border-pink-200', progress: 'bg-pink-500' }
            case 'anniversary': return { bg: 'bg-purple-50', text: 'text-purple-500', border: 'border-purple-200', progress: 'bg-purple-500' }
            case 'birthday': return { bg: 'bg-amber-50', text: 'text-amber-500', border: 'border-amber-200', progress: 'bg-amber-500' }
            case 'special': return { bg: 'bg-blue-50', text: 'text-blue-500', border: 'border-blue-200', progress: 'bg-blue-500' }
            default: return { bg: 'bg-gray-50', text: 'text-gray-500', border: 'border-gray-200', progress: 'bg-gray-500' }
        }
    }

    const getProgress = (daysUntil: number) => {
        const maxDays = 90
        return Math.max(0, Math.min(100, ((maxDays - daysUntil) / maxDays) * 100))
    }

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr)
        return date.toLocaleDateString('es-MX', {
            day: 'numeric',
            month: 'short'
        })
    }

    const handleViewAll = () => {
        showToast('info', 'Próximamente', 'El calendario completo estará disponible muy pronto.')
    }

    if (loading) {
        return (
            <div className="px-4 py-4">
                <div className="flex items-center justify-between mb-4">
                    <div className="h-6 w-40 bg-gray-200 rounded animate-pulse" />
                    <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
                </div>
                <div className="space-y-3">
                    {[1, 2].map(i => (
                        <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="px-4 py-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#2D2A5F]">
                    📅 Próximos Momentos
                </h3>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-1 text-sm text-[#A89CFF] hover:text-[#7B6FD4] transition-colors bg-[#A89CFF]/10 px-3 py-1.5 rounded-full"
                    >
                        <Plus className="w-4 h-4" />
                        Nuevo
                    </button>
                    <button 
                        onClick={handleViewAll}
                        className="flex items-center gap-1 text-sm text-[#A89CFF] hover:text-[#7B6FD4] transition-colors"
                    >
                        Ver todo
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="space-y-3">
                {events.length > 0 ? (
                    events.map((event) => {
                        const colors = getEventColor(event)
                        const daysUntil = getDaysUntilEvent(event.starts_at)
                        const progress = getProgress(daysUntil)

                        return (
                            <div 
                                key={event.id}
                                className={`
                                    relative overflow-hidden rounded-2xl p-4
                                    ${colors.bg} border ${colors.border}
                                    transition-all duration-200 hover:shadow-md cursor-pointer
                                `}
                            >
                                <div className="flex items-start gap-3">
                                    {/* Icon */}
                                    <div className={`
                                        w-10 h-10 rounded-xl flex items-center justify-center
                                        bg-white shadow-sm ${colors.text}
                                    `}>
                                        {getEventIcon(event)}
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                            <h4 className="font-semibold text-[#2D2A5F] truncate">
                                                {event.title}
                                            </h4>
                                            <span className={`text-xs font-medium ${colors.text} whitespace-nowrap ml-2`}>
                                                {daysUntil === 0 ? '¡Hoy!' : daysUntil === 1 ? 'Mañana' : `En ${daysUntil} días`}
                                            </span>
                                        </div>
                                        
                                        <p className="text-sm text-[#2D2A5F]/60 mt-0.5">
                                            {formatDate(event.starts_at)}
                                            {event.description && ` · ${event.description}`}
                                        </p>

                                        {/* Progress bar */}
                                        <div className="mt-2 h-1.5 bg-white rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${colors.progress}`}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })
                ) : (
                    <div className="text-center py-8">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#A89CFF]/10 flex items-center justify-center">
                            <Calendar className="w-8 h-8 text-[#A89CFF]/50" />
                        </div>
                        <p className="text-[#2D2A5F]/50 mb-3">No hay eventos próximos</p>
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#A89CFF] to-[#E4A0B7] text-white rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
                        >
                            <Plus className="w-4 h-4" />
                            Crear primer evento
                        </button>
                    </div>
                )}
            </div>

            {/* Create Event Modal */}
            <CreateEventModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleCreateEvent}
            />
        </div>
    )
}

export default function UpcomingEvents() {
    return (
        <ToastProvider>
            <UpcomingEventsContent />
        </ToastProvider>
    )
}
