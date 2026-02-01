"use client"

import React from "react"
import { Home, Heart, Calendar, Image } from "lucide-react"

interface BottomNavProps {
    activeTab: string
    onTabChange: (tab: string) => void
}

export default function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
    const tabs = [
        { id: "home", icon: Home, label: "Inicio" },
        { id: "gallery", icon: Image, label: "Fotos" },
        { id: "love", icon: Heart, label: "Amor", isCenter: true },
        { id: "dates", icon: Calendar, label: "Fechas" },
    ]

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 pb-safe">
            {/* Blur background */}
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl border-t border-[#E4A0B7]/10" />
            
            {/* Content */}
            <div className="relative flex items-center justify-around px-6 py-3 max-w-md mx-auto">
                {tabs.map((tab) => {
                    const Icon = tab.icon
                    const isActive = activeTab === tab.id

                    if (tab.isCenter) {
                        return (
                            <button
                                key={tab.id}
                                onClick={() => onTabChange(tab.id)}
                                className={`
                                    relative -mt-8 w-14 h-14 rounded-full
                                    flex items-center justify-center
                                    bg-gradient-to-br from-[#E4A0B7] to-[#FF6B9D]
                                    shadow-lg shadow-[#E4A0B7]/40
                                    transition-all duration-200 active:scale-95
                                    border-4 border-white
                                    ${isActive ? 'ring-4 ring-[#E4A0B7]/30 scale-110' : ''}
                                `}
                            >
                                <Icon className="w-6 h-6 text-white" fill="white" />
                            </button>
                        )
                    }

                    return (
                        <button
                            key={tab.id}
                            onClick={() => onTabChange(tab.id)}
                            className={`
                                flex flex-col items-center justify-center py-1 px-3
                                transition-all duration-200 relative
                                ${isActive 
                                    ? 'text-[#A89CFF]' 
                                    : 'text-[#2D2A5F]/40 hover:text-[#2D2A5F]/60'
                                }
                            `}
                        >
                            <Icon 
                                className={`w-6 h-6 transition-all duration-200 ${isActive ? 'scale-110' : ''}`}
                                fill={isActive ? "currentColor" : "none"}
                            />
                            <span className={`text-[10px] mt-1 font-medium ${isActive ? 'opacity-100' : 'opacity-60'}`}>
                                {tab.label}
                            </span>
                            {isActive && (
                                <div className="absolute -bottom-1 w-1 h-1 rounded-full bg-[#A89CFF]" />
                            )}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}
