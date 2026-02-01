"use client"

import React, { useState, useRef } from "react"
import { X, Heart, Send, Sparkles, Smile } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createPortal } from "react-dom"
import { QUICK_EMOJIS, QUICK_PHRASES, EMOJI_CATEGORIES, type TouchType } from "@/services/quickTouchService"

export interface SendTouchData {
    touch_type: TouchType
    payload: string
}

interface QuickTouchModalProps {
    isOpen: boolean
    onClose: () => void
    onSubmit: (data: SendTouchData) => Promise<void>
    partnerName?: string
}

type TabType = 'emoji' | 'phrase' | 'custom'

const EMOJI_CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
    love: { label: 'Amor', icon: '❤️' },
    faces: { label: 'Caras', icon: '😊' },
    gestures: { label: 'Gestos', icon: '👋' },
    nature: { label: 'Naturaleza', icon: '🌹' },
    objects: { label: 'Objetos', icon: '🎁' }
}

export function QuickTouchModal({ isOpen, onClose, onSubmit, partnerName = "tu pareja" }: QuickTouchModalProps) {
    const [selectedEmoji, setSelectedEmoji] = useState<string | null>(null)
    const [selectedPhrase, setSelectedPhrase] = useState<string | null>(null)
    const [customMessage, setCustomMessage] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [activeTab, setActiveTab] = useState<TabType>('emoji')
    const [showEmojiPicker, setShowEmojiPicker] = useState(false)
    const [activeEmojiCategory, setActiveEmojiCategory] = useState<string>('love')
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    const handleEmojiSelect = (emoji: string) => {
        setSelectedEmoji(emoji)
        setSelectedPhrase(null)
        setCustomMessage('')
    }

    const handlePhraseSelect = (phrase: string) => {
        setSelectedPhrase(phrase)
        setSelectedEmoji(null)
        setCustomMessage('')
    }

    const handleCustomMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setCustomMessage(e.target.value)
        setSelectedEmoji(null)
        setSelectedPhrase(null)
    }

    const insertEmojiToMessage = (emoji: string) => {
        const textarea = textareaRef.current
        if (textarea) {
            const start = textarea.selectionStart
            const end = textarea.selectionEnd
            const newValue = customMessage.substring(0, start) + emoji + customMessage.substring(end)
            setCustomMessage(newValue)
            setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = start + emoji.length
                textarea.focus()
            }, 0)
        } else {
            setCustomMessage(prev => prev + emoji)
        }
    }

    const handleSubmit = async () => {
        let touchType: TouchType
        let payload: string

        if (activeTab === 'emoji' && selectedEmoji) {
            touchType = 'emoji'
            payload = selectedEmoji
        } else if (activeTab === 'phrase' && selectedPhrase) {
            touchType = 'phrase'
            payload = selectedPhrase
        } else if (activeTab === 'custom' && customMessage.trim()) {
            touchType = 'custom'
            payload = customMessage.trim()
        } else {
            return
        }

        setIsSubmitting(true)
        try {
            await onSubmit({ touch_type: touchType, payload })
            setSelectedEmoji(null)
            setSelectedPhrase(null)
            setCustomMessage('')
            onClose()
        } catch (error) {
            console.error('Error sending touch:', error)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleClose = () => {
        setSelectedEmoji(null)
        setSelectedPhrase(null)
        setCustomMessage('')
        setShowEmojiPicker(false)
        onClose()
    }

    const canSubmit = () => {
        if (activeTab === 'emoji') return !!selectedEmoji
        if (activeTab === 'phrase') return !!selectedPhrase
        if (activeTab === 'custom') return customMessage.trim().length > 0
        return false
    }

    const getPreview = () => {
        if (activeTab === 'emoji' && selectedEmoji) return { type: 'emoji', value: selectedEmoji }
        if (activeTab === 'phrase' && selectedPhrase) return { type: 'text', value: selectedPhrase }
        if (activeTab === 'custom' && customMessage.trim()) return { type: 'text', value: customMessage.trim() }
        return null
    }

    if (!isOpen) return null

    const preview = getPreview()

    const modalContent = (
        <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        >
            <div 
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={handleClose}
            />
            
            <div 
                className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden flex flex-col"
                style={{ animation: 'scaleIn 0.2s ease-out' }}
            >
                {/* Header */}
                <div className="relative bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] px-4 sm:px-6 py-4 sm:py-5 text-white flex-shrink-0">
                    <button
                        onClick={handleClose}
                        className="absolute top-3 sm:top-4 right-3 sm:right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/20 flex items-center justify-center">
                            <Heart className="w-5 h-5 sm:w-6 sm:h-6" fill="white" />
                        </div>
                        <div>
                            <h2 className="text-lg sm:text-xl font-bold">Envía amor</h2>
                            <p className="text-xs sm:text-sm text-white/80">a {partnerName}</p>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-4 sm:p-6 overflow-y-auto flex-1">
                    {/* Tabs */}
                    <div className="flex gap-1.5 sm:gap-2 mb-4 sm:mb-5">
                        <button
                            onClick={() => setActiveTab('emoji')}
                            className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-medium transition-all ${activeTab === 'emoji' ? 'bg-[#FF6B9D]/10 text-[#FF6B9D] ring-2 ring-[#FF6B9D]/30' : 'bg-gray-100 text-gray-500 hover:bg-gray-150'}`}
                        >
                            😘 Emojis
                        </button>
                        <button
                            onClick={() => setActiveTab('phrase')}
                            className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-medium transition-all ${activeTab === 'phrase' ? 'bg-[#A89CFF]/10 text-[#A89CFF] ring-2 ring-[#A89CFF]/30' : 'bg-gray-100 text-gray-500 hover:bg-gray-150'}`}
                        >
                            💬 Frases
                        </button>
                        <button
                            onClick={() => setActiveTab('custom')}
                            className={`flex-1 py-2 sm:py-2.5 px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-medium transition-all ${activeTab === 'custom' ? 'bg-[#4ECDC4]/10 text-[#4ECDC4] ring-2 ring-[#4ECDC4]/30' : 'bg-gray-100 text-gray-500 hover:bg-gray-150'}`}
                        >
                            ✏️ Escribe
                        </button>
                    </div>

                    {/* Emoji Grid */}
                    {activeTab === 'emoji' && (
                        <div className="grid grid-cols-6 gap-1.5 sm:gap-2 mb-4 sm:mb-5">
                            {QUICK_EMOJIS.map((emoji) => (
                                <button
                                    key={emoji}
                                    onClick={() => handleEmojiSelect(emoji)}
                                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl text-xl sm:text-2xl flex items-center justify-center transition-all duration-200 active:scale-90 ${selectedEmoji === emoji ? 'bg-[#FF6B9D]/20 ring-2 ring-[#FF6B9D] scale-110' : 'bg-gray-100 hover:bg-gray-200'}`}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Phrase List */}
                    {activeTab === 'phrase' && (
                        <div className="space-y-2 mb-4 sm:mb-5 max-h-[200px] sm:max-h-[250px] overflow-y-auto">
                            {QUICK_PHRASES.map((phrase) => (
                                <button
                                    key={phrase.text}
                                    onClick={() => handlePhraseSelect(phrase.text)}
                                    className={`w-full py-2.5 sm:py-3 px-3 sm:px-4 rounded-xl text-left flex items-center gap-3 transition-all duration-200 ${selectedPhrase === phrase.text ? 'bg-[#A89CFF]/20 ring-2 ring-[#A89CFF]' : 'bg-gray-100 hover:bg-gray-200'}`}
                                >
                                    <span className="text-lg sm:text-xl">{phrase.emoji}</span>
                                    <span className="font-medium text-sm sm:text-base text-[#2D2A5F]">{phrase.text}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Custom Message */}
                    {activeTab === 'custom' && (
                        <div className="mb-4 sm:mb-5">
                            <div className="relative">
                                <textarea
                                    ref={textareaRef}
                                    value={customMessage}
                                    onChange={handleCustomMessageChange}
                                    placeholder="Escribe tu mensaje de amor..."
                                    maxLength={200}
                                    className="w-full h-24 sm:h-28 p-3 sm:p-4 pr-12 rounded-2xl border border-gray-200 focus:border-[#4ECDC4] focus:ring-2 focus:ring-[#4ECDC4]/20 outline-none resize-none text-sm sm:text-base text-[#2D2A5F] placeholder:text-gray-400"
                                />
                                <button
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                    className={`absolute top-3 right-3 p-2 rounded-lg transition-colors ${showEmojiPicker ? 'bg-[#4ECDC4]/20 text-[#4ECDC4]' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                                >
                                    <Smile className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="flex justify-between mt-2 text-xs text-gray-400">
                                <span>Máximo 200 caracteres</span>
                                <span>{customMessage.length}/200</span>
                            </div>

                            {/* Emoji Picker */}
                            {showEmojiPicker && (
                                <div className="mt-3 p-3 bg-gray-50 rounded-2xl border border-gray-200">
                                    <div className="flex gap-1 mb-3 overflow-x-auto pb-1">
                                        {Object.entries(EMOJI_CATEGORY_LABELS).map(([key, { label, icon }]) => (
                                            <button
                                                key={key}
                                                onClick={() => setActiveEmojiCategory(key)}
                                                className={`flex-shrink-0 px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 ${activeEmojiCategory === key ? 'bg-white shadow-sm text-[#2D2A5F]' : 'text-gray-500 hover:bg-white/50'}`}
                                            >
                                                <span>{icon}</span>
                                                <span className="hidden sm:inline">{label}</span>
                                            </button>
                                        ))}
                                    </div>
                                    
                                    <div className="grid grid-cols-10 gap-1 max-h-[100px] overflow-y-auto">
                                        {EMOJI_CATEGORIES[activeEmojiCategory as keyof typeof EMOJI_CATEGORIES].map((emoji, idx) => (
                                            <button
                                                key={`${emoji}-${idx}`}
                                                onClick={() => insertEmojiToMessage(emoji)}
                                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-lg sm:text-xl flex items-center justify-center hover:bg-white active:scale-90 transition-all"
                                            >
                                                {emoji}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Preview */}
                    {preview && (
                        <div className="mb-4 sm:mb-5 p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-[#FF6B9D]/10 to-[#E4A0B7]/10 border border-[#FF6B9D]/20 text-center">
                            <p className="text-xs text-[#2D2A5F]/60 mb-2">Vista previa</p>
                            <div className="flex items-center justify-center gap-2">
                                <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-[#FF6B9D] flex-shrink-0" />
                                <span className={preview.type === 'emoji' ? 'text-3xl sm:text-4xl' : 'text-sm sm:text-base font-medium text-[#2D2A5F] line-clamp-2'}>
                                    {preview.value}
                                </span>
                                <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-[#E4A0B7] flex-shrink-0" />
                            </div>
                        </div>
                    )}

                    {/* Send Button */}
                    <Button
                        onClick={handleSubmit}
                        disabled={!canSubmit() || isSubmitting}
                        className="w-full py-5 sm:py-6 bg-gradient-to-r from-[#FF6B9D] to-[#E4A0B7] hover:opacity-90 text-white text-base sm:text-lg font-medium rounded-2xl disabled:opacity-50"
                    >
                        {isSubmitting ? (
                            <span className="flex items-center gap-2">
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Enviando...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Send className="w-5 h-5" />
                                Enviar a {partnerName}
                            </span>
                        )}
                    </Button>
                </div>

                <style>{`
                    @keyframes scaleIn {
                        from { opacity: 0; transform: scale(0.95); }
                        to { opacity: 1; transform: scale(1); }
                    }
                `}</style>
            </div>
        </div>
    )

    if (typeof window !== 'undefined') {
        return createPortal(modalContent, document.body)
    }

    return modalContent
}
