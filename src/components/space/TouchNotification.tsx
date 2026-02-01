"use client"

import React, { useState, useEffect } from "react"
import { Heart, X, Sparkles, Send } from "lucide-react"
import { createPortal } from "react-dom"
import { formatTimeAgo, type QuickTouch } from "@/services/quickTouchService"

// Predefined quick response emojis
const QUICK_RESPONSE_EMOJIS = ['❤️', '😘', '🥰', '💋', '😍', '🔥']

interface TouchNotificationProps {
    touch: QuickTouch
    onClose: () => void
    onRespond?: (emoji: string) => void
    senderName?: string
}

export function TouchNotification({ touch, onClose, onRespond, senderName = "Tu pareja" }: TouchNotificationProps) {
    const [isVisible, setIsVisible] = useState(false)
    const [isExiting, setIsExiting] = useState(false)
    const [isResponding, setIsResponding] = useState(false)

    useEffect(() => {
        // Animate in
        setTimeout(() => setIsVisible(true), 50)

        // Try to vibrate
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([100, 50, 100])
        }

        // Auto close after 8 seconds (extended to allow response)
        const timer = setTimeout(() => {
            if (!isResponding) {
                handleClose()
            }
        }, 8000)

        return () => clearTimeout(timer)
    }, [isResponding])

    const handleClose = () => {
        setIsExiting(true)
        setTimeout(() => {
            onClose()
        }, 300)
    }

    const handleRespond = (emoji: string) => {
        if (onRespond) {
            onRespond(emoji)
        }
        handleClose()
    }

    const notificationContent = (
        <div 
            className={`
                fixed top-4 left-4 right-4 z-[9999] max-w-md mx-auto
                transition-all duration-300 ease-out
                ${isVisible && !isExiting ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}
            `}
        >
            <div className="relative bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] rounded-2xl shadow-lg shadow-[#FF6B9D]/30 p-4 text-white overflow-hidden">
                {/* Sparkle decorations */}
                <div className="absolute top-2 right-12">
                    <Sparkles className="w-4 h-4 text-white/50 animate-pulse" />
                </div>
                <div className="absolute bottom-14 left-6">
                    <Sparkles className="w-3 h-3 text-white/40 animate-pulse" style={{ animationDelay: '0.5s' }} />
                </div>

                {/* Close button */}
                <button
                    onClick={handleClose}
                    className="absolute top-3 right-3 p-1 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-4">
                    {/* Heart Icon */}
                    <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center animate-pulse">
                        <Heart className="w-7 h-7" fill="white" />
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                        <p className="text-sm text-white/80 mb-1">{senderName} te envió:</p>
                        <div className="flex items-center gap-2">
                            {touch.touch_type === 'emoji' ? (
                                <span className="text-4xl animate-bounce">{touch.payload}</span>
                            ) : (
                                <span className="text-lg font-medium">"{touch.payload}"</span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Quick Response Section */}
                {onRespond && (
                    <div className="mt-4 pt-3 border-t border-white/20">
                        <p className="text-xs text-white/70 mb-2 flex items-center gap-1">
                            <Send className="w-3 h-3" />
                            Responder rápido:
                        </p>
                        <div className="flex items-center gap-2 justify-center">
                            {QUICK_RESPONSE_EMOJIS.map((emoji, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleRespond(emoji)}
                                    onMouseEnter={() => setIsResponding(true)}
                                    onMouseLeave={() => setIsResponding(false)}
                                    className="text-2xl hover:scale-125 transition-transform active:scale-90 p-1 rounded-full hover:bg-white/20"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Progress bar for auto-close */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                    <div 
                        className="h-full bg-white/50 transition-all ease-linear"
                        style={{ 
                            width: '100%',
                            animation: `shrink ${onRespond ? '8s' : '5s'} linear forwards`,
                            animationPlayState: isResponding ? 'paused' : 'running'
                        }}
                    />
                </div>

                <style>{`
                    @keyframes shrink {
                        from { width: 100%; }
                        to { width: 0%; }
                    }
                `}</style>
            </div>
        </div>
    )

    if (typeof window !== 'undefined') {
        return createPortal(notificationContent, document.body)
    }

    return notificationContent
}

/**
 * Hook to manage touch notifications
 */
export function useTouchNotifications() {
    const [pendingTouches, setPendingTouches] = useState<QuickTouch[]>([])

    const showTouch = (touch: QuickTouch) => {
        setPendingTouches(prev => [...prev, touch])
    }

    const dismissTouch = (touchId: string) => {
        setPendingTouches(prev => prev.filter(t => t.id !== touchId))
    }

    return {
        pendingTouches,
        showTouch,
        dismissTouch
    }
}
