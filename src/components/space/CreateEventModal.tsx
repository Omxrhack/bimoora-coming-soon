"use client"

import React, { useState } from "react"
import { X, Calendar, Clock, Type, FileText, Repeat, Heart, Star, Cake, Gift, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createPortal } from "react-dom"

export type EventType = 'anniversary' | 'birthday' | 'valentine' | 'special' | 'custom'

export interface CreateEventData {
    title: string
    description?: string
    starts_at: string
    ends_at?: string
    all_day: boolean
    event_type: EventType
}

interface CreateEventModalProps {
    isOpen: boolean
    onClose: () => void
    onSubmit: (data: CreateEventData) => Promise<void>
    initialDate?: Date
}

const eventTypes: { id: EventType; label: string; icon: React.ReactNode; color: string }[] = [
    { id: 'anniversary', label: 'Aniversario', icon: <Heart className="w-4 h-4" />, color: 'bg-purple-100 text-purple-600 border-purple-200' },
    { id: 'birthday', label: 'Cumpleaños', icon: <Cake className="w-4 h-4" />, color: 'bg-amber-100 text-amber-600 border-amber-200' },
    { id: 'valentine', label: 'Día Especial', icon: <Star className="w-4 h-4" />, color: 'bg-pink-100 text-pink-600 border-pink-200' },
    { id: 'special', label: 'Sorpresa', icon: <Gift className="w-4 h-4" />, color: 'bg-blue-100 text-blue-600 border-blue-200' },
    { id: 'custom', label: 'Otro', icon: <Tag className="w-4 h-4" />, color: 'bg-gray-100 text-gray-600 border-gray-200' },
]

export function CreateEventModal({ isOpen, onClose, onSubmit, initialDate }: CreateEventModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState<CreateEventData>({
        title: '',
        description: '',
        starts_at: initialDate ? initialDate.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        all_day: true,
        event_type: 'custom'
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const validateForm = () => {
        const newErrors: Record<string, string> = {}
        
        if (!formData.title.trim()) {
            newErrors.title = 'El título es requerido'
        }
        if (!formData.starts_at) {
            newErrors.starts_at = 'La fecha es requerida'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        
        if (!validateForm()) return

        setIsSubmitting(true)
        try {
            // Use noon UTC to avoid timezone day shifts
            await onSubmit({
                ...formData,
                starts_at: `${formData.starts_at}T12:00:00.000Z`
            })
            onClose()
            // Reset form
            setFormData({
                title: '',
                description: '',
                starts_at: new Date().toISOString().split('T')[0],
                all_day: true,
                event_type: 'custom'
            })
        } catch (error) {
            console.error('Error creating event:', error)
        } finally {
            setIsSubmitting(false)
        }
    }

    if (!isOpen) return null

    const modalContent = (
        <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        >
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />
            
            {/* Modal */}
            <div 
                className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full mx-4 overflow-hidden max-h-[90vh] overflow-y-auto"
                style={{ animation: 'scaleIn 0.2s ease-out' }}
            >
                {/* Header */}
                <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-[#2D2A5F]">Nuevo Evento</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-400" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Event Type Selector */}
                    <div>
                        <label className="block text-sm font-medium text-[#2D2A5F] mb-2">
                            Tipo de evento
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {eventTypes.map((type) => (
                                <button
                                    key={type.id}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, event_type: type.id }))}
                                    className={`
                                        flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium
                                        transition-all duration-200
                                        ${formData.event_type === type.id 
                                            ? `${type.color} ring-2 ring-offset-1 ring-current` 
                                            : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                                        }
                                    `}
                                >
                                    {type.icon}
                                    {type.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-[#2D2A5F] mb-2">
                            <Type className="w-4 h-4 inline mr-1.5" />
                            Título
                        </label>
                        <input
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                            placeholder="Ej: Aniversario 6 meses"
                            className={`
                                w-full px-4 py-3 rounded-xl border bg-gray-50 
                                focus:bg-white focus:ring-2 focus:ring-[#A89CFF]/50 focus:border-[#A89CFF]
                                transition-all outline-none
                                ${errors.title ? 'border-red-300 bg-red-50' : 'border-gray-200'}
                            `}
                        />
                        {errors.title && (
                            <p className="text-red-500 text-xs mt-1">{errors.title}</p>
                        )}
                    </div>

                    {/* Date */}
                    <div>
                        <label className="block text-sm font-medium text-[#2D2A5F] mb-2">
                            <Calendar className="w-4 h-4 inline mr-1.5" />
                            Fecha
                        </label>
                        <input
                            type="date"
                            value={formData.starts_at}
                            onChange={(e) => setFormData(prev => ({ ...prev, starts_at: e.target.value }))}
                            className={`
                                w-full px-4 py-3 rounded-xl border bg-gray-50 
                                focus:bg-white focus:ring-2 focus:ring-[#A89CFF]/50 focus:border-[#A89CFF]
                                transition-all outline-none
                                ${errors.starts_at ? 'border-red-300 bg-red-50' : 'border-gray-200'}
                            `}
                        />
                        {errors.starts_at && (
                            <p className="text-red-500 text-xs mt-1">{errors.starts_at}</p>
                        )}
                    </div>

                    {/* All Day Toggle */}
                    <div className="flex items-center justify-between py-2">
                        <label className="text-sm font-medium text-[#2D2A5F] flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            Todo el día
                        </label>
                        <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, all_day: !prev.all_day }))}
                            className={`
                                relative w-12 h-6 rounded-full transition-colors
                                ${formData.all_day ? 'bg-[#A89CFF]' : 'bg-gray-300'}
                            `}
                        >
                            <div 
                                className={`
                                    absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform
                                    ${formData.all_day ? 'translate-x-7' : 'translate-x-1'}
                                `}
                            />
                        </button>
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-[#2D2A5F] mb-2">
                            <FileText className="w-4 h-4 inline mr-1.5" />
                            Descripción (opcional)
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Añade detalles sobre este evento..."
                            rows={3}
                            className="
                                w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 
                                focus:bg-white focus:ring-2 focus:ring-[#A89CFF]/50 focus:border-[#A89CFF]
                                transition-all outline-none resize-none
                            "
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <Button
                            type="button"
                            onClick={onClose}
                            variant="outline"
                            className="flex-1 border-gray-200 text-gray-600 hover:bg-gray-50"
                            disabled={isSubmitting}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            className="flex-1 bg-gradient-to-r from-[#A89CFF] to-[#E4A0B7] hover:opacity-90 text-white"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <span className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Creando...
                                </span>
                            ) : (
                                'Crear Evento'
                            )}
                        </Button>
                    </div>
                </form>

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
