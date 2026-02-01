"use client"
import { useState } from "react"
import { Camera, FileText, Heart, Calendar, MapPin, Music } from "lucide-react"
import { useToast, ToastProvider } from "@/components/ui/CustomToast"
import { CreateEventModal, type CreateEventData } from "./CreateEventModal"
import { createEvent } from "@/services/eventService"
import { getUserCoupleSpaces } from "@/services/coupleSpaceService"

interface QuickAction {
    id: string
    icon: React.ReactNode
    label: string
    color: string
    bgColor: string
    available: boolean
}

function QuickActionsContent() {
    const { showToast } = useToast()
    const [isEventModalOpen, setIsEventModalOpen] = useState(false)

    const actions: QuickAction[] = [
        {
            id: "photo",
            icon: <Camera className="w-6 h-6" />,
            label: "Foto",
            color: "text-[#A89CFF]",
            bgColor: "bg-[#A89CFF]/10 hover:bg-[#A89CFF]/20",
            available: false
        },
        {
            id: "note",
            icon: <FileText className="w-6 h-6" />,
            label: "Nota",
            color: "text-[#E4A0B7]",
            bgColor: "bg-[#E4A0B7]/10 hover:bg-[#E4A0B7]/20",
            available: false
        },
        {
            id: "touch",
            icon: <Heart className="w-6 h-6" />,
            label: "Toque",
            color: "text-[#FF6B9D]",
            bgColor: "bg-[#FF6B9D]/10 hover:bg-[#FF6B9D]/20",
            available: false
        },
        {
            id: "event",
            icon: <Calendar className="w-6 h-6" />,
            label: "Evento",
            color: "text-[#7B6FD4]",
            bgColor: "bg-[#7B6FD4]/10 hover:bg-[#7B6FD4]/20",
            available: true // Events are now available!
        },
        {
            id: "place",
            icon: <MapPin className="w-6 h-6" />,
            label: "Lugar",
            color: "text-[#4ECDC4]",
            bgColor: "bg-[#4ECDC4]/10 hover:bg-[#4ECDC4]/20",
            available: false
        },
        {
            id: "song",
            icon: <Music className="w-6 h-6" />,
            label: "Canción",
            color: "text-[#FF8B6A]",
            bgColor: "bg-[#FF8B6A]/10 hover:bg-[#FF8B6A]/20",
            available: false
        }
    ]

    const handleAction = (action: QuickAction) => {
        if (action.id === 'event') {
            setIsEventModalOpen(true)
            return
        }
        
        if (!action.available) {
            showToast('info', 'Próximamente', `La función "${action.label}" estará disponible muy pronto.`)
            return
        }
    }

    const handleCreateEvent = async (data: CreateEventData) => {
        try {
            const { success: spaceSuccess, spaces } = await getUserCoupleSpaces()
            if (!spaceSuccess || !spaces || spaces.length === 0) {
                showToast('error', 'Error', 'No se encontró el espacio de pareja')
                return
            }

            const coupleId = spaces[0].id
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
            } else {
                showToast('error', 'Error', error || 'No se pudo crear el evento')
            }
        } catch (error) {
            console.error('Error creating event:', error)
            showToast('error', 'Error', 'Ocurrió un error inesperado')
        }
    }

    return (
        <div className="px-4 py-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#2D2A5F]">
                    ⚡ Acciones Rápidas
                </h3>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {actions.map((action) => (
                    <button
                        key={action.id}
                        onClick={() => handleAction(action)}
                        className={`
                            relative flex flex-col items-center justify-center p-4 rounded-2xl
                            ${action.bgColor} ${action.color}
                            transition-all duration-200 active:scale-95
                            border border-transparent hover:border-current/20
                            min-h-[80px]
                        `}
                    >
                        {!action.available && (
                            <div className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-400 rounded-full" />
                        )}
                        {action.icon}
                        <span className="text-xs mt-2 font-medium text-[#2D2A5F]/70">
                            {action.label}
                        </span>
                    </button>
                ))}
            </div>

            {/* Create Event Modal */}
            <CreateEventModal
                isOpen={isEventModalOpen}
                onClose={() => setIsEventModalOpen(false)}
                onSubmit={handleCreateEvent}
            />
        </div>
    )
}

export default function QuickActions() {
    return (
        <ToastProvider>
            <QuickActionsContent />
        </ToastProvider>
    )
}
