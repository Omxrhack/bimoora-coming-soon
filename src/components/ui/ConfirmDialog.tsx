"use client"

import React, { useEffect } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createPortal } from "react-dom"

export interface ConfirmDialogProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: () => void
    title: string
    message: string
    confirmText?: string
    cancelText?: string
    variant?: 'danger' | 'warning' | 'success' | 'info'
    icon?: React.ReactNode
}

export function ConfirmDialog({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    variant = 'warning',
    icon
}: ConfirmDialogProps) {
    // Bloquear scroll del body cuando el diálogo está abierto
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => {
            document.body.style.overflow = ''
        }
    }, [isOpen])

    if (!isOpen) return null

    const variantStyles = {
        danger: {
            iconBg: 'bg-red-100',
            iconColor: 'text-red-500',
            confirmBtn: 'bg-red-500 hover:bg-red-600 text-white',
            borderColor: 'border-red-200'
        },
        warning: {
            iconBg: 'bg-amber-100',
            iconColor: 'text-amber-500',
            confirmBtn: 'bg-amber-500 hover:bg-amber-600 text-white',
            borderColor: 'border-amber-200'
        },
        success: {
            iconBg: 'bg-green-100',
            iconColor: 'text-green-500',
            confirmBtn: 'bg-green-500 hover:bg-green-600 text-white',
            borderColor: 'border-green-200'
        },
        info: {
            iconBg: 'bg-[#A89CFF]/20',
            iconColor: 'text-[#A89CFF]',
            confirmBtn: 'bg-gradient-to-r from-[#A89CFF] to-[#E8D4F8] hover:opacity-90 text-white',
            borderColor: 'border-[#E8D4F8]'
        }
    }

    const styles = variantStyles[variant]

    const handleConfirm = () => {
        onConfirm()
        onClose()
    }

    const dialogContent = (
        <div 
            className="fixed inset-0 z-[9999] flex items-center justify-center"
            style={{ 
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}
        >
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                onClick={onClose}
            />
            
            {/* Dialog */}
            <div 
                className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden"
                style={{
                    position: 'relative',
                    zIndex: 10000,
                    animation: 'scaleIn 0.2s ease-out'
                }}
            >
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100 transition-colors z-10"
                >
                    <X className="w-5 h-5 text-gray-400" />
                </button>

                <div className="p-6">
                    {/* Icon */}
                    <div className="flex justify-center mb-4">
                        <div className={`w-16 h-16 rounded-full ${styles.iconBg} flex items-center justify-center`}>
                            {icon || (
                                <span className="text-3xl">
                                    {variant === 'danger' && '🗑️'}
                                    {variant === 'warning' && '⚠️'}
                                    {variant === 'success' && '💜'}
                                    {variant === 'info' && 'ℹ️'}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-xl font-bold text-[#1E1B4B] text-center mb-2">
                        {title}
                    </h3>

                    {/* Message */}
                    <p className="text-[#6B7280] text-center text-sm leading-relaxed mb-6">
                        {message}
                    </p>

                    {/* Actions */}
                    <div className="flex gap-3">
                        <Button
                            onClick={onClose}
                            variant="outline"
                            className="flex-1 border-gray-200 text-gray-600 hover:bg-gray-50"
                        >
                            {cancelText}
                        </Button>
                        <Button
                            onClick={handleConfirm}
                            className={`flex-1 ${styles.confirmBtn}`}
                        >
                            {confirmText}
                        </Button>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes scaleIn {
                    from { 
                        opacity: 0;
                        transform: scale(0.95);
                    }
                    to { 
                        opacity: 1;
                        transform: scale(1);
                    }
                }
            `}</style>
        </div>
    )

    // Usar createPortal para renderizar directamente en el body
    if (typeof window !== 'undefined') {
        return createPortal(dialogContent, document.body)
    }

    return dialogContent
}
