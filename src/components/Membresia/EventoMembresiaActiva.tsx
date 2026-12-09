'use client'

import { useEffect } from 'react'

import { registrarEvento } from '@/utilities/analitica'

/**
 * GA4: evento "pago_membresia" cuando la profesional vuelve de Mercado Pago con la suscripción
 * activa. Se envía una sola vez por suscripción en este navegador (aunque recargue la página).
 */
export const EventoMembresiaActiva: React.FC<{ suscripcion: string; plan: string | null }> = ({ suscripcion, plan }) => {
  useEffect(() => {
    const clave = `muac-membresia-${suscripcion}`
    try {
      if (window.sessionStorage.getItem(clave)) return
      window.sessionStorage.setItem(clave, '1')
    } catch {
      // Sin almacenamiento disponible: se envía igual
    }
    registrarEvento('pago_membresia', { plan: plan ?? undefined })
  }, [suscripcion, plan])

  return null
}
