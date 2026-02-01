"use client"
import { useState, useEffect } from "react"
import { Camera, FileText, Heart, Calendar, MapPin, Music } from "lucide-react"
import { useToast, ToastProvider } from "@/components/ui/CustomToast"
import { CreateEventModal, type CreateEventData } from "./CreateEventModal"
import { QuickTouchModal, type SendTouchData } from "./QuickTouchModal"
import { createEvent } from "@/services/eventService"
import { sendQuickTouch, getLastReceivedTouch, type QuickTouch } from "@/services/quickTouchService"
import { getUserCoupleSpaces, type CoupleSpaceWithMembers } from "@/services/coupleSpaceService"
import { supabase } from "@/lib/supabase"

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
    const [isTouchModalOpen, setIsTouchModalOpen] = useState(false)
    const [coupleId, setCoupleId] = useState<string | null>(null)
    const [partnerName, setPartnerName] = useState<string>("tu pareja")
    const [lastTouch, setLastTouch] = useState<QuickTouch | null>(null)

    useEffect(() => {
        loadCoupleData()
    }, [])

    const loadCoupleData = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser()
            const { success, spaces } = await getUserCoupleSpaces()
            
            if (success && spaces && spaces.length > 0) {
                const space = spaces[0]
                setCoupleId(space.id)
                
                // Get partner name - prefer username over display_name
                if (user) {
                    const partner = space.members.find(m => m.user_id !== user.id)
                    if (partner?.profile) {
                        setPartnerName(partner.profile.username || partner.profile.display_name || "tu pareja")
                    }
                }

                // Get last received touch
                const { success: touchSuccess, touch } = await getLastReceivedTouch(space.id)
                if (touchSuccess && touch) {
                    setLastTouch(touch)
                }
            }
        } catch (error) {
            console.error('Error loading couple data:', error)
        }
    }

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
            available: true // Quick touches are now available!
        },
        {
            id: "event",
            icon: <Calendar className="w-6 h-6" />,
            label: "Evento",
            color: "text-[#7B6FD4]",
            bgColor: "bg-[#7B6FD4]/10 hover:bg-[#7B6FD4]/20",
            available: true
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

        if (action.id === 'touch') {
            setIsTouchModalOpen(true)
            return
        }
        
        if (!action.available) {
            showToast('info', 'Próximamente', `La función "${action.label}" estará disponible muy pronto.`)
            return
        }
    }

    const handleCreateEvent = async (data: CreateEventData) => {
        if (!coupleId) {
            const { success, spaces } = await getUserCoupleSpaces()
            if (!success || !spaces || spaces.length === 0) {
                showToast('error', 'Error', 'No se encontró el espacio de pareja')
                return
            }
            setCoupleId(spaces[0].id)
        }

        const { success, error } = await createEvent({
            couple_id: coupleId!,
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
    }

    const handleSendTouch = async (data: SendTouchData) => {
        if (!coupleId) {
            showToast('error', 'Error', 'No se encontró el espacio de pareja')
            return
        }

        const { success, error } = await sendQuickTouch({
            couple_id: coupleId,
            touch_type: data.touch_type,
            payload: data.payload
        })

        if (success) {
            showToast('success', '¡Enviado!', `Le enviaste ${data.touch_type === 'emoji' ? data.payload : `"${data.payload}"`} a ${partnerName}`)
        } else {
            showToast('error', 'Error', error || 'No se pudo enviar el toque')
        }
    }

    return (
        <div className="px-4 py-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#2D2A5F]">
                    Acciones Rápidas
                </h3>
                {lastTouch && (
                    <div className="flex items-center gap-1 text-xs text-[#FF6B9D] bg-[#FF6B9D]/10 px-2 py-1 rounded-full">
                        <Heart className="w-3 h-3" fill="currentColor" />
                        <span>{lastTouch.touch_type === 'emoji' ? lastTouch.payload : '💬'}</span>
                    </div>
                )}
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

            {/* Quick Touch Modal */}
            <QuickTouchModal
                isOpen={isTouchModalOpen}
                onClose={() => setIsTouchModalOpen(false)}
                onSubmit={handleSendTouch}
                partnerName={partnerName}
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
