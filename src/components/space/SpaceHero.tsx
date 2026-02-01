"use client"
import React from 'react'
import { Heart, Sparkles, ArrowLeft, Settings, Bell } from 'lucide-react'

interface Member {
    user_id: string
    profile?: {
        display_name?: string | null
        username?: string | null
        avatar_url?: string | null
    }
    role: string
}

interface SpaceHeroProps {
    title: string
    startDate?: string
    members?: Member[]
    unreadTouchCount?: number
    onNotificationClick?: () => void
}

export default function SpaceHero({ title, startDate, members = [], unreadTouchCount = 0, onNotificationClick }: SpaceHeroProps) {
    const formatDate = (dateStr?: string) => {
        if (!dateStr) return null
        const date = new Date(dateStr)
        return date.toLocaleDateString('es-MX', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    }

    const member1 = members[0]
    const member2 = members[1]

    const getInitial = (member?: Member) => {
        if (!member) return "?"
        const name = member.profile?.display_name || member.profile?.username || "?"
        return name.charAt(0).toUpperCase()
    }

    const getName = (member?: Member) => {
        if (!member) return "Esperando..."
        return member.profile?.display_name || member.profile?.username || "Usuario"
    }

    const displayTitle = title || "Nuestra Historia"

    return (
        <div className="relative overflow-hidden">
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#A89CFF]/20 via-[#E4A0B7]/10 to-[#FFD6E4]/20" />
            
            {/* Decorative elements */}
            <div className="absolute top-4 right-8 text-[#A89CFF]/40">
                <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="absolute bottom-6 left-6 text-[#E4A0B7]/40">
                <Heart className="w-4 h-4 animate-pulse" fill="currentColor" />
            </div>

            {/* Top bar */}
            <div className="relative flex items-center justify-between px-4 pt-4">
                <a 
                    href="/dashboard" 
                    className="w-10 h-10 rounded-xl bg-white/60 hover:bg-white/80 backdrop-blur-sm flex items-center justify-center transition-all border border-white/60 text-[#2D2A5F]/60"
                >
                    <ArrowLeft className="w-5 h-5" />
                </a>
                <div className="flex items-center gap-2">
                    {/* Notification Bell */}
                    <button 
                        onClick={onNotificationClick}
                        className="relative w-10 h-10 rounded-xl bg-white/60 hover:bg-white/80 backdrop-blur-sm flex items-center justify-center transition-all border border-white/60 text-[#2D2A5F]/60"
                    >
                        <Bell className="w-5 h-5" />
                        {unreadTouchCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] rounded-full shadow-lg animate-pulse">
                                {unreadTouchCount > 9 ? '9+' : unreadTouchCount}
                            </span>
                        )}
                    </button>
                    {/* Settings */}
                    <button 
                        onClick={() => window.location.href = '/dashboard/profile'}
                        className="w-10 h-10 rounded-xl bg-white/60 hover:bg-white/80 backdrop-blur-sm flex items-center justify-center transition-all border border-white/60 text-[#2D2A5F]/60"
                    >
                        <Settings className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className="relative px-4 py-6 sm:py-8">
                {/* Avatars Section */}
                <div className="flex items-center justify-center gap-2 sm:gap-4 mb-4">
                    {/* Member 1 Avatar */}
                    <div className="flex flex-col items-center">
                        <div className="relative">
                            {member1?.profile?.avatar_url ? (
                                <img 
                                    src={member1.profile.avatar_url} 
                                    alt={getName(member1)}
                                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-[3px] border-white shadow-lg"
                                />
                            ) : (
                                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#2D2A5F] to-[#4A4380] flex items-center justify-center border-[3px] border-white shadow-lg">
                                    <span className="text-white text-lg sm:text-xl font-bold">
                                        {getInitial(member1)}
                                    </span>
                                </div>
                            )}
                            {/* Online indicator */}
                            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-400 rounded-full border-2 border-white" />
                        </div>
                        <span className="mt-1.5 text-xs text-[#2D2A5F]/70 font-medium max-w-[70px] truncate">
                            {getName(member1).split(' ')[0]}
                        </span>
                    </div>

                    {/* Heart connector */}
                    <div className="flex flex-col items-center -mt-3">
                        <div className="relative">
                            <Heart 
                                className="w-8 h-8 sm:w-10 sm:h-10 text-[#E4A0B7] drop-shadow-lg" 
                                fill="currentColor"
                            />
                            <Heart 
                                className="w-8 h-8 sm:w-10 sm:h-10 text-[#FF6B9D] absolute top-0 left-0 opacity-50 animate-ping" 
                                fill="currentColor"
                                style={{ animationDuration: '2s' }}
                            />
                        </div>
                    </div>

                    {/* Member 2 Avatar */}
                    <div className="flex flex-col items-center">
                        <div className="relative">
                            {member2?.profile?.avatar_url ? (
                                <img 
                                    src={member2.profile.avatar_url} 
                                    alt={getName(member2)}
                                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-[3px] border-white shadow-lg"
                                />
                            ) : (
                                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#E4A0B7] to-[#FF6B9D] flex items-center justify-center border-[3px] border-white shadow-lg">
                                    <span className="text-white text-lg sm:text-xl font-bold">
                                        {getInitial(member2)}
                                    </span>
                                </div>
                            )}
                            {/* Online indicator */}
                            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-gray-300 rounded-full border-2 border-white" />
                        </div>
                        <span className="mt-1.5 text-xs text-[#2D2A5F]/70 font-medium max-w-[70px] truncate">
                            {getName(member2).split(' ')[0]}
                        </span>
                    </div>
                </div>

                {/* Title */}
                <div className="text-center">
                    <h1 className="text-xl sm:text-2xl font-bold text-[#2D2A5F] mb-0.5">
                        {displayTitle}
                    </h1>
                    {startDate && (
                        <p className="text-sm text-[#2D2A5F]/50">
                            Desde {formatDate(startDate)}
                        </p>
                    )}
                </div>
            </div>
        </div>
    )
}
