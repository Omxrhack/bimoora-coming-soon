"use client"

import React, { useEffect, useState } from "react"
import { ToastProvider, useToast } from "@/components/ui/CustomToast"
import { GlassCard } from "@/components/ui/GlassCard"
import { supabase } from "@/lib/supabase"
import { getUserCoupleSpaces } from "@/services/coupleSpaceService"
import { Edit2 } from "lucide-react"


interface FlameCounterProps { }

function FlameCounterContent() {
    const { showToast } = useToast()
    const [timeElapsed, setTimeElapsed] = useState({ years: 0, months: 0, days: 0, totalDays: 0 })
    const [loading, setLoading] = useState(true)
    const [startDate, setStartDate] = useState<string | null>(null)
    const [partnerName, setPartnerName] = useState<string>("")

    const parseStartDate = (value: string) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            const [y, m, d] = value.split("-").map(Number)
            return new Date(y, m - 1, d) // local midnight
        }
        return new Date(value) // ISO with time/zone is fine
    }

    useEffect(() => {
        const fetchData = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser()

                // Use cached data if available (populated by DashboardLayout)
                const { success, spaces } = await getUserCoupleSpaces()

                if (success && spaces && spaces.length > 0) {
                    const activeSpace = spaces[0]
                    const start = activeSpace.relationship_started_on || activeSpace.created_at || null
                    setStartDate(start)

                    if (user) {
                        const partner = activeSpace.members.find(m => m.user_id !== user.id)
                        if (partner) {
                            setPartnerName(partner.profile?.display_name || partner.profile?.username || "Tu Pareja")
                        }
                    }
                }
            } catch (err) {
                console.error("[FlameCounter] Error:", err)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [])

    useEffect(() => {
        if (!startDate) return

        const calculateTime = () => {
            const start = parseStartDate(startDate)
            const now = new Date()

            const diffTime = now.getTime() - start.getTime()
            const totalDays = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)))

            let years = now.getFullYear() - start.getFullYear()
            let months = now.getMonth() - start.getMonth()
            let days = now.getDate() - start.getDate()

            // Ajuste de días si el día actual es menor que el día de inicio
            if (days < 0) {
                const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0)
                days += prevMonth.getDate()
            }

            if (months < 0) {
                years--
                months += 12
            }

            setTimeElapsed({ years, months, days, totalDays })
        }

        calculateTime()
        const interval = setInterval(calculateTime, 1000 * 60 * 60) // Update every hour

        return () => clearInterval(interval)
    }, [startDate])

    if (loading) return (
        <div className="flex justify-center items-center w-full min-h-[300px] sm:min-h-[400px]">
            <div className="w-10 h-10 rounded-full border-3 border-[#A89CFF] border-t-transparent animate-spin" />
        </div>
    )

    if (!startDate) return (
        <div className="flex justify-center items-center w-full min-h-[300px] sm:min-h-[400px]">
            <GlassCard className="p-6 sm:p-8 relative overflow-hidden group text-center">
                <p className="text-gray-400 text-sm sm:text-base">No hay información de fecha disponible.</p>
            </GlassCard>
        </div>
    )

    //  FIX: Use the same safe parser here too
    const dateObj = parseStartDate(startDate)
    const day = dateObj.getDate().toString().padStart(2, "0")
    const month = (dateObj.getMonth() + 1).toString().padStart(2, "0")
    const year = dateObj.getFullYear()
    const dateString = `${day}/${month}/${year}`

    return (
        <div className="flex flex-col w-full justify-center items-center py-4 sm:py-8 animate-fade-in-up">
            {/* Header Info */}
            <div className="text-center justify-items-center items-center mb-6 sm:mb-8 relative z-10">
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#1E1B4B] mb-1 sm:mb-2 tracking-tight">
                    Nuestra Historia
                </h2>
                <div className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm text-[#6B7280]">
                    <span>con <span className="text-[#A89CFF] font-medium">{partnerName || "..."}</span></span>
                </div>
                <button
                    onClick={() => showToast('info', 'Próximamente', 'Podrás editar la fecha y detalles de tu historia muy pronto.')}
                    className="mt-2 px-3 py-1 rounded-full bg-white/60 backdrop-blur-md border border-[#FF8FAB]/30 shadow-sm items-center justify-center gap-1 text-xs sm:text-xs text-[#FF8FAB] hover:text-[#FF4D6D] font-medium flex transition-colors"
                >
                    Editar evento <Edit2 className="w-3 h-3" />
                </button>
            </div>
            {/* Flaming Heart Container */}
            <div className="relative w-56 h-56 sm:w-72 sm:h-72 md:w-96 md:h-96 flex items-center justify-center hover:scale-105 transition-transform duration-500 ease-out">
                {/* Decorative Elements */}
                <div className="absolute top-6 right-6 sm:top-10 sm:right-10 animate-pulse delay-75">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-[#A89CFF]">
                        <path d="M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9L12 2Z" fill="currentColor" />
                    </svg>
                </div>
                <div className="absolute bottom-8 left-2 sm:bottom-16 sm:left-4 animate-pulse delay-150">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#FF8FAB]">
                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="currentColor" />
                    </svg>
                </div>

                {/* Main Heart Shape using pure SVG */}
                <div className="relative w-full h-full filter drop-shadow-xl animate-float">
                    <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
                        <defs>
                            <linearGradient id="heartGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#A89CFF" /> {/* Theme Purple */}
                                <stop offset="50%" stopColor="#E8D4F8" /> {/* Theme Lavender */}
                                <stop offset="100%" stopColor="#FF8FAB" /> {/* Theme Pink */}
                            </linearGradient>
                        </defs>
                        <path
                            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                            fill="url(#heartGradient)"
                            stroke="white"
                            strokeWidth="0.5"
                        />
                    </svg>
                </div>

                {/* Metrics Overlay */}
                <div className="absolute mb-[20px] sm:mb-[35px] inset-0 flex flex-col items-center justify-center text-white pb-4 sm:pb-6">
                    <p className="text-xs sm:text-sm font-medium opacity-90 mb-3 sm:mb-4 tracking-wide border-b border-white/30 pb-1">
                        {dateString}
                    </p>

                    <div className="flex items-center gap-3 sm:gap-5">
                        <div className="flex flex-col items-center">
                            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif shadow-sm">{timeElapsed.years}</span>
                            <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest opacity-90">Años</span>
                        </div>
                        <div className="w-px h-8 sm:h-10 bg-white/40" />
                        <div className="flex flex-col items-center">
                            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif shadow-sm">{timeElapsed.months}</span>
                            <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest opacity-90">Meses</span>
                        </div>
                        <div className="w-px h-8 sm:h-10 bg-white/40" />
                        <div className="flex flex-col items-center">
                            <span className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif shadow-sm">{timeElapsed.days}</span>
                            <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest opacity-90">Días</span>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
      `}</style>
        </div>
    )
}

export default function FlameCounter({}: FlameCounterProps) {
    return (
        <ToastProvider>
            <FlameCounterContent />
        </ToastProvider>
    )
}
