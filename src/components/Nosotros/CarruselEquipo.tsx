'use client'

import Image from 'next/image'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { cn } from '@/utilities/ui'

export type Integrante = {
  id: string
  nombre: string
  cargo?: string | null
  foto: { url: string; alt: string; posicion?: string }
}

type Props = {
  titulo: string
  integrantes: Integrante[]
}

/**
 * Sección "Equipo" (Figma "Carrusel equipo"): 4 tarjetas a la vista en escritorio y flechas
 * para ver el resto. En celulares también se desliza con el dedo.
 */
export const CarruselEquipo: React.FC<Props> = ({ titulo, integrantes }) => {
  const pista = useRef<HTMLUListElement>(null)
  const [puedeAtras, setPuedeAtras] = useState(false)
  const [puedeAdelante, setPuedeAdelante] = useState(false)

  // Activa o desactiva las flechas según cuánto se puede desplazar
  const revisar = useCallback(() => {
    const el = pista.current
    if (!el) return
    setPuedeAtras(el.scrollLeft > 4)
    setPuedeAdelante(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    revisar()
    const el = pista.current
    el?.addEventListener('scroll', revisar, { passive: true })
    window.addEventListener('resize', revisar)
    return () => {
      el?.removeEventListener('scroll', revisar)
      window.removeEventListener('resize', revisar)
    }
  }, [revisar])

  // Avanza o retrocede una tarjeta
  const mover = (direccion: 1 | -1) => {
    const el = pista.current
    const tarjeta = el?.querySelector('li')
    if (!el || !tarjeta) return
    el.scrollBy({ left: direccion * (tarjeta.getBoundingClientRect().width + 30), behavior: 'smooth' })
  }

  const hayFlechas = puedeAtras || puedeAdelante

  return (
    <section
      aria-labelledby="titulo-equipo"
      aria-roledescription="carrusel"
      className="mx-auto w-full max-w-[1920px] px-5 pt-20 md:px-10 xl:pt-[100px] xl:px-[100px]"
    >
      <div className="flex items-start justify-between gap-6">
        <h2
          className="font-titulo text-[32px] font-bold leading-[1.25] text-muac-negro md:text-[45px] md:leading-[60px]"
          id="titulo-equipo"
        >
          {titulo}
        </h2>
        {hayFlechas && (
          <div className="flex gap-[31px] pt-[11px]">
            {([-1, 1] as const).map((direccion) => (
              <button
                aria-label={direccion === -1 ? 'Ver integrantes anteriores' : 'Ver más integrantes'}
                className="rounded-full transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-azul disabled:cursor-default disabled:opacity-30"
                disabled={direccion === -1 ? !puedeAtras : !puedeAdelante}
                key={direccion}
                onClick={() => mover(direccion)}
                type="button"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt=""
                  aria-hidden="true"
                  className={cn(direccion === -1 && 'rotate-180')}
                  height={44}
                  src="/marca/flecha-carrusel.svg"
                  width={44}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <ul
        className="mt-8 flex snap-x snap-mandatory gap-[30px] overflow-x-auto scroll-smooth [scrollbar-width:none] xl:mt-[56px] [&::-webkit-scrollbar]:hidden"
        ref={pista}
      >
        {integrantes.map((integrante) => (
          <li
            className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-30px)/2)] lg:w-[calc((100%-60px)/3)] xl:w-[calc((100%-90px)/4)]"
            key={integrante.id}
          >
            <article className="h-full rounded-[20px] border border-muac-negro bg-muac-amarillo p-[10px]">
              <div className="relative aspect-[388/300] overflow-hidden rounded-[20px] bg-white">
                <Image
                  alt={integrante.foto.alt}
                  className="object-cover"
                  fill
                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw"
                  src={integrante.foto.url}
                  style={integrante.foto.posicion ? { objectPosition: integrante.foto.posicion } : undefined}
                />
              </div>
              <div className="px-[20px] pb-[30px] pt-[35px]">
                <h3 className="font-titulo text-[21px] font-bold leading-[35px] text-muac-negro md:text-[23px]">
                  {integrante.nombre}
                </h3>
                {integrante.cargo && (
                  <p className="mt-[7px] font-cuerpo text-[18px] font-medium leading-[30px] text-[#4d4d4d] md:text-[20px]">
                    {integrante.cargo}
                  </p>
                )}
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  )
}
