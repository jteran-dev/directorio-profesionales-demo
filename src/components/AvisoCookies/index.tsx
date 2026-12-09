'use client'

import Link from 'next/link'
import Script from 'next/script'
import React, { useEffect, useState } from 'react'

import { rutas } from '@/utilities/rutas'

const CLAVE = 'muac-consentimiento-cookies'
type Decision = 'aceptadas' | 'rechazadas'

const leerDecision = (): Decision | null => {
  try {
    const valor = window.localStorage.getItem(CLAVE)
    return valor === 'aceptadas' || valor === 'rechazadas' ? valor : null
  } catch {
    return null
  }
}

/**
 * Aviso de cookies con consentimiento. Google Analytics 4 se carga SOLO si la
 * persona acepta. La decisión se recuerda en este navegador.
 * El ID de GA4 se configura en la variable de entorno NEXT_PUBLIC_GA_ID.
 */
export const AvisoCookies: React.FC<{ idGoogleAnalytics?: string }> = ({ idGoogleAnalytics }) => {
  // undefined = todavía leyendo; null = sin decisión (mostrar aviso)
  const [decision, setDecision] = useState<Decision | null | undefined>(undefined)

  useEffect(() => {
    setDecision(leerDecision())
  }, [])

  const idValido = idGoogleAnalytics && /^G-[A-Z0-9]+$/.test(idGoogleAnalytics) ? idGoogleAnalytics : null
  // Sin Google Analytics configurado no hay cookies que aceptar: el aviso no se muestra
  const mostrarAviso = decision === null && Boolean(idValido)

  // Permite que otros elementos (ej: botón de WhatsApp en móvil) se acomoden al aviso
  useEffect(() => {
    document.documentElement.dataset.avisoCookies = mostrarAviso ? 'visible' : 'oculto'
  }, [mostrarAviso])

  const guardar = (valor: Decision) => {
    try {
      window.localStorage.setItem(CLAVE, valor)
    } catch {
      // Si el navegador bloquea el almacenamiento, la decisión vale solo para esta visita
    }
    setDecision(valor)
  }

  return (
    <>
      {decision === 'aceptadas' && idValido && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${idValido}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${idValido}');`}
          </Script>
        </>
      )}

      {mostrarAviso && (
        <div
          aria-label="Aviso de cookies"
          aria-live="polite"
          className="fixed inset-x-3 bottom-3 z-50 rounded-[20px] border border-muac-negro/10 bg-white p-5 shadow-xl md:bottom-6 md:left-6 md:right-auto md:max-w-[460px]"
          role="region"
        >
          <p className="font-cuerpo text-[15px] leading-6 text-muac-negro md:text-[16px]">
            Usamos cookies de Google Analytics para entender cómo se usa el sitio y mejorarlo. Solo se
            activan si las aceptas. Más información en la{' '}
            <Link className="underline" href={rutas.politicaDePrivacidad}>
              Política de privacidad
            </Link>
            .
          </p>
          <div className="mt-4 flex gap-3">
            <button
              className="h-11 flex-1 rounded-full bg-muac-azul px-5 font-titulo text-[16px] text-white transition-colors hover:bg-muac-azul/90"
              onClick={() => guardar('aceptadas')}
              type="button"
            >
              Aceptar
            </button>
            <button
              className="h-11 flex-1 rounded-full border border-muac-negro/30 px-5 font-titulo text-[16px] text-muac-negro transition-colors hover:bg-muac-negro/5"
              onClick={() => guardar('rechazadas')}
              type="button"
            >
              Rechazar
            </button>
          </div>
        </div>
      )}
    </>
  )
}
