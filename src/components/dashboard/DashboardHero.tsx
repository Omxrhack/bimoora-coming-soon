"use client"
import React, { useEffect, useState } from 'react'
import { Heart, Sparkles, Flame } from 'lucide-react'
import { getUserCoupleSpaces, type CoupleSpaceWithMembers } from '@/services/coupleSpaceService'
import { supabase } from '@/lib/supabase'

interface Member {
    user_id: string
    profile?: {
        display_name?: string | null
        username?: string | null
        avatar_url?: string | null
    }
    role: string
}

export default function DashboardHero() {
    const [spaceData, setSpaceData] = useState<CoupleSpaceWithMembers | null>(null)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [timeElapsed, setTimeElapsed] = useState({ 
        years: 0, 
        months: 0, 
        days: 0, 
        totalDays: 0,
        hours: 0,
        minutes: 0,
        seconds: 0
    })

    useEffect(() => {
        const loadData = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser()
                if (user) setCurrentUserId(user.id)

                const { success, spaces } = await getUserCoupleSpaces()
                if (success && spaces && spaces.length > 0) {
                    setSpaceData(spaces[0])
                }
            } catch (error) {
                console.error('Error loading space:', error)
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [])

    // Calculate time elapsed
    useEffect(() => {
        const startDate = spaceData?.relationship_started_on || spaceData?.created_at
        if (!startDate) return

        const parseDate = (value: string) => {
            if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                const [y, m, d] = value.split("-").map(Number)
                return new Date(y, m - 1, d)
            }
            return new Date(value)
        }

        const calculateTime = () => {
            const start = parseDate(startDate)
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
    }, [spaceData])

    const formatDate = (dateStr?: string) => {
        if (!dateStr) return null
        // Parse date without timezone conversion
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const [y, m, d] = dateStr.split("-").map(Number)
            const date = new Date(y, m - 1, d)
            return date.toLocaleDateString('es-MX', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            })
        }
        const date = new Date(dateStr)
        return date.toLocaleDateString('es-MX', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    }

    const getInitial = (member?: Member) => {
        if (!member) return "?"
        const name = member.profile?.username || member.profile?.display_name || "?"
        return name.charAt(0).toUpperCase()
    }

    const getName = (member?: Member) => {
        if (!member) return "Esperando..."
        return member.profile?.username || member.profile?.display_name || "Usuario"
    }

    if (loading) {
        return (
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-8 shadow-sm border border-[#E8D4F8]/50">
                <div className="flex justify-center items-center">
                    <div className="w-10 h-10 rounded-full border-3 border-[#A89CFF] border-t-transparent animate-spin" />
                </div>
            </div>
        )
    }

    if (!spaceData) {
        return (
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-8 shadow-sm border border-[#E8D4F8]/50 text-center">
                <Heart className="w-12 h-12 text-[#E4A0B7]/50 mx-auto mb-3" />
                <p className="text-[#2D2A5F]/60">No tienes un espacio de pareja aún</p>
            </div>
        )
    }

    // Reorder members so current user is first
    const members = [...(spaceData.members || [])]
    const currentUserIndex = members.findIndex(m => m.user_id === currentUserId)
    if (currentUserIndex > 0) {
        const [currentUser] = members.splice(currentUserIndex, 1)
        members.unshift(currentUser)
    }
    
    const member1 = members[0] as Member | undefined
    const member2 = members[1] as Member | undefined
    const startDate = spaceData.relationship_started_on || spaceData.created_at

    return (
        <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-sm border border-[#E8D4F8]/50 overflow-hidden">
            {/* Header gradient */}
            <div className="relative bg-gradient-to-r from-[#A89CFF]/20 via-[#E4A0B7]/20 to-[#FFD6E4]/30 px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
                {/* Decorative sparkles */}
                <div className="absolute top-2 sm:top-3 right-3 sm:right-4 text-[#A89CFF]/40">
                    <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 animate-pulse" />
                </div>
                <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 text-[#E4A0B7]/40">
                    <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 animate-pulse" style={{ animationDelay: '0.5s' }} />
                </div>

                {/* Avatars + Title Section */}
                <div className="flex items-center justify-between gap-2">
                    {/* Member 1 */}
                    <div className="flex flex-col items-center min-w-0 flex-shrink-0">
                        <div className="relative">
                            {member1?.profile?.avatar_url ? (
                                <img 
                                    src={member1.profile.avatar_url} 
                                    alt={getName(member1)}
                                    className="w-12 h-12 sm:w-14 md:w-16 sm:h-14 md:h-16 rounded-full object-cover border-2 sm:border-[3px] border-white shadow-lg"
                                />
                            ) : (
                                <div className="w-12 h-12 sm:w-14 md:w-16 sm:h-14 md:h-16 rounded-full bg-gradient-to-br from-[#2D2A5F] to-[#4A4380] flex items-center justify-center border-2 sm:border-[3px] border-white shadow-lg">
                                    <span className="text-white text-base sm:text-lg md:text-xl font-bold">
                                        {getInitial(member1)}
                                    </span>
                                </div>
                            )}
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-4 sm:h-4 bg-green-400 rounded-full border-2 border-white" />
                        </div>
                        <span className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#2D2A5F] font-semibold max-w-[60px] sm:max-w-[80px] truncate">
                            {getName(member1).split(' ')[0]}
                        </span>
                    </div>

                    {/* Center: Heart + Days Counter */}
                    <div className="flex flex-col items-center px-1 sm:px-4 flex-1 min-w-0">
                        <div className="flex items-center gap-1 sm:gap-2 mb-0.5 sm:mb-1">
                           
                            <span className="text-xl sm:text-2xl font-bold text-[#FF6B9D]">
                                {timeElapsed.totalDays}
                            </span>
                             <div className="relative flex-shrink-0">
                                
                                <Flame className="w-3 h-3 sm:w-4 sm:h-4 text-orange-500 absolute -top-1 -right-1" />
                            </div>
                            <span className="text-xs sm:text-sm text-[#2D2A5F]/60 hidden xs:inline">días juntos</span>
                        </div>
                        <span className="text-xs text-[#2D2A5F]/60 xs:hidden">días juntos</span>
                        <h2 className="text-sm sm:text-base md:text-lg font-bold text-[#2D2A5F] text-center truncate max-w-full">
                            {spaceData.title || "Nuestra Historia"}
                        </h2>
                        {startDate && (
                            <p className="text-[10px] sm:text-xs text-[#2D2A5F]/50 truncate max-w-full">
                                Desde {formatDate(startDate)}
                            </p>
                        )}
                    </div>

                    {/* Member 2 */}
                    <div className="flex flex-col items-center min-w-0 flex-shrink-0">
                        <div className="relative">
                            {member2?.profile?.avatar_url ? (
                                <img 
                                    src={member2.profile.avatar_url} 
                                    alt={getName(member2)}
                                    className="w-12 h-12 sm:w-14 md:w-16 sm:h-14 md:h-16 rounded-full object-cover border-2 sm:border-[3px] border-white shadow-lg"
                                />
                            ) : (
                                <div className="w-12 h-12 sm:w-14 md:w-16 sm:h-14 md:h-16 rounded-full bg-gradient-to-br from-[#E4A0B7] to-[#FF6B9D] flex items-center justify-center border-2 sm:border-[3px] border-white shadow-lg">
                                    <span className="text-white text-base sm:text-lg md:text-xl font-bold">
                                        {getInitial(member2)}
                                    </span>
                                </div>
                            )}
                            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-4 sm:h-4 bg-gray-300 rounded-full border-2 border-white" />
                        </div>
                        <span className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#2D2A5F] font-semibold max-w-[60px] sm:max-w-[80px] truncate">
                            {getName(member2).split(' ')[0]}
                        </span>
                    </div>
                </div>
            </div>

            {/* Time Breakdown Cards */}
            <div className="px-3 sm:px-6 py-4 sm:py-5">
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {/* Years */}
                    <div className="bg-gradient-to-br from-white to-[#F8F7FF] rounded-xl p-2.5 sm:p-4 border border-[#E8D4F8]/50 text-center">
                        <div className="text-xl sm:text-2xl font-bold text-[#2D2A5F]">
                            {timeElapsed.years}
                        </div>
                        <div className="text-[10px] sm:text-xs text-[#2D2A5F]/50 uppercase tracking-wide font-medium">
                            Años
                        </div>
                    </div>
                    
                    {/* Months */}
                    <div className="bg-gradient-to-br from-white to-[#FDF4F7] rounded-xl p-2.5 sm:p-4 border border-[#E8D4F8]/50 text-center">
                        <div className="text-xl sm:text-2xl font-bold text-[#2D2A5F]">
                            {timeElapsed.months}
                        </div>
                        <div className="text-[10px] sm:text-xs text-[#2D2A5F]/50 uppercase tracking-wide font-medium">
                            Meses
                        </div>
                    </div>
                    
                    {/* Days */}
                    <div className="bg-gradient-to-br from-white to-[#FFF0F5] rounded-xl p-2.5 sm:p-4 border border-[#FF6B9D]/20 text-center">
                        <div className="text-xl sm:text-2xl font-bold text-[#FF6B9D]">
                            {timeElapsed.days}
                        </div>
                        <div className="text-[10px] sm:text-xs text-[#2D2A5F]/50 uppercase tracking-wide font-medium">
                            Días
                        </div>
                    </div>
                </div>

                {/* Live Timer */}
                <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-[#2D2A5F]/50">
                    <Heart className="w-3 h-3 sm:w-4 sm:h-4 text-[#E4A0B7]" fill="currentColor" />
                    <span className="font-mono">
                        {String(timeElapsed.hours).padStart(2, '0')}:
                        {String(timeElapsed.minutes).padStart(2, '0')}:
                        {String(timeElapsed.seconds).padStart(2, '0')}
                    </span>
                    <span>hoy</span>
                </div>
            </div>
        </div>
    )
}
