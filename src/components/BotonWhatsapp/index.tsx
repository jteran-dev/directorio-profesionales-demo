'use client'

import React from 'react'

import { registrarEvento } from '@/utilities/analitica'

/**
 * Botón flotante de WhatsApp (abajo a la derecha, en todo el sitio).
 * El número se edita en Panel → Configuración → Ajustes del sitio. Sin número, no se muestra.
 * En móvil se oculta mientras el aviso de cookies está visible y sube si está la barra de reserva del perfil.
 */
export const BotonWhatsapp: React.FC<{ numero?: string | null }> = ({ numero }) => {
  if (!numero) return null

  return (
    <a
      aria-label="Escríbenos por WhatsApp"
      className="fixed bottom-4 right-4 z-30 rounded-full shadow-md transition-[transform,bottom] hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-azul md:bottom-8 md:right-8 xl:bottom-[62px] xl:right-[60px] max-md:[html[data-aviso-cookies=visible]_&]:hidden max-md:[html[data-barra-reserva=visible]_&]:bottom-[90px]"
      href={`https://wa.me/${numero}`}
      onClick={() => registrarEvento('clic_whatsapp')}
      rel="noopener noreferrer"
      target="_blank"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        aria-hidden="true"
        className="h-14 w-14 md:h-20 md:w-20"
        height={80}
        src="/marca/whatsapp.svg"
        width={80}
      />
    </a>
  )
}
