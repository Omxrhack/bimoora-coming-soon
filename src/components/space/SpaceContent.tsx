"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import FlameCounter from "./FlameCounter"
import BottomNav from "./BottomNav"
import SpaceLayout from "./SpaceLayout"
import SpaceHero from "./SpaceHero"
import QuickActions from "./QuickActions"
import UpcomingEvents from "./UpcomingEvents"
import { TouchNotification } from "./TouchNotification"
import { NotificationsPanel } from "./NotificationsPanel"
import { useToast, ToastProvider } from "@/components/ui/CustomToast"
import { getUserCoupleSpaces, type CoupleSpaceWithMembers } from "@/services/coupleSpaceService"
import { getLastReceivedTouch, markTouchesAsRead, getUnreadTouchCount, sendQuickTouch, type QuickTouch } from "@/services/quickTouchService"
import { supabase } from "@/lib/supabase"

function SpaceContentInner() {
    const { showToast } = useToast()
    const [activeTab, setActiveTab] = useState("home")
    const [spaceData, setSpaceData] = useState<CoupleSpaceWithMembers | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [incomingTouch, setIncomingTouch] = useState<QuickTouch | null>(null)
    const [unreadTouchCount, setUnreadTouchCount] = useState(0)
    const [showNotifications, setShowNotifications] = useState(false)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const lastTouchIdRef = useRef<string | null>(null)
    const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)

    // Check for new touches and update count
    const checkForNewTouches = useCallback(async (coupleId: string) => {
        try {
            // Get unread count
            const { success: countSuccess, count } = await getUnreadTouchCount(coupleId)
            if (countSuccess) {
                setUnreadTouchCount(count)
            }

            // Get last received touch
            const { success, touch } = await getLastReceivedTouch(coupleId)
            
            if (success && touch && touch.id !== lastTouchIdRef.current) {
                // New touch received!
                lastTouchIdRef.current = touch.id
                
                // Only show notification if touch is recent (within last 30 seconds)
                const touchTime = new Date(touch.created_at).getTime()
                const now = Date.now()
                if (now - touchTime < 30000) {
                    setIncomingTouch(touch)
                }
            }
        } catch (error) {
            console.error('Error checking for touches:', error)
        }
    }, [])

    useEffect(() => {
        const loadSpaceData = async () => {
            try {
                // Get current user
                const { data: { user } } = await supabase.auth.getUser()
                if (user) {
                    setCurrentUserId(user.id)
                }

                const { success, spaces } = await getUserCoupleSpaces()
                
                if (success && spaces && spaces.length > 0) {
                    // Find the space from URL or use first active one
                    const pathParts = window.location.pathname.split('/')
                    const urlId = pathParts[pathParts.length - 1]
                    
                    const space = spaces.find(s => s.id === urlId) || spaces[0]
                    setSpaceData(space)
                    
                    // Start polling for new touches every 10 seconds
                    pollIntervalRef.current = setInterval(() => {
                        checkForNewTouches(space.id)
                    }, 10000)
                    
                    // Initial check
                    checkForNewTouches(space.id)
                }
            } catch (error) {
                console.error("Error loading space:", error)
                showToast('error', 'Error', 'No se pudo cargar el espacio')
            } finally {
                setIsLoading(false)
            }
        }

        loadSpaceData()
        
        // Cleanup polling on unmount
        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current)
            }
        }
    }, [checkForNewTouches])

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
                unreadTouchCount={unreadTouchCount}
                onNotificationClick={() => setShowNotifications(true)}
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
            
            {/* Incoming Touch Notification */}
            {incomingTouch && (
                <TouchNotification
                    touch={incomingTouch}
                    onClose={() => {
                        setIncomingTouch(null)
                        // Mark as read when dismissed
                        if (spaceData?.id) {
                            markTouchesAsRead(spaceData.id)
                            // Update unread count
                            setUnreadTouchCount(prev => Math.max(0, prev - 1))
                        }
                    }}
                    onRespond={async (emoji) => {
                        if (spaceData?.id) {
                            // Send response emoji back
                            const { success } = await sendQuickTouch({
                                couple_id: spaceData.id,
                                touch_type: 'emoji',
                                payload: emoji
                            })
                            if (success) {
                                showToast('success', '¡Enviado!', `Respondiste con ${emoji}`)
                            }
                            // Mark the touch as read
                            markTouchesAsRead(spaceData.id)
                            setUnreadTouchCount(prev => Math.max(0, prev - 1))
                        }
                    }}
                />
            )}

            {/* Notifications Panel */}
            {spaceData && currentUserId && (
                <NotificationsPanel
                    isOpen={showNotifications}
                    onClose={() => setShowNotifications(false)}
                    coupleId={spaceData.id}
                    currentUserId={currentUserId}
                    onTouchesRead={() => setUnreadTouchCount(0)}
                    onRespond={(emoji) => {
                        showToast('success', '¡Enviado!', `Respondiste con ${emoji}`)
                    }}
                />
            )}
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
