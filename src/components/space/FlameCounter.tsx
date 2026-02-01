"use client"

import React, { useEffect, useState } from "react"
import { ToastProvider, useToast } from "@/components/ui/CustomToast"
import { supabase } from "@/lib/supabase"
import { getUserCoupleSpaces } from "@/services/coupleSpaceService"
import { Flame, Heart, Sparkles, Calendar } from "lucide-react"

interface FlameCounterProps { }

function FlameCounterContent() {
    const { showToast } = useToast()
    const [timeElapsed, setTimeElapsed] = useState({ 
        years: 0, 
        months: 0, 
        days: 0, 
        totalDays: 0,
        hours: 0,
        minutes: 0,
        seconds: 0
    })
    const [loading, setLoading] = useState(true)
    const [startDate, setStartDate] = useState<string | null>(null)

    const parseStartDate = (value: string) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            const [y, m, d] = value.split("-").map(Number)
            return new Date(y, m - 1, d)
        }
        return new Date(value)
    }

    useEffect(() => {
        const fetchData = async () => {
            try {
                const { success, spaces } = await getUserCoupleSpaces()

                if (success && spaces && spaces.length > 0) {
                    const activeSpace = spaces[0]
                    const start = activeSpace.relationship_started_on || activeSpace.created_at || null
                    setStartDate(start)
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

            if (days < 0) {
                months--
                const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0)
                days += prevMonth.getDate()
            }

            if (months < 0) {
                years--
                months += 12
            }

            // Live clock
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
            const timeSinceMidnight = now.getTime() - todayStart.getTime()
            const hours = Math.floor(timeSinceMidnight / (1000 * 60 * 60))
            const minutes = Math.floor((timeSinceMidnight % (1000 * 60 * 60)) / (1000 * 60))
            const seconds = Math.floor((timeSinceMidnight % (1000 * 60)) / 1000)

            setTimeElapsed({ years, months, days, totalDays, hours, minutes, seconds })
        }

        calculateTime()
        const interval = setInterval(calculateTime, 1000)
        return () => clearInterval(interval)
    }, [startDate])

    if (loading) return (
        <div className="flex justify-center items-center w-full py-12">
            <div className="w-10 h-10 rounded-full border-3 border-[#A89CFF] border-t-transparent animate-spin" />
        </div>
    )

    if (!startDate) return (
        <div className="flex flex-col items-center justify-center py-8 px-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#A89CFF]/20 to-[#E4A0B7]/20 flex items-center justify-center mb-4">
                <Calendar className="w-10 h-10 text-[#A89CFF]" />
            </div>
            <p className="text-[#2D2A5F]/60 text-center text-sm">
                Configura la fecha de inicio de tu historia
            </p>
        </div>
    )

    return (
        <div className="relative px-4 py-4">
            {/* Main counter card */}
            <div className="relative bg-gradient-to-br from-[#A89CFF]/10 via-white to-[#E4A0B7]/10 rounded-3xl p-5 shadow-lg border border-white/50 backdrop-blur-sm overflow-hidden">
                
                {/* Decorative sparkles */}
                <Sparkles className="absolute top-3 right-3 w-5 h-5 text-[#A89CFF]/30" />
                <Sparkles className="absolute bottom-3 left-3 w-4 h-4 text-[#E4A0B7]/30" />

                {/* Total days highlight */}
                <div className="text-center mb-5">
                    <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] text-white px-5 py-2.5 rounded-full shadow-lg shadow-pink-200/50">
                        <Flame className="w-5 h-5" />
                        <span className="text-xl font-bold">{timeElapsed.totalDays}</span>
                        <span className="text-sm font-medium">días juntos</span>
                    </div>
                </div>

                {/* Time boxes */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                    {/* Years */}
                    <div className="bg-white/80 rounded-2xl p-3 sm:p-4 text-center shadow-sm border border-[#A89CFF]/20">
                        <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-br from-[#2D2A5F] to-[#4A4380] bg-clip-text text-transparent">
                            {timeElapsed.years}
                        </div>
                        <div className="text-[10px] sm:text-xs text-[#2D2A5F]/60 mt-1 font-medium uppercase tracking-wide">
                            {timeElapsed.years === 1 ? 'año' : 'años'}
                        </div>
                    </div>

                    {/* Months */}
                    <div className="bg-white/80 rounded-2xl p-3 sm:p-4 text-center shadow-sm border border-[#E4A0B7]/20">
                        <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-br from-[#A89CFF] to-[#7B6FD4] bg-clip-text text-transparent">
                            {timeElapsed.months}
                        </div>
                        <div className="text-[10px] sm:text-xs text-[#2D2A5F]/60 mt-1 font-medium uppercase tracking-wide">
                            {timeElapsed.months === 1 ? 'mes' : 'meses'}
                        </div>
                    </div>

                    {/* Days */}
                    <div className="bg-white/80 rounded-2xl p-3 sm:p-4 text-center shadow-sm border border-[#FF6B9D]/20">
                        <div className="text-2xl sm:text-3xl font-bold bg-gradient-to-br from-[#E4A0B7] to-[#FF6B9D] bg-clip-text text-transparent">
                            {timeElapsed.days}
                        </div>
                        <div className="text-[10px] sm:text-xs text-[#2D2A5F]/60 mt-1 font-medium uppercase tracking-wide">
                            {timeElapsed.days === 1 ? 'día' : 'días'}
                        </div>
                    </div>
                </div>

                {/* Live clock */}
                <div className="flex items-center justify-center gap-1.5 text-[#2D2A5F]/40 text-sm">
                    <Heart className="w-3 h-3 text-[#E4A0B7] animate-pulse" fill="currentColor" />
                    <span className="font-mono text-xs">
                        {String(timeElapsed.hours).padStart(2, '0')}:
                        {String(timeElapsed.minutes).padStart(2, '0')}:
                        {String(timeElapsed.seconds).padStart(2, '0')}
                    </span>
                    <span className="text-[10px]">hoy</span>
                </div>
            </div>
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
