"use client"

import { useState, useEffect } from "react"
import { Menu, X } from "lucide-react"
import AuthNavbar from "@/components/auth/AuthNavbar"

const navLinks = [
  { href: "#inicio", label: "Inicio" },
  { href: "#concepto", label: "Concepto" },
  { href: "#funciones", label: "Funciones" },
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#seguridad", label: "Seguridad" },
  { href: "#faq", label: "FAQ" },
]

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('#')) {
      e.preventDefault()
      const element = document.querySelector(href)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
      }
      setIsOpen(false)
    }
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-in-out ${isScrolled
        ? "bg-white/70 backdrop-blur-xl border-b border-white/40 shadow-[0_4px_30px_rgba(0,0,0,0.03)]"
        : "bg-transparent py-4"
        }`}
    >
      <nav className="container mx-auto px-6 lg:px-12">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <a
            href="/"
            className="flex items-center gap-3 group"
          >
            <div className="relative w-8 h-8 flex items-center justify-center">
              <div className="absolute inset-0 bg-[#A89CFF] blur-lg opacity-20 group-hover:opacity-40 transition-opacity rounded-full"></div>

              {/* Replace emoji with actual logo img if available in context, keeping generic for now or assuming context handles it. 
                  Actually, looking at previous file, it didn't have the img imported here, but the dashboard did. 
                  I'll stick to text styling to be safe or just use the text as requested. 
                  Wait, previous file had: <span className="bg-gradient-to-r...">Bimoora</span>
              */}
            </div>
            <span className="font-serif font-bold text-2xl text-[#1E1B4B] tracking-tight">
              Bimoora
            </span>
          </a>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1 bg-white/40 backdrop-blur-md px-2 py-1.5 rounded-full border border-white/40 shadow-sm">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="px-5 py-2 text-sm font-medium text-[#6B7280] hover:text-[#1E1B4B] hover:bg-white transition-all rounded-full hover:shadow-sm"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop Auth */}
          <div className="hidden lg:flex items-center gap-3">
            <AuthNavbar />
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2.5 text-[#1E1B4B] hover:bg-white/50 rounded-xl transition-all border border-transparent hover:border-white/50"
              aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div
        className={`lg:hidden absolute top-full left-0 right-0 bg-white/95 backdrop-blur-xl border-b border-white/50 shadow-xl transition-all duration-500 overflow-hidden ${isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
          }`}
      >
        <div className="container mx-auto px-6 py-6 flex flex-col gap-6">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className="px-4 py-3 text-lg font-medium text-[#6B7280] hover:text-[#1E1B4B] hover:bg-[#F3F0FF] rounded-2xl transition-colors flex items-center justify-between group"
              >
                {link.label}
                <span className="text-[#A89CFF] opacity-0 group-hover:opacity-100 transition-opacity">→</span>
              </a>
            ))}
          </nav>
          <div className="pt-6 border-t border-gray-100">
            <AuthNavbar className="w-full justify-center flex-col sm:flex-row" />
          </div>
        </div>
      </div>
    </header >
  )
}
