'use client'

import Link from 'next/link'
import React, { useEffect, useState } from 'react'

import { registrarEvento } from '@/utilities/analitica'
import { cn } from '@/utilities/ui'

export type EnlaceReserva = {
  href: string
  texto: string
  /** Reserva dentro del sitio */
  interno?: boolean
  /** Correo de contacto (sin WhatsApp configurado) */
  correo?: boolean
}

type Props = {
  reserva: EnlaceReserva
  className?: string
  id?: string
}

/** Botón principal del perfil: reserva dentro del sitio, agenda de Reservo, WhatsApp o correo */
export const BotonReserva: React.FC<Props> = ({ reserva, className, id }) => {
  if (reserva.interno) {
    return (
      <Link className={className} href={reserva.href} id={id}>
        {reserva.texto}
      </Link>
    )
  }
  if (reserva.correo) {
    return (
      <a className={className} href={reserva.href} id={id}>
        {reserva.texto}
      </a>
    )
  }
  const esWhatsapp = reserva.href.startsWith('https://wa.me/')
  return (
    <a
      className={className}
      href={reserva.href}
      id={id}
      onClick={esWhatsapp ? () => registrarEvento('clic_whatsapp', { origen: 'perfil' }) : undefined}
      rel="noopener noreferrer"
      target="_blank"
    >
      {reserva.texto}
      <span className="sr-only"> (se abre en otra pestaña)</span>
    </a>
  )
}

const estiloBarra =
  'inline-flex h-[50px] w-full items-center justify-center rounded-full border border-[rgba(58,53,50,0.5)] bg-muac-azul px-[20px] font-cuerpo text-[19px] font-semibold text-white'

/**
 * Celular (wireframe del perfil, nota 4): cuando el botón principal sale de la pantalla, queda una
 * barra fija abajo con el mismo botón. Se oculta al llegar al pie de página. Mientras está visible,
 * el botón flotante de WhatsApp sube para no taparla.
 */
export const BarraReservaMovil: React.FC<{ reserva: EnlaceReserva }> = ({ reserva }) => {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const boton = document.getElementById('boton-reserva')
    const pie = document.querySelector('footer')
    if (!boton || !('IntersectionObserver' in window)) return

    let botonFuera = false
    let pieVisible = false
    const actualizar = () => setVisible(botonFuera && !pieVisible)

    const observador = new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        if (entrada.target === boton) {
          // Solo cuenta cuando el botón quedó arriba (ya se pasó), no cuando aún no se llega a él
          botonFuera = !entrada.isIntersecting && entrada.boundingClientRect.top < 0
        } else {
          pieVisible = entrada.isIntersecting
        }
      }
      actualizar()
    })
    observador.observe(boton)
    if (pie) observador.observe(pie)
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.barraReserva = visible ? 'visible' : 'oculta'
    return () => {
      delete document.documentElement.dataset.barraReserva
    }
  }, [visible])

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t border-muac-negro/10 bg-[#fcfcfc]/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-200 md:hidden',
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-full',
      )}
      inert={!visible}
    >
      <BotonReserva className={estiloBarra} reserva={reserva} />
    </div>
  )
}
