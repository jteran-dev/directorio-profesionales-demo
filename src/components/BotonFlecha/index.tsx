import Link from 'next/link'
import React from 'react'

import { cn } from '@/utilities/ui'

type Variante = 'contorno' | 'blanco' | 'vidrio' | 'vidrioPoppins' | 'contornoBlanco'

type Props = {
  href: string
  children: React.ReactNode
  /**
   * contorno: borde azul suave y texto azul sobre fondo claro (botón "Agenda tu hora" del header)
   * blanco: fondo blanco y texto negro en Inconsolata (botón "Postula aquí" del pie de página)
   * vidrio: transparente con desenfoque sobre una foto (botón "Agenda tu hora" del hero del Home)
   * vidrioPoppins: igual, con texto en Poppins (botón del banner "Reserva sin preocupaciones")
   * contornoBlanco: borde blanco y texto blanco (botón "Explorar todas" de Profesionales destacadas)
   */
  variante?: Variante
  className?: string
  /** Abre en otra pestaña (para enlaces externos, ej: la tienda) */
  externo?: boolean
}

/** Círculo con flecha de cada variante (íconos del Figma "Group 5") */
const flechas: Record<Variante, string> = {
  contorno: '/marca/flecha-circulo.svg',
  blanco: '/marca/flecha-circulo.svg',
  vidrio: '/marca/flecha-circulo-clara.svg',
  vidrioPoppins: '/marca/flecha-circulo-blanca.svg',
  contornoBlanco: '/marca/flecha-circulo-blanca.svg',
}

const estilos: Record<Variante, string> = {
  contorno:
    'gap-5 border-muac-azul/50 bg-[rgba(225,225,225,0.01)] pl-[30px] font-titulo text-[20px] text-muac-azul hover:bg-muac-azul/5 xl:text-[21px]',
  blanco:
    'gap-[25px] border-white/30 bg-white pl-[35px] font-cuerpo text-[20px] font-medium text-muac-negro backdrop-blur-[20px] hover:bg-white/90 md:text-[24px]',
  vidrio:
    'gap-[25px] border-[rgba(240,240,240,0.3)] bg-[rgba(240,240,240,0.1)] pl-[35px] font-cuerpo text-[20px] font-medium text-[#f0f0f0] backdrop-blur-[20px] hover:bg-[rgba(240,240,240,0.2)] md:text-[24px]',
  vidrioPoppins:
    'gap-[25px] border-white/30 bg-white/10 pl-[35px] font-poppins text-[18px] font-medium text-white backdrop-blur-[20px] hover:bg-white/20 md:text-[20px]',
  contornoBlanco:
    'gap-5 border-white bg-[rgba(225,225,225,0.01)] pl-[30px] font-titulo text-[18px] text-white hover:bg-white/10 md:text-[20px]',
}

/** Botón píldora con el círculo y la flecha del Figma ("Botón Agenda tu hora 2", "Botón Ver catálogo"). */
export const BotonFlecha: React.FC<Props> = ({
  href,
  children,
  variante = 'contorno',
  className,
  externo,
}) => {
  const clases = cn(
    'inline-flex h-[56px] shrink-0 items-center justify-center rounded-full border py-[5px] pr-[10px] leading-[normal] transition-colors whitespace-nowrap',
    estilos[variante],
    className,
  )

  const contenido = (
    <>
      <span>{children}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" aria-hidden="true" height={42} src={flechas[variante]} width={42} />
    </>
  )

  if (externo) {
    return (
      <a className={clases} href={href} rel="noopener noreferrer" target="_blank">
        {contenido}
      </a>
    )
  }

  return (
    <Link className={clases} href={href}>
      {contenido}
    </Link>
  )
}
