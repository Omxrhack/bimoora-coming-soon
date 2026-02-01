/**
 * Configuración centralizada de SEO para Bimoora
 * Importar en páginas para mantener consistencia
 */

export const siteConfig = {
  name: 'Bimoora',
  tagline: 'Donde el amor deja memoria',
  url: 'https://www.bimoora.com',
  description: 'App para parejas: un espacio privado para dos con notas de amor, recuerdos compartidos y un diario inteligente que cuida tu conexión cada día.',
  defaultImage: '/bimooralogo-sinfondo.png',
  locale: 'es_MX',
  language: 'es',
  themeColor: '#A89CFF',
  email: 'soporte@bimoora.com',
  
  social: {
    twitter: '@bimoora',
    facebook: 'bimoora',
    instagram: 'bimoora',
    tiktok: '@bimoora'
  }
};

// Keywords organizadas por página/sección
export const keywords = {
  home: 'app para parejas, diario de pareja, notas de amor, recuerdos de pareja, app de relación, diario inteligente, espacio privado parejas, Bimoora, app novios',
  features: 'funciones app parejas, calendario compartido pareja, chat privado parejas, diario de pareja, notas románticas',
  distance: 'app parejas distancia, relación larga distancia, parejas a distancia, mantener relación distancia',
  privacy: 'privacidad app parejas, datos seguros, encriptación parejas',
  blog: 'consejos para parejas, mejorar relación, comunicación pareja, actividades parejas'
};

// Títulos optimizados por página
export const titles = {
  home: 'Bimoora — Donde el amor deja memoria | App para Parejas',
  features: 'Funciones de Bimoora | Todo para Tu Relación',
  distance: 'App para Parejas a Distancia | Bimoora',
  privacy: 'Política de Privacidad | Bimoora',
  terms: 'Términos y Condiciones | Bimoora',
  blog: 'Blog de Amor y Relaciones | Bimoora',
  auth: {
    login: 'Iniciar Sesión | Bimoora',
    register: 'Crear Cuenta | Bimoora',
    verify: 'Verificar Código | Bimoora'
  }
};

// Meta descriptions optimizadas
export const descriptions = {
  home: 'Bimoora: un espacio privado para dos. App para parejas con notas, recuerdos y diario inteligente que cuida tu conexión cada día. Descubre donde el amor deja memoria.',
  features: 'Conoce todas las funciones de Bimoora: calendario compartido, chat privado, notas de amor, retos de pareja y más herramientas para fortalecer tu relación.',
  distance: 'Mantén tu relación a distancia más fuerte que nunca. Bimoora te ofrece herramientas exclusivas para parejas separadas geográficamente.',
  privacy: 'Tu privacidad es nuestra prioridad. Conoce cómo Bimoora protege tus datos y mantiene segura la información de tu relación.',
  terms: 'Términos y condiciones de uso de Bimoora, la app para parejas.',
  blog: 'Consejos, ideas y recursos para fortalecer tu relación de pareja. Artículos sobre comunicación, actividades y mucho más.'
};

// FAQs reutilizables para Schema
export const commonFAQs = [
  {
    question: "¿Qué es Bimoora?",
    answer: "Bimoora es una app para parejas diseñada para fortalecer tu relación. Es un espacio privado para dos donde pueden guardar notas de amor, recuerdos especiales y llevar un diario inteligente que cuida su conexión cada día."
  },
  {
    question: "¿Es gratis la app Bimoora?",
    answer: "Sí, Bimoora es completamente gratis para descargar y usar. Todas las funciones principales están disponibles sin costo."
  },
  {
    question: "¿Bimoora funciona para parejas a distancia?",
    answer: "¡Absolutamente! Bimoora tiene funciones específicas para parejas a distancia, incluyendo notificaciones de 'pensando en ti', calendario compartido y herramientas de comunicación que acortan la distancia."
  },
  {
    question: "¿Mi información está segura en Bimoora?",
    answer: "Tu privacidad es nuestra prioridad. Usamos encriptación de alto nivel para proteger todas tus notas, fotos y conversaciones. Nunca compartimos tus datos personales con terceros."
  },
  {
    question: "¿Qué puedo hacer en Bimoora?",
    answer: "En Bimoora puedes: escribir notas de amor, guardar recuerdos y fotos especiales, llevar un diario de pareja, usar el calendario compartido, enviar 'toques' de cariño, y mucho más."
  },
  {
    question: "¿Está disponible para iPhone y Android?",
    answer: "Bimoora está disponible como aplicación web progresiva (PWA) que funciona en cualquier dispositivo. Próximamente estará disponible en App Store y Google Play."
  }
];

// Páginas que no deben indexarse
export const noIndexPages = [
  '/dashboard',
  '/espacio',
  '/onboarding',
  '/auth/callback',
  '/api'
];
