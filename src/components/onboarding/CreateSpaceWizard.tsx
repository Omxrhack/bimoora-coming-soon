"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowLeft, Share2, Copy, Check, Heart, Calendar, Sparkles } from "lucide-react"
import { useToast } from "@/components/ui/CustomToast"
import { createCoupleSpace, getSpaceMembers } from "@/services/coupleSpaceService"
import { getSession } from "@/services/authOtp"
import { ProgressBar } from "@/components/ui/ProgressBar"

interface CreateSpaceWizardProps {
    onBack: () => void
}

export default function CreateSpaceWizard({ onBack }: CreateSpaceWizardProps) {
    const { showToast } = useToast()

    // Steps: 'details' -> 'invite' -> 'success' | 'join'
    const [step, setStep] = useState<'details' | 'invite' | 'success' | 'join'>('details')
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [isLoadingAuth, setIsLoadingAuth] = useState(true)

    // Data
    const [title, setTitle] = useState("")
    const [startDate, setStartDate] = useState("")
    const [isCreating, setIsCreating] = useState(false)
    const [inviteToken, setInviteToken] = useState("")
    const [spaceId, setSpaceId] = useState("")
    const [copied, setCopied] = useState(false)
    const [joinCode, setJoinCode] = useState("")
    const [isJoining, setIsJoining] = useState(false)

    // Ref to track if URL params have been parsed (only once on mount)
    const hasInitializedFromUrl = React.useRef(false)

    // Parse URL params ONCE on mount
    useEffect(() => {
        if (hasInitializedFromUrl.current) return
        hasInitializedFromUrl.current = true

        const params = new URLSearchParams(window.location.search)
        const joined = params.get('joined')
        const paramSpaceId = params.get('spaceId')
        const paramInviteCode = params.get('inviteCode')

        // Case 1: Already joined (post-redirection)
        if (joined === 'true' && paramSpaceId) {
            setSpaceId(paramSpaceId)
            setStep('success')
            return
        }

        // Case 2: Arrival via Invite Link
        if (paramInviteCode) {
            setJoinCode(paramInviteCode)
            setStep('join')
            return
        }
    }, [])

    // Polling for invite step (creator waiting for partner)
    useEffect(() => {
        let interval: NodeJS.Timeout

        if (step === 'invite' && spaceId) {
            // Immediate check
            checkMembers()
            interval = setInterval(checkMembers, 3000)
        }

        return () => {
            if (interval) clearInterval(interval)
        }
    }, [step, spaceId])

    const checkMembers = async () => {
        if (!spaceId) return

        // Using the secure RPC
        console.log("Polling for members...")
        const result = await getSpaceMembers(spaceId)
        console.log("Polling result:", result)

        // If we have 2 or more members, it means partner joined
        if (result.success && result.members && result.members.length >= 2) {
            console.log("Partner joined! Switching to success step.")
            setStep('success')
        }
    }

    // Check Auth on Mount
    useEffect(() => {
        const checkAuth = async () => {
            setIsLoadingAuth(true)
            const { session } = await getSession()
            setIsAuthenticated(!!session)
            setIsLoadingAuth(false)
        }
        checkAuth()
    }, [])

    const handleCreate = async () => {
        if (!isAuthenticated) {
            // Redirect to login if trying to create without auth
            const currentPath = window.location.pathname + window.location.search
            window.location.href = `/auth/solicitar-codigo?returnTo=${encodeURIComponent(currentPath)}`
            return
        }

        if (!title.trim()) {
            showToast("error", "Error", "Por favor ingresa un nombre para el espacio")
            return
        }

        setIsCreating(true)
        try {
            const response = await createCoupleSpace(title, startDate)

            if (response.success && response.space && response.inviteToken) {
                setSpaceId(response.space.id)
                setInviteToken(response.inviteToken)
                setStep('invite')
            } else {
                showToast("error", "Error", response.error || "No se pudo crear el espacio")
            }
        } catch (error) {
            showToast("error", "Error", "Ocurrió un error inesperado")
        } finally {
            setIsCreating(false)
        }
    }

    const handleJoin = async () => {
        if (!joinCode.trim() || joinCode.length < 8) {
            showToast("error", "Error", "Código inválido")
            return
        }

        setIsJoining(true)
        console.log("[Wizard] Attempting to join with code:", joinCode)

        try {
            // Dynamic import to avoid SSR issues if any
            const { joinCoupleSpace } = await import("@/services/coupleSpaceService")

            // Check auth before joining
            const { session } = await getSession()
            if (!session) {
                // Redirect to login
                const currentPath = window.location.pathname + window.location.search
                window.location.href = `/auth/solicitar-codigo?returnTo=${encodeURIComponent(currentPath)}`
                return
            }

            const response = await joinCoupleSpace(joinCode)
            console.log("[Wizard] Join response:", response)

            // Only check for success - space may or may not be returned
            if (response.success) {
                console.log("[Wizard] Join Success!")
                if (response.space?.id) {
                    setSpaceId(response.space.id)
                }
                setIsJoining(false)
                setStep('success')
            } else {
                console.error("[Wizard] Join Failed:", response.error)
                showToast("error", "Error", response.error || "No se pudo unir al espacio")
                setIsJoining(false)
            }
        } catch (err) {
            console.error("🔥 [Wizard] Exception:", err)
            showToast("error", "Error", "Error inesperado al unirse")
            setIsJoining(false)
        }
    }

    const getShareUrl = () => {
        return `${window.location.origin}/onboarding/create-space?inviteCode=${inviteToken}`
    }

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(getShareUrl())
            setCopied(true)
            showToast("success", "Enlace Copiado", "Enlace de invitación copiado al portapapeles")
            setTimeout(() => setCopied(false), 2000)
        } catch (err) {
            showToast("error", "Error", "No se pudo copiar")
        }
    }

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Únete a mi espacio en Bimoora',
                    text: `¡Hola! He creado un espacio para nosotros en Bimoora. Únete aquí:`,
                    url: getShareUrl()
                })
            } catch (err) {
                // Ignore abort errors
            }
        } else {
            handleCopy()
        }
    }

    const handleSkip = () => {
        // Marcamos que el usuario decidió saltar el onboarding
        if (typeof window !== 'undefined') {
            localStorage.setItem('bimoora_skip_onboarding', 'true')
        }
        window.location.href = `/dashboard`
    }

    // --- RENDERS ---
    const getCurrentStepNumber = () => {
        switch (step) {
            case 'details': return 1
            case 'invite': return 2
            case 'success': return 3
            default: return 1
        }
    }

    // --- RENDERS ---

    if (isLoadingAuth) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] animate-fade-in">
                <div className="w-12 h-12 border-4 border-[#E8D4F8] border-t-[#A89CFF] rounded-full animate-spin mb-4" />
                <p className="text-[#6B7280]">Cargando...</p>
            </div>
        )
    }

    if (step === 'details' && !isAuthenticated) {
        return (
            <div className="max-w-md mx-auto px-6 py-12 animate-fade-in text-center">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#A89CFF] to-[#E8D4F8] flex items-center justify-center mb-6 shadow-xl shadow-[#A89CFF]/20 mx-auto rotate-3 hover:rotate-6 transition-transform">
                    <Heart className="w-10 h-10 text-white" fill="currentColor" />
                </div>
                <h1 className="text-3xl font-bold text-[#1E1B4B] mb-4">Comienza tu Historia</h1>
                <p className="text-[#6B7280] mb-8 text-lg leading-relaxed">
                    Para crear un espacio íntimo con tu pareja, necesitas iniciar sesión o crear una cuenta gratuita.
                </p>
                <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-6 border border-white mb-8 shadow-sm">
                    <ul className="text-left space-y-3">
                        <li className="flex items-center text-[#4B5563]">
                            <div className="w-6 h-6 rounded-full bg-[#E8D4F8] flex items-center justify-center mr-3">
                                <Check className="w-3 h-3 text-[#A89CFF]" />
                            </div>
                            Contador de días juntos
                        </li>
                        <li className="flex items-center text-[#4B5563]">
                            <div className="w-6 h-6 rounded-full bg-[#E8D4F8] flex items-center justify-center mr-3">
                                <Check className="w-3 h-3 text-[#A89CFF]" />
                            </div>
                            Recuerdos compartidos private
                        </li>
                        <li className="flex items-center text-[#4B5563]">
                            <div className="w-6 h-6 rounded-full bg-[#E8D4F8] flex items-center justify-center mr-3">
                                <Check className="w-3 h-3 text-[#A89CFF]" />
                            </div>
                            Diseño exclusivo
                        </li>
                    </ul>
                </div>
                <Button
                    onClick={() => window.location.href = `/auth/solicitar-codigo?returnTo=${encodeURIComponent(window.location.pathname)}`}
                    className="w-full h-14 bg-gradient-to-r from-[#A89CFF] to-[#E8D4F8] text-[#1E1B4B] font-semibold text-lg rounded-xl shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all"
                >
                    Iniciar Sesión / Registrarse
                </Button>
            </div>
        )
    }

    if (step === 'join') {
        return (
            <div className="max-w-md mx-auto px-6 py-10 animate-fade-in-up">
                <ProgressBar currentStep={2} totalSteps={3} />
                <div className="bg-white/80 backdrop-blur-md rounded-3xl p-8 shadow-2xl shadow-[#A89CFF]/10 border border-white">
                    <div className="mb-8 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#A89CFF] to-[#E8D4F8] flex items-center justify-center mb-6 shadow-lg shadow-[#A89CFF]/20 mx-auto">
                            <Heart className="w-8 h-8 text-white" fill="currentColor" />
                        </div>
                        <h1 className="text-2xl font-bold text-[#1E1B4B] mb-2">Unirse a un Espacio</h1>
                        <p className="text-[#6B7280]">
                            Has recibido una invitación especial.
                        </p>
                    </div>

                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[#A89CFF] uppercase tracking-wider">Código de Invitación</label>
                            <div className="p-4 bg-[#F8FAFC] rounded-xl border-2 border-[#E8D4F8] border-dashed font-mono text-center text-lg tracking-widest text-[#1E1B4B] break-all select-all">
                                {joinCode}
                            </div>
                        </div>

                        <Button
                            onClick={handleJoin}
                            disabled={isJoining}
                            className="w-full h-14 bg-gradient-to-r from-[#A89CFF] to-[#E8D4F8] hover:opacity-95 text-[#1E1B4B] font-semibold text-lg rounded-xl shadow-lg shadow-[#A89CFF]/20 transition-all hover:scale-[1.02]"
                        >
                            {isJoining ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-5 h-5 border-2 border-[#1E1B4B]/30 border-t-[#1E1B4B] rounded-full animate-spin" />
                                    Uniendo...
                                </div>
                            ) : (
                                "Unirse Ahora"
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    if (step === 'details') {
        return (
            <div className="max-w-xl mx-auto px-6 py-10 animate-fade-in-up">
                <ProgressBar currentStep={1} totalSteps={3} />

                {/* Glassmorphism Card */}
                <div className="bg-white/80 backdrop-blur-md rounded-3xl p-8 shadow-2xl shadow-[#A89CFF]/10 border border-white relative overflow-hidden">
                    {/* Decorative bg blobs */}
                    <div className="absolute -top-20 -right-20 w-60 h-60 bg-[#E8D4F8]/30 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-[#FFC8DD]/30 rounded-full blur-3xl pointer-events-none" />

                    {/* Header */}
                    <div className="mb-8 relative z-10">


                        <div className="flex items-center gap-4 mb-2">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFC8DD] to-[#FF8FAB] flex items-center justify-center shadow-lg shadow-[#FF8FAB]/20">
                                <Sparkles className="w-6 h-6 text-white" />
                            </div>
                            <h1 className="text-3xl font-bold text-[#1E1B4B]">
                                Crear Espacio
                            </h1>
                        </div>

                        <p className="text-[#6B7280] ml-16">
                            Configura tu espacio. Será su lugar privado.
                        </p>
                    </div>

                    {/* Form */}
                    <div className="space-y-6 relative z-10">
                        <div className="space-y-2 group">
                            <label className="text-sm font-semibold text-[#1E1B4B] group-focus-within:text-[#A89CFF] transition-colors">Nombre del Espacio</label>
                            <Input
                                placeholder="Ej: Nuestro Nido 🏰"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="bg-[#F8FAFC] border-transparent focus:border-[#A89CFF] focus:bg-white h-14 text-lg rounded-xl transition-all shadow-inner"
                            />
                        </div>

                        <div className="space-y-2 group">
                            <label className="text-sm font-semibold text-[#1E1B4B] group-focus-within:text-[#A89CFF] transition-colors">Fecha de Inicio de Relación</label>
                            <div className="relative">
                                <Input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="bg-[#F8FAFC] border-transparent focus:border-[#A89CFF] focus:bg-white h-14 pl-12 text-lg rounded-xl transition-all shadow-inner cursor-pointer"
                                />
                                <div className="absolute left-4 top-4 w-6 h-6 bg-[#E8D4F8] rounded-md flex items-center justify-center text-[#A89CFF] pointer-events-none">
                                    <Calendar className="w-4 h-4" />
                                </div>
                            </div>
                            <p className="text-xs text-[#9CA3AF] pl-1">
                                Usaremos esto para calcular cuánto tiempo llevan juntos.
                            </p>
                        </div>

                        <div className="pt-6">
                            <Button
                                onClick={handleCreate}
                                disabled={isCreating || !title.trim() || !startDate}
                                className="w-full text-white h-14 bg-gradient-to-r from-[#A89CFF] to-[#E8D4F8] hover:opacity-95 text-[#1E1B4B] font-bold text-lg rounded-xl shadow-lg shadow-[#A89CFF]/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                            >
                                {isCreating ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-5 h-5 border-2 border-[#1E1B4B]/30 border-t-[#1E1B4B] rounded-full animate-spin" />
                                        Creando magia...
                                    </div>
                                ) : (
                                    <p className="color-white">Crear Espacio</p>
                                )}
                            </Button>

                            <button
                                onClick={handleSkip}
                                className="w-full mt-4 py-2 text-sm text-[#9CA3AF] hover:text-[#A89CFF] transition-colors font-medium"
                            >
                                Saltar al Dashboard (Configurar más tarde)
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    if (step === 'invite') {
        return (
            <div className="max-w-xl mx-auto px-6 py-10 animate-fade-in text-center">
                <ProgressBar currentStep={2} totalSteps={3} />

                <div className="bg-white/80 backdrop-blur-md rounded-3xl p-8 shadow-2xl shadow-[#A89CFF]/10 border border-white relative overflow-hidden">
                    <div className="w-24 h-24 rounded-full bg-[#FDFBFF] border-4 border-[#E8D4F8] flex items-center justify-center mx-auto mb-6 relative">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#A89CFF] to-[#E8D4F8] flex items-center justify-center animate-pulse-slow shadow-inner">
                            <Share2 className="w-10 h-10 text-white" />
                        </div>
                        {/* Ripple effect */}
                        <div className="absolute inset-0 rounded-full border-2 border-[#A89CFF]/30 animate-ping opacity-20" style={{ animationDuration: '2s' }}></div>
                        <div className="absolute inset-2 rounded-full border border-[#A89CFF]/50 animate-ping opacity-10" style={{ animationDuration: '2.5s' }}></div>
                    </div>

                    <h2 className="text-2xl font-bold text-[#1E1B4B] mb-2">
                        ¡Espacio Creado!
                    </h2>
                    <p className="text-[#6B7280] mb-8">
                        Comparte este enlace con tu pareja. <br />
                        <span className="text-sm text-[#A89CFF] font-medium animate-pulse inline-flex items-center gap-1 mt-2">
                            <div className="w-2 h-2 bg-[#A89CFF] rounded-full animate-bounce" />
                            Esperando a que se una...
                        </span>
                    </p>

                    {/* Code Display */}
                    <div className="bg-[#F8FAFC] rounded-2xl border-2 border-[#E8D4F8] border-dashed p-6 mb-8 relative group overflow-hidden transition-colors hover:bg-white hover:border-[#A89CFF]">
                        <p className="text-xs text-[#9CA3AF] uppercase tracking-wider mb-3 font-bold">
                            CÓDIGO DE INVITACIÓN
                        </p>
                        <div className="text-3xl font-mono font-black text-[#1E1B4B] tracking-[0.2em] break-all drop-shadow-sm selection:bg-[#A89CFF] selection:text-white">
                            {inviteToken}
                        </div>

                        <div className="flex justify-center gap-3 mt-6">
                            <Button
                                onClick={handleCopy}
                                size="lg"
                                className={`rounded-xl shadow-md border transition-all ${copied ? 'bg-green-50 border-green-200 text-green-600' : 'bg-white hover:bg-gray-50 text-[#1E1B4B] border-gray-100'}`}
                            >
                                {copied ? <Check className="w-5 h-5 mr-2" /> : <Copy className="w-5 h-5 mr-2" />}
                                {copied ? "¡Copiado!" : "Copiar"}
                            </Button>

                            <Button
                                onClick={handleShare}
                                size="lg"
                                className="rounded-xl shadow-lg bg-[#1E1B4B] hover:bg-[#1E1B4B]/90 text-white border border-transparent hover:scale-105 transition-all"
                            >
                                <Share2 className="w-5 h-5 mr-2" />
                                Compartir
                            </Button>
                        </div>
                    </div>

                    <div className="text-xs text-[#9CA3AF] bg-[#F1F5F9] inline-block px-4 py-2 rounded-full">
                        ℹ️ Mantén esta ventana abierta hasta que se unan.
                    </div>
                </div>
            </div>
        )
    }

    if (step === 'success') {
        return (
            <div className="max-w-md mx-auto px-6 py-12 animate-fade-in-up text-center">
                <ProgressBar currentStep={3} totalSteps={3} />

                <div className="bg-white/90 backdrop-blur-xl rounded-3xl p-8 shadow-2xl shadow-[#FF4D6D]/10 border border-white relative overflow-hidden">
                    <div className="relative mb-8 mx-auto w-40 h-40">
                        {/* Confetti / Celebration effect css */}
                        <div className="absolute inset-0 flex items-center justify-center z-10">
                            <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#FF4D6D] to-[#FF1744] flex items-center justify-center animate-bounce shadow-xl shadow-[#FF4D6D]/30">
                                <Heart className="w-14 h-14 text-white fill-current animate-pulse" />
                            </div>
                        </div>

                        {/* Decor */}
                        <div className="absolute top-0 right-0 text-4xl animate-spin duration-1000 origin-center text-[#FFD700]" style={{ animationDuration: '3s' }}>✨</div>
                        <div className="absolute bottom-0 left-0 text-4xl animate-bounce delay-700 text-[#FFD700]" style={{ animationDelay: '0.5s' }}>🎉</div>
                        <div className="absolute top-1/2 left-0 text-xl animate-ping delay-1000 text-[#FF4D6D]" style={{ animationDuration: '2s' }}>❤️</div>
                        <div className="absolute bottom-10 right-0 text-xl animate-ping delay-500 text-[#FF4D6D]" style={{ animationDuration: '1.5s' }}>❤️</div>
                    </div>

                    <h2 className="text-4xl font-black text-[#1E1B4B] mb-4 tracking-tight">
                        ¡Conectados!
                    </h2>
                    <p className="text-[#6B7280] mb-8 text-lg font-medium">
                        Tu pareja se ha unido al espacio. <br />
                        <span className="text-[#FF4D6D]">¡Sigue la magia!</span>
                    </p>

                    <Button
                        onClick={() => window.location.href = '/dashboard'}
                        className="w-full h-16 bg-gradient-to-r from-[#FF4D6D] to-[#FF1744] hover:opacity-95 text-white font-bold text-xl rounded-2xl shadow-xl shadow-[#FF4D6D]/30 transition-all hover:scale-105 active:scale-95"
                    >
                        Ir a Nuestro Espacio 🚀
                    </Button>
                </div>
            </div>
        )
    }

    return null
}
