"use client"

import React, { useState, useEffect } from "react"
import FlameCounter from "./FlameCounter"
import BottomNav from "./BottomNav"
import SpaceLayout from "./SpaceLayout"
import SpaceHero from "./SpaceHero"
import QuickActions from "./QuickActions"
import UpcomingEvents from "./UpcomingEvents"
import { useToast, ToastProvider } from "@/components/ui/CustomToast"
import { getUserCoupleSpaces, type CoupleSpaceWithMembers } from "@/services/coupleSpaceService"

function SpaceContentInner() {
    const { showToast } = useToast()
    const [activeTab, setActiveTab] = useState("home")
    const [spaceData, setSpaceData] = useState<CoupleSpaceWithMembers | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const loadSpaceData = async () => {
            try {
                const { success, spaces } = await getUserCoupleSpaces()
                
                if (success && spaces && spaces.length > 0) {
                    // Find the space from URL or use first active one
                    const pathParts = window.location.pathname.split('/')
                    const urlId = pathParts[pathParts.length - 1]
                    
                    const space = spaces.find(s => s.id === urlId) || spaces[0]
                    setSpaceData(space)
                }
            } catch (error) {
                console.error("Error loading space:", error)
                showToast('error', 'Error', 'No se pudo cargar el espacio')
            } finally {
                setIsLoading(false)
            }
        }

        loadSpaceData()
    }, [])

    const handleTabChange = (tab: string) => {
        if (tab === "gallery") {
            showToast('info', 'Próximamente', 'La galería de fotos estará disponible muy pronto.')
            return
        }
        if (tab === "dates") {
            showToast('info', 'Próximamente', 'El calendario estará disponible muy pronto.')
            return
        }
        if (tab === "love") {
            showToast('info', 'Próximamente', 'Envía amor a tu pareja muy pronto.')
            return
        }
        setActiveTab(tab)
    }

    if (isLoading) {
        return (
            <SpaceLayout>
                <div className="flex-1 flex flex-col items-center justify-center gap-4 min-h-screen">
                    <div className="w-12 h-12 border-3 border-[#A89CFF] border-t-transparent rounded-full animate-spin" />
                    <p className="text-[#2D2A5F]/50 font-medium animate-pulse">Cargando tu espacio...</p>
                </div>
            </SpaceLayout>
        )
    }

    return (
        <SpaceLayout>
            {/* Hero with avatars */}
            <SpaceHero 
                title={spaceData?.title || "Nuestra Historia"} 
                startDate={spaceData?.relationship_started_on || spaceData?.created_at}
                members={spaceData?.members || []}
            />

            {/* Scrollable Content Area */}
            <div className="flex-1 pb-24 overflow-y-auto no-scrollbar bg-gradient-to-b from-transparent to-[#F8F7FF]/50">
                {/* Home Tab */}
                {activeTab === "home" && (
                    <div className="space-y-2 animate-fade-in-up">
                        {/* Flame Counter */}
                        <FlameCounter />

                        {/* Upcoming Events */}
                        <UpcomingEvents />

                        {/* Quick Actions */}
                        <QuickActions />
                    </div>
                )}
            </div>

            {/* Bottom Navigation */}
            <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
        </SpaceLayout>
    )
}

export default function SpaceContent() {
    return (
        <ToastProvider>
            <SpaceContentInner />
        </ToastProvider>
    )
}
