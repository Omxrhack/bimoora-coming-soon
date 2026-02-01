"use client"

import React, { useState, useEffect } from "react"
import {
    LayoutDashboard,
    Heart,
    Calendar,
    Settings,
    LogOut,
    Menu,
    X,
    Bell
} from "lucide-react"
import { ToastProvider, useToast } from "@/components/ui/CustomToast"
import { supabase } from "@/lib/supabase"
import { GlassCard } from "@/components/ui/GlassCard"
import { getUserCoupleSpaces, type CoupleSpaceWithMembers } from "@/services/coupleSpaceService"
import { getUnreadTouchCount } from "@/services/quickTouchService"
import { NotificationsPanel } from "@/components/space/NotificationsPanel"
import bimooraLogo from "@/assets/bimooralogo-sin.png"

interface DashboardLayoutProps {
    children: React.ReactNode
    activeItem?: string
}

function DashboardLayoutContent({ children, activeItem = "overview" }: DashboardLayoutProps) {
    const { showToast } = useToast()
    const [isLoading, setIsLoading] = useState(true)
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const [userProfile, setUserProfile] = useState<any>(null)
    const [partnerProfile, setPartnerProfile] = useState<any>(null)
    const [showNotifications, setShowNotifications] = useState(false)
    const [unreadTouchCount, setUnreadTouchCount] = useState(0)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [coupleId, setCoupleId] = useState<string | null>(null)

    useEffect(() => {
        // Fetch user profile and couple space
        const getProfileAndSpace = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser()

                if (user) {
                    setCurrentUserId(user.id)
                    
                    // Set initial basic user profile
                    setUserProfile({
                        email: user.email,
                        avatar: user.user_metadata?.avatar_url,
                        name: user.user_metadata?.first_name || user.email?.split('@')[0]
                    })

                    // Check if there's an inviteCode in URL
                    const params = new URLSearchParams(window.location.search)
                    const inviteCode = params.get('inviteCode')

                    // Get couple space data for partner info
                    const { success, spaces } = await getUserCoupleSpaces()

                    // Check for onboarding redirection
                    if (success) {
                        const hasSpaces = spaces && spaces.length > 0
                        const hasSkipped = typeof window !== 'undefined' && localStorage.getItem('bimoora_skip_onboarding') === 'true'

                        // If user has inviteCode, redirect to onboarding to join the space
                        if (inviteCode) {
                            console.log('[Dashboard] Redirecting to onboarding with inviteCode:', inviteCode)
                            window.location.href = `/onboarding/create-space?inviteCode=${encodeURIComponent(inviteCode)}`
                            return
                        }

                        if (!hasSpaces && !hasSkipped) {
                            // User has no spaces and hasn't skipped intro -> Redirect to onboarding
                            window.location.href = '/onboarding/create-space'
                            return
                        }

                        if (hasSpaces) {
                            const activeSpace = spaces[0]
                            setCoupleId(activeSpace.id)
                            
                            // Get unread touch count
                            const { success: countSuccess, count } = await getUnreadTouchCount(activeSpace.id)
                            if (countSuccess) {
                                setUnreadTouchCount(count)
                            }
                            
                            const partner = activeSpace.members.find(m => m.user_id !== user.id)

                            if (partner) {
                                setPartnerProfile({
                                    name: partner.profile?.display_name || "Tu Pareja",
                                    avatar: partner.profile?.avatar_url
                                })
                            }
                        }
                    }
                }
            } catch (error) {
                console.error("Error loading dashboard:", error)
            } finally {
                // Add a small delay for smoother transition
                setTimeout(() => setIsLoading(false), 800)
            }
        }
        getProfileAndSpace()
    }, [])

    const handleSignOut = async () => {
        await supabase.auth.signOut()
        window.location.href = "/"
    }

    const menuItems = [
        { id: "overview", label: "Inicio", icon: LayoutDashboard, href: "/dashboard" },
        { id: "memories", label: "Recuerdos", icon: Heart, href: "/dashboard/memories" },
        { id: "calendar", label: "Calendario", icon: Calendar, href: "/dashboard/calendar" },
        { id: "settings", label: "Ajustes", icon: Settings, href: "/dashboard/profile" },
    ]

    // Loading Screen
    if (isLoading) {
        return (
            <div className="fixed inset-0 bg-[#FDFBFF] z-[100] flex flex-col items-center justify-center animate-fade-in">
                <div className="relative w-24 h-24 mb-4">
                    <div className="absolute inset-0 rounded-full border-4 border-[#E8D4F8] opacity-30"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-t-[#A89CFF] animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        
                    </div>
                </div>
                <h2 className="text-[#1E1B4B] font-serif text-xl font-medium animate-pulse">Cargando tu espacio...</h2>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#FDFBFF] flex overflow-hidden">
            {/* Sidebar Overlay (Mobile) */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden animate-fade-in"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`
                    fixed md:relative inset-y-0 left-0 z-50 w-72 bg-[#FDFBFF]/95 backdrop-blur-3xl border-r border-white/50 shadow-[4px_0_24px_rgba(0,0,0,0.02)]
                    transform transition-transform duration-300 ease-in-out
                    ${isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
                `}
            >
                <div className="flex flex-col h-full px-6 py-8">
                    {/* Brand */}
                    <div className="flex items-center gap-4 mb-12 pl-2">
                        <div className="relative group">
                            <div className="absolute inset-0 bg-[#A89CFF] blur-md opacity-20 group-hover:opacity-40 transition-opacity"></div>
                            
                        </div>
                        <span className="text-2xl font-bold text-[#1E1B4B] tracking-tight">
                            Bimoora
                        </span>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 space-y-3">
                        {menuItems.map((item) => {
                            const isComingSoon = ["memories", "calendar"].includes(item.id)
                            const isActive = activeItem === item.id

                            const comingSoonHref: Record<string, string> = {
                                memories: "/espacio/recuerdos",
                                calendar: "/dashboard/calendar",
                            }

                            return (
                                <a
                                    key={item.id}
                                    href={isComingSoon ? comingSoonHref[item.id] : item.href}
                                    className={`
                                    flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group relative overflow-hidden
                                    ${isActive
                                            ? "bg-[#1E1B4B] text-white shadow-lg shadow-[#1E1B4B]/20"
                                            : "text-[#6B7280] hover:bg-white hover:text-[#1E1B4B] hover:shadow-sm"
                                        }
                                `}
                                >
                                    {isActive && (
                                        <div className="absolute inset-0 bg-gradient-to-r from-[#A89CFF]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                    )}
                                    <item.icon className={`
                                    w-5 h-5 transition-transform duration-300 group-hover:scale-110
                                    ${isActive ? "text-[#A89CFF]" : "text-[#9CA3AF] group-hover:text-[#A89CFF]"}
                                `} />
                                    <span className="font-medium tracking-wide flex-1">{item.label}</span>
                                    {isActive && (
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#A89CFF] shadow-[0_0_8px_#A89CFF]" />
                                    )}
                                </a>
                            )
                        })}
                    </nav>

                    {/* Couple Profile & Sign Out */}
                    <div className="mt-8 pt-6 border-t border-gray-100">
                        <a href="/dashboard/profile" className="flex items-center gap-3 mb-4 p-3 rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                            {/* User Avatar */}
                            {userProfile && (
                                <div className="relative">
                                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#1E1B4B] to-[#3a3580] flex items-center justify-center text-white text-sm font-bold shadow-md border-2 border-white group-hover:scale-105 transition-transform">
                                        {userProfile.name?.[0]?.toUpperCase() || "T"}
                                    </div>
                                    <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-[#4ADE80] rounded-full border-2 border-white"></div>
                                </div>
                            )}

                            {/* Connection Line */}
                            <div className="flex-1 px-2 flex justify-center">
                                <Heart className="w-4 h-4 text-[#FF8FAB] fill-[#FF8FAB] animate-pulse" />
                            </div>

                            {/* Partner Avatar */}
                            <div className="relative">
                                {partnerProfile ? (
                                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#FF8FAB] to-[#FFC8DD] flex items-center justify-center text-white text-sm font-bold shadow-md border-2 border-white group-hover:scale-105 transition-transform">
                                        {partnerProfile.name?.[0]?.toUpperCase()}
                                    </div>
                                ) : (
                                    <div className="w-11 h-11 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 border-2 border-white border-dashed group-hover:border-[#FF8FAB] transition-colors">
                                        <div className="w-2 h-2 rounded-full bg-gray-300" />
                                    </div>
                                )}
                            </div>
                        </a>

                        <button
                            onClick={handleSignOut}
                            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] transition-colors w-full tracking-wider uppercase"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Cerrar Sesión</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 overflow-y-auto h-screen">
                {/* Desktop Notification Bell */}
                <div className="hidden md:flex fixed top-6 right-10 z-30">
                    <button 
                        onClick={() => setShowNotifications(true)}
                        className="relative p-3 rounded-xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all text-[#1E1B4B] hover:bg-gray-50"
                    >
                        <Bell className="w-5 h-5" />
                        {unreadTouchCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] rounded-full shadow-lg animate-pulse">
                                {unreadTouchCount > 9 ? '9+' : unreadTouchCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Header (Mobile Only / Top Bar) */}
                <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 bg-white/50 backdrop-blur-md md:hidden border-b border-[#E8D4F8]/30">
                    <button
                        onClick={() => setIsSidebarOpen(true)}
                        className="p-2 rounded-lg text-[#1E1B4B] hover:bg-gray-100"
                    >
                        <Menu className="w-6 h-6" />
                    </button>
                    <span className="font-bold text-[#1E1B4B]">Bimoora</span>
                    <button 
                        onClick={() => setShowNotifications(true)}
                        className="relative p-2 rounded-lg text-[#1E1B4B] hover:bg-gray-100"
                    >
                        <Bell className="w-5 h-5" />
                        {unreadTouchCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] rounded-full shadow-lg animate-pulse">
                                {unreadTouchCount > 9 ? '9+' : unreadTouchCount}
                            </span>
                        )}
                    </button>
                </header>

                <div className="p-6 md:p-10 pb-24 md:pb-10 max-w-7xl mx-auto animate-fade-in-up">
                    {children}
                </div>
            </main>

            {/* Notifications Panel */}
            {coupleId && currentUserId && (
                <NotificationsPanel
                    isOpen={showNotifications}
                    onClose={() => setShowNotifications(false)}
                    coupleId={coupleId}
                    currentUserId={currentUserId}
                    onTouchesRead={() => setUnreadTouchCount(0)}
                    onRespond={(emoji) => {
                        showToast('success', '¡Enviado!', `Respondiste con ${emoji}`)
                    }}
                />
            )}
        </div>
    )
}

export default function DashboardLayout(props: DashboardLayoutProps) {
    return (
        <ToastProvider>
            <DashboardLayoutContent {...props} />
        </ToastProvider>
    )
}
