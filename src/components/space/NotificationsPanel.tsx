"use client"

import React, { useState, useEffect } from "react"
import { X, Heart, Bell, Clock, Send } from "lucide-react"
import { createPortal } from "react-dom"
import { getRecentTouches, markTouchesAsRead, sendQuickTouch, type QuickTouch } from "@/services/quickTouchService"

// Quick response emojis
const QUICK_RESPONSE_EMOJIS = ['❤️', '😘', '🥰', '💋', '😍', '🔥']

interface NotificationsPanelProps {
    isOpen: boolean
    onClose: () => void
    coupleId: string
    currentUserId: string
    onTouchesRead: () => void
    onRespond?: (emoji: string) => void
}

export function NotificationsPanel({ 
    isOpen, 
    onClose, 
    coupleId, 
    currentUserId,
    onTouchesRead,
    onRespond
}: NotificationsPanelProps) {
    const [touches, setTouches] = useState<QuickTouch[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isVisible, setIsVisible] = useState(false)
    const [respondingTo, setRespondingTo] = useState<string | null>(null)

    useEffect(() => {
        if (isOpen) {
            setIsVisible(true)
            loadTouches()
            // Mark as read after a short delay
            setTimeout(() => {
                markTouchesAsRead(coupleId)
                onTouchesRead()
            }, 1000)
        } else {
            setIsVisible(false)
        }
    }, [isOpen, coupleId])

    const loadTouches = async () => {
        setIsLoading(true)
        const { success, touches: data } = await getRecentTouches(coupleId, 20, true)
        if (success && data) {
            // Filter to only show received touches (not sent by current user)
            const receivedTouches = data.filter(t => t.sender_id !== currentUserId)
            setTouches(receivedTouches)
        }
        setIsLoading(false)
    }

    const handleRespond = async (emoji: string) => {
        const { success } = await sendQuickTouch({
            couple_id: coupleId,
            touch_type: 'emoji',
            payload: emoji
        })
        if (success && onRespond) {
            onRespond(emoji)
        }
        setRespondingTo(null)
    }

    const formatTime = (dateStr: string) => {
        const date = new Date(dateStr)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffMins = Math.floor(diffMs / 60000)
        const diffHours = Math.floor(diffMs / 3600000)
        const diffDays = Math.floor(diffMs / 86400000)

        if (diffMins < 1) return 'Ahora'
        if (diffMins < 60) return `Hace ${diffMins} min`
        if (diffHours < 24) return `Hace ${diffHours}h`
        if (diffDays === 1) return 'Ayer'
        return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    }

    if (!isOpen) return null

    const panelContent = (
        <div className="fixed inset-0 z-[9998]">
            {/* Backdrop */}
            <div 
                className={`absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
                onClick={onClose}
            />
            
            {/* Panel */}
            <div 
                className={`
                    absolute top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl
                    transition-transform duration-300 ease-out
                    ${isVisible ? 'translate-x-0' : 'translate-x-full'}
                `}
            >
                {/* Header */}
                <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E4A0B7]/20 to-[#A89CFF]/20 flex items-center justify-center">
                                <Bell className="w-5 h-5 text-[#A89CFF]" />
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-[#2D2A5F]">Notificaciones</h2>
                                <p className="text-xs text-gray-500">Toques de amor recibidos</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                        >
                            <X className="w-5 h-5 text-gray-600" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="overflow-y-auto h-[calc(100vh-80px)] pb-safe">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="w-8 h-8 border-2 border-[#A89CFF] border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : touches.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                                <Heart className="w-8 h-8 text-gray-300" />
                            </div>
                            <p className="text-gray-500 font-medium">No hay toques recibidos</p>
                            <p className="text-sm text-gray-400 mt-1">Cuando tu pareja te envíe amor, aparecerá aquí</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-50">
                            {touches.map((touch) => (
                                <div 
                                    key={touch.id}
                                    className="px-4 py-4 hover:bg-gray-50/50 transition-colors"
                                >
                                    <div className="flex items-start gap-3">
                                        {/* Avatar */}
                                        <div className="flex-shrink-0">
                                            {touch.sender?.avatar_url ? (
                                                <img 
                                                    src={touch.sender.avatar_url} 
                                                    alt=""
                                                    className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm"
                                                />
                                            ) : (
                                                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#E4A0B7] to-[#FF6B9D] flex items-center justify-center border-2 border-white shadow-sm">
                                                    <Heart className="w-5 h-5 text-white" fill="white" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="font-semibold text-[#2D2A5F] truncate">
                                                    {touch.sender?.display_name || 'Tu pareja'}
                                                </p>
                                                <span className="flex-shrink-0 flex items-center gap-1 text-xs text-gray-400">
                                                    <Clock className="w-3 h-3" />
                                                    {formatTime(touch.created_at)}
                                                </span>
                                            </div>
                                            
                                            <div className="mt-1">
                                                {touch.touch_type === 'emoji' ? (
                                                    <span className="text-3xl">{touch.payload}</span>
                                                ) : (
                                                    <p className="text-gray-600 text-sm">"{touch.payload}"</p>
                                                )}
                                            </div>

                                            {/* Quick Response */}
                                            {respondingTo === touch.id ? (
                                                <div className="mt-3 flex items-center gap-1 flex-wrap">
                                                    {QUICK_RESPONSE_EMOJIS.map((emoji, i) => (
                                                        <button
                                                            key={i}
                                                            onClick={() => handleRespond(emoji)}
                                                            className="text-xl p-1.5 rounded-full hover:bg-[#E4A0B7]/10 transition-colors active:scale-90"
                                                        >
                                                            {emoji}
                                                        </button>
                                                    ))}
                                                    <button
                                                        onClick={() => setRespondingTo(null)}
                                                        className="ml-1 text-xs text-gray-400 hover:text-gray-600"
                                                    >
                                                        Cancelar
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setRespondingTo(touch.id)}
                                                    className="mt-2 flex items-center gap-1.5 text-xs text-[#A89CFF] hover:text-[#E4A0B7] font-medium transition-colors"
                                                >
                                                    <Send className="w-3 h-3" />
                                                    Responder
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )

    if (typeof window !== 'undefined') {
        return createPortal(panelContent, document.body)
    }

    return panelContent
}
