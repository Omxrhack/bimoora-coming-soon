"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Heart, Plus, Copy, Check, Users, UserPlus, LogOut as LeaveIcon, Power, PlayCircle } from "lucide-react"
import { useToast } from "@/components/ui/CustomToast"
import { ConfirmDialog } from "@/components/ui/ConfirmDialog"
import type { CoupleSpaceWithMembers } from "@/services/coupleSpaceService"

// Tipo para el diálogo de confirmación
type ConfirmDialogState = {
    isOpen: boolean
    type: 'deactivate' | 'reactivate' | 'leave' | null
    space: CoupleSpaceWithMembers | null
}

export default function CoupleSpaces() {
    const { showToast } = useToast()
    const [spaces, setSpaces] = useState<CoupleSpaceWithMembers[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isJoining, setIsJoining] = useState(false)
    const [joinCode, setJoinCode] = useState("")
    const [copiedCode, setCopiedCode] = useState<string | null>(null)
    const [deactivatingSpaceId, setDeactivatingSpaceId] = useState<string | null>(null)
    const [reactivatingSpaceId, setReactivatingSpaceId] = useState<string | null>(null)
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
        isOpen: false,
        type: null,
        space: null
    })

    useEffect(() => {
        loadSpaces()
        getCurrentUser()
    }, [])

    const getCurrentUser = async () => {
        const { supabase } = await import("@/lib/supabase")
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
            setCurrentUserId(user.id)
        }
    }

    const loadSpaces = async () => {
        setIsLoading(true)
        try {
            const { getUserCoupleSpaces } = await import("@/services/coupleSpaceService")
            const response = await getUserCoupleSpaces(true) // Force refresh

            if (response.success && response.spaces) {
                setSpaces(response.spaces)
            } else {
                showToast("error", "Error", response.error || "No se pudieron cargar los espacios")
            }
        } catch (error) {
            showToast("error", "Error", "Ocurrió un error inesperado")
        } finally {
            setIsLoading(false)
        }
    }



    const handleJoinSpace = async () => {
        const trimmedCode = joinCode.trim()
        if (!trimmedCode) {
            showToast("error", "Error", "Ingresa un código de invitación")
            return
        }
        if (trimmedCode.length < 8) return

        setIsJoining(true)
        console.log(" [CoupleSpaces] Attempting to join with code:", trimmedCode)

        try {
            const { joinCoupleSpace } = await import("@/services/coupleSpaceService")
            const response = await joinCoupleSpace(trimmedCode)
            console.log("[CoupleSpaces] Join response:", response)

            if (response.success && response.space) {
                console.log("[CoupleSpaces] Join Success! Space:", response.space)
                showToast("success", "¡Unido!", "Te has unido al espacio. Redirigiendo...")
                // Redirect to onboarding success screen
                window.location.href = `/onboarding/create-space?spaceId=${response.space.id}&joined=true`
            } else {
                console.error("[CoupleSpaces] Join Failed:", response.error)
                showToast("error", "Error", response.error || "No se pudo unir al espacio")
                setIsJoining(false)
            }
        } catch (error) {
            console.error("[CoupleSpaces] Exception:", error)
            showToast("error", "Error", "Ocurrió un error inesperado")
            setIsJoining(false)
        }
    }

    const handleCopyInviteCode = async (code: string) => {
        try {
            await navigator.clipboard.writeText(code)
            setCopiedCode(code)
            showToast("success", "Copiado", "Código copiado al portapapeles")
            setTimeout(() => setCopiedCode(null), 2000)
        } catch (error) {
            showToast("error", "Error", "No se pudo copiar el código")
        }
    }

    const handleLeaveSpace = async (spaceId: string) => {
        const space = spaces.find(s => s.id === spaceId)
        if (space) {
            setConfirmDialog({ isOpen: true, type: 'leave', space })
        }
    }

    const confirmLeaveSpace = async () => {
        if (!confirmDialog.space) return
        const spaceId = confirmDialog.space.id

        try {
            const { leaveCoupleSpace } = await import("@/services/coupleSpaceService")
            const response = await leaveCoupleSpace(spaceId)

            if (response.success) {
                showToast("success", "Espacio abandonado", "Has salido del espacio")
                await loadSpaces()
            } else {
                showToast("error", "Error", response.error || "No se pudo abandonar el espacio")
            }
        } catch (error) {
            showToast("error", "Error", "Ocurrió un error inesperado")
        }
    }

    const handleDeactivateSpace = async (space: CoupleSpaceWithMembers) => {
        setConfirmDialog({ isOpen: true, type: 'deactivate', space })
    }

    const confirmDeactivateSpace = async () => {
        if (!confirmDialog.space) return
        const space = confirmDialog.space

        setDeactivatingSpaceId(space.id)

        try {
            const { deactivateCoupleSpace } = await import("@/services/coupleSpaceService")
            const { getProfile } = await import("@/services/authService")
            
            const profileResult = await getProfile()
            const currentUserName = profileResult.profile?.username || profileResult.profile?.display_name || "Tu pareja"

            const response = await deactivateCoupleSpace(space.id, currentUserName)

            if (response.success) {
                showToast("success", "Espacio desactivado", "El espacio ha sido desactivado y se ha notificado a tu pareja")
                await loadSpaces()
            } else {
                showToast("error", "Error", response.error || "No se pudo desactivar el espacio")
            }
        } catch (error) {
            console.error("[CoupleSpaces] Error deactivating:", error)
            showToast("error", "Error", "Ocurrió un error inesperado")
        } finally {
            setDeactivatingSpaceId(null)
        }
    }

    const handleReactivateSpace = async (space: CoupleSpaceWithMembers) => {
        setConfirmDialog({ isOpen: true, type: 'reactivate', space })
    }

    const confirmReactivateSpace = async () => {
        if (!confirmDialog.space) return
        const space = confirmDialog.space

        setReactivatingSpaceId(space.id)

        try {
            const { reactivateCoupleSpace } = await import("@/services/coupleSpaceService")
            const { getProfile } = await import("@/services/authService")
            
            const profileResult = await getProfile()
            const currentUserName = profileResult.profile?.username || profileResult.profile?.display_name || "Tu pareja"

            const response = await reactivateCoupleSpace(space.id, currentUserName)

            if (response.success) {
                showToast("success", "¡Espacio reactivado!", "El espacio está activo nuevamente y se ha notificado a tu pareja")
                await loadSpaces()
            } else {
                showToast("error", "Error", response.error || "No se pudo reactivar el espacio")
            }
        } catch (error) {
            console.error("[CoupleSpaces] Error reactivating:", error)
            showToast("error", "Error", "Ocurrió un error inesperado")
        } finally {
            setReactivatingSpaceId(null)
        }
    }

    const handleConfirmAction = () => {
        switch (confirmDialog.type) {
            case 'deactivate':
                confirmDeactivateSpace()
                break
            case 'reactivate':
                confirmReactivateSpace()
                break
            case 'leave':
                confirmLeaveSpace()
                break
        }
    }

    const getDialogConfig = () => {
        switch (confirmDialog.type) {
            case 'deactivate':
                return {
                    title: '¿Desactivar espacio?',
                    message: `Estás a punto de desactivar "${confirmDialog.space?.title || 'este espacio'}". Se enviará una notificación por correo a tu pareja avisándole de esta acción. Solo tu pareja podrá reactivarlo.`,
                    confirmText: 'Sí, desactivar',
                    cancelText: 'Cancelar',
                    variant: 'warning' as const
                }
            case 'reactivate':
                return {
                    title: '¡Reactivar espacio!',
                    message: `¿Quieres reactivar "${confirmDialog.space?.title || 'este espacio'}"? Se enviará una notificación por correo a tu pareja con esta buena noticia. 💜`,
                    confirmText: 'Sí, reactivar',
                    cancelText: 'Cancelar',
                    variant: 'success' as const
                }
            case 'leave':
                return {
                    title: '¿Abandonar espacio?',
                    message: `¿Estás seguro de que quieres abandonar "${confirmDialog.space?.title || 'este espacio'}"? Esta acción no se puede deshacer.`,
                    confirmText: 'Sí, abandonar',
                    cancelText: 'Cancelar',
                    variant: 'danger' as const
                }
            default:
                return {
                    title: '',
                    message: '',
                    confirmText: 'Confirmar',
                    cancelText: 'Cancelar',
                    variant: 'info' as const
                }
        }
    }

    // Determina si el usuario actual puede reactivar un espacio
    // Solo puede reactivar quien NO lo desactivó
    const canReactivate = (space: CoupleSpaceWithMembers): boolean => {
        console.log('[canReactivate] space.status:', space.status)
        console.log('[canReactivate] space.deactivated_by:', space.deactivated_by)
        console.log('[canReactivate] currentUserId:', currentUserId)
        console.log('[canReactivate] comparison:', space.deactivated_by !== currentUserId)
        
        if (space.status !== 'paused') return false
        if (!space.deactivated_by) return false
        if (!currentUserId) return false
        // Solo puede reactivar si NO fue quien lo desactivó
        return space.deactivated_by !== currentUserId
    }

    // Determina si el usuario actual puede desactivar un espacio
    const canDeactivate = (space: CoupleSpaceWithMembers): boolean => {
        return space.status === 'active'
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-[#A89CFF] border-t-transparent rounded-full animate-spin" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FFC8DD] to-[#FF8FAB] flex items-center justify-center">
                    <Heart className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-[#1E1B4B]">Espacios de Pareja</h2>
                    <p className="text-sm text-[#6B7280]">Crea o únete a un espacio compartido</p>
                </div>
            </div>

            {/* Create Space */}
            <div className="bg-white rounded-2xl border border-[#E8D4F8]/50 p-6 space-y-4">
                <h3 className="font-semibold text-[#1E1B4B] flex items-center gap-2">
                    <Plus className="w-5 h-5 text-[#A89CFF]" />
                    Crear Nuevo Espacio
                </h3>
                <p className="text-sm text-[#6B7280]">
                    Inicia un espacio compartido, invita a tu pareja y comiencen a guardar recuerdos.
                </p>
                <Button
                    onClick={() => window.location.href = '/onboarding/create-space'}
                    className="w-full bg-gradient-to-r color-white  from-[#A89CFF] to-[#E8D4F8] hover:opacity-90 text-[#1E1B4B]"
                >
                    <p className="text-white">Comenzar Creación</p>
                </Button>
            </div>

            {/* Join Space */}
            <div className="bg-white rounded-2xl border border-[#E8D4F8]/50 p-6 space-y-4">
                <h3 className="font-semibold text-[#1E1B4B] flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#A89CFF]" />
                    Unirse a un Espacio
                </h3>
                <div className="flex gap-3">
                    <Input
                        type="text"
                        placeholder="Código de invitación"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleJoinSpace()}
                        className="flex-1"
                    />
                    <Button
                        onClick={handleJoinSpace}
                        disabled={isJoining || !joinCode.trim()}
                        className="bg-gradient-to-r from-[#FF8FAB] to-[#FFC8DD] hover:opacity-90"
                    >
                        {isJoining ? "Uniéndose..." : "Unirse"}
                    </Button>
                </div>
            </div>

            {/* Spaces List */}
            <div className="space-y-4">
                <h3 className="font-semibold text-[#1E1B4B] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#A89CFF]" />
                    Mis Espacios ({spaces.length})
                </h3>

                {spaces.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-[#E8D4F8]/50 p-12 text-center">
                        <Heart className="w-16 h-16 text-[#E8D4F8] mx-auto mb-4" />
                        <p className="text-[#6B7280] mb-2">Aún no tienes espacios</p>
                        <p className="text-sm text-[#9CA3AF]">Crea uno nuevo o únete con un código</p>
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {spaces.map((space) => (
                            <div
                                key={space.id}
                                className="bg-white rounded-2xl border border-[#E8D4F8]/50 p-6 hover:border-[#A89CFF]/30 hover:shadow-md transition-all"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex-1">
                                        <h4 className="font-semibold text-[#1E1B4B] text-lg mb-1">{space.title}</h4>
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${space.status === "active"
                                                    ? "bg-green-100 text-green-800"
                                                    : space.status === "paused"
                                                        ? "bg-yellow-100 text-yellow-800"
                                                        : "bg-gray-100 text-gray-800"
                                                    }`}
                                            >
                                                {space.status === "active" ? "Activo" : space.status === "paused" ? "Pausado" : "Cerrado"}
                                            </span>
                                            <span className="text-xs text-[#9CA3AF]">
                                                {space.members.length} de 2 miembros
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 sm:gap-2">
                                        {/* Botón reactivar - solo si está pausado y NO fue quien desactivó */}
                                        {canReactivate(space) && (
                                            <Button
                                                onClick={() => handleReactivateSpace(space)}
                                                variant="ghost"
                                                size="sm"
                                                disabled={reactivatingSpaceId === space.id}
                                                className="text-green-500 hover:text-green-600 hover:bg-green-50"
                                                title="Reactivar espacio"
                                            >
                                                {reactivatingSpaceId === space.id ? (
                                                    <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                                                ) : (
                                                    <PlayCircle className="w-4 h-4" />
                                                )}
                                            </Button>
                                        )}

                                        {/* Botón desactivar - solo si está activo */}
                                        {canDeactivate(space) && (
                                            <Button
                                                onClick={() => handleDeactivateSpace(space)}
                                                variant="ghost"
                                                size="sm"
                                                disabled={deactivatingSpaceId === space.id}
                                                className="text-amber-500 hover:text-amber-600 hover:bg-amber-50"
                                                title="Desactivar espacio"
                                            >
                                                {deactivatingSpaceId === space.id ? (
                                                    <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                                ) : (
                                                    <Power className="w-4 h-4" />
                                                )}
                                            </Button>
                                        )}
                                        
                                        {/* Botón abandonar */}
                                        <Button
                                            onClick={() => handleLeaveSpace(space.id)}
                                            variant="ghost"
                                            size="sm"
                                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                                            title="Abandonar espacio"
                                        >
                                            <LeaveIcon className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>

                                {/* Info adicional si está pausado */}
                                {space.status === "paused" && (
                                    <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-sm">
                                        {canReactivate(space) ? (
                                            <p className="text-yellow-800">
                                                Tu pareja desactivó este espacio. <strong>Puedes reactivarlo</strong> si lo deseas.
                                            </p>
                                        ) : (
                                            <p className="text-yellow-800">
                                                Desactivaste este espacio. <strong>Solo tu pareja puede reactivarlo.</strong>
                                            </p>
                                        )}
                                    </div>
                                )}

                                {space.partner ? (
                                    <div className="flex items-center gap-3 p-3 bg-[#FDFBFF] rounded-xl">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#A89CFF] to-[#E8D4F8] flex items-center justify-center text-white font-semibold">
                                            {space.partner.username?.[0]?.toUpperCase() || "U"}
                                        </div>
                                        <div className="flex-1">
                                            <p className="font-medium text-[#1E1B4B] text-sm">
                                                {space.partner.username || "Usuario"}
                                            </p>
                                            <p className="text-xs text-[#6B7280]">ID: {space.partner.id.slice(0, 8)}...</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <p className="text-sm text-[#6B7280]">
                                            Esperando a tu pareja. Comparte este código:
                                        </p>
                                        <div className="flex items-center gap-2">
                                            <code className="flex-1 px-4 py-2 bg-[#FDFBFF] border border-[#E8D4F8]/50 rounded-lg text-sm font-mono text-[#A89CFF]">
                                                {space.id}
                                            </code>
                                            <Button
                                                onClick={() => handleCopyInviteCode(space.id)}
                                                variant="outline"
                                                size="sm"
                                                className="border-[#E8D4F8]/50"
                                            >
                                                {copiedCode === space.id ? (
                                                    <Check className="w-4 h-4 text-green-600" />
                                                ) : (
                                                    <Copy className="w-4 h-4" />
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Diálogo de confirmación personalizado */}
            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                onClose={() => setConfirmDialog({ isOpen: false, type: null, space: null })}
                onConfirm={handleConfirmAction}
                {...getDialogConfig()}
            />
        </div>
    )
}
