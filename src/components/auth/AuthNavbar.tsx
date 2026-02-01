"use client"

import React, { useEffect, useState } from "react"
import { User } from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { User as UserType } from "@/models/types/user"

interface AuthNavbarProps {
  className?: string
}

export default function AuthNavbar({ className = "" }: AuthNavbarProps) {
  const [user, setUser] = useState<UserType | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Verificar si hay sesión activa
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name,
            avatar_url: session.user.user_metadata?.avatar_url,
            created_at: session.user.created_at,
            updated_at: session.user.updated_at || session.user.created_at
          })
        }
      } catch (error) {
        console.error('Error checking session:', error)
      } finally {
        setIsLoading(false)
      }
    }

    checkSession()

    // Escuchar cambios en la autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          full_name: session.user.user_metadata?.full_name || session.user.user_metadata?.name,
          avatar_url: session.user.user_metadata?.avatar_url,
          created_at: session.user.created_at,
          updated_at: session.user.updated_at || session.user.created_at
        })
      } else {
        setUser(null)
      }
      setIsLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  // Mostrar skeleton mientras carga
  if (isLoading) {
    return (
      <div className={`flex items-center gap-2 md:gap-3 ${className}`}>
        <div className="w-20 h-9 bg-[#E8D4F8]/30 rounded-lg animate-pulse" />
        <div className="w-24 h-10 bg-[#E8D4F8]/30 rounded-xl animate-pulse" />
      </div>
    )
  }

  // Si el usuario está autenticado, mostrar icono de perfil
  if (user) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <a
          href="/dashboard"
          className="flex items-center gap-3 pl-2 pr-4 py-1.5 text-sm md:text-base font-medium text-[#1E1B4B] bg-white border border-gray-100 rounded-full shadow-sm hover:shadow-md hover:border-[#A89CFF]/30 transition-all group"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#A89CFF] to-[#7C66DC] flex items-center justify-center text-white text-xs font-bold shadow-inner">
            {user.full_name?.charAt(0).toUpperCase() || <User className="w-4 h-4" />}
          </div>
          <span className="hidden sm:inline font-semibold tracking-tight text-[#1E1B4B]">
            {user.full_name?.split(' ')[0] || 'Mi Perfil'}
          </span>
          <span className="sm:hidden font-semibold">Perfil</span>
        </a>
      </div>
    )
  }

  // Si no está autenticado, mostrar botones de login/registro
  return (
    <div className={`flex items-center gap-3 md:gap-4 ${className}`}>

      <a
        href="/auth/crear-cuenta"
        className="px-6 py-2.5 text-sm md:text-base font-semibold text-white bg-[#1E1B4B] rounded-full shadow-lg shadow-[#1E1B4B]/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
      >
        Empezar gratis
      </a>
    </div>
  )
}
