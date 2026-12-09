'use client'

import Image from 'next/image'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { cn } from '@/utilities/ui'

export type FotoPortafolio = {
  id: number
  url: string
  alt: string
  width: number
  height: number
}

type Props = {
  fotos: FotoPortafolio[]
  className?: string
}

const estiloBotonVisor =
  'rounded-full border border-white/40 bg-white/10 px-5 py-2 font-cuerpo text-[18px] font-medium text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

/** Grilla del portafolio (4 columnas en escritorio). Al tocar una foto se abre en grande. */
export const GaleriaPortafolio: React.FC<Props> = ({ fotos, className }) => {
  const visor = useRef<HTMLDialogElement>(null)
  const [actual, setActual] = useState<number | null>(null)

  const abrir = (indice: number) => {
    setActual(indice)
    visor.current?.showModal()
  }

  const cerrar = () => visor.current?.close()

  const mover = useCallback(
    (paso: number) =>
      setActual((indice) => (indice === null ? null : (indice + paso + fotos.length) % fotos.length)),
    [fotos.length],
  )

  // Flechas del teclado para pasar las fotos (Esc ya cierra el visor por defecto)
  useEffect(() => {
    if (actual === null) return
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === 'ArrowLeft') mover(-1)
      if (evento.key === 'ArrowRight') mover(1)
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [actual, mover])

  const foto = actual === null ? null : fotos[actual]

  return (
    <>
      <ul className={cn('grid grid-cols-2 gap-[15px] md:grid-cols-3 md:gap-[30px] lg:grid-cols-4', className)}>
        {fotos.map((item, indice) => (
          <li key={item.id}>
            <button
              aria-label={`Ver foto ${indice + 1} de ${fotos.length} en grande`}
              className="group relative block aspect-square w-full overflow-hidden rounded-[20px] border-[3px] border-muac-verde bg-[#d9d9d9] md:border-[5px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-muac-azul"
              onClick={() => abrir(indice)}
              type="button"
            >
              <Image
                alt={item.alt}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                src={item.url}
              />
            </button>
          </li>
        ))}
      </ul>

      {/* Visor a pantalla completa. Se cierra con Esc, con "Cerrar" o tocando fuera de la foto. */}
      <dialog
        aria-label="Portafolio"
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-muac-negro/90"
        onClose={() => setActual(null)}
        ref={visor}
      >
        {foto && (
          <div
            className="flex h-full w-full flex-col items-center justify-center gap-5 p-4 md:p-8"
            onClick={(evento) => {
              if (evento.target === evento.currentTarget) cerrar()
            }}
          >
            <div className="flex w-full max-w-[90vw] items-center justify-between gap-4">
              <p aria-live="polite" className="font-cuerpo text-[18px] text-white/80">
                {actual! + 1} de {fotos.length}
              </p>
              <button className={estiloBotonVisor} onClick={cerrar} type="button">
                Cerrar
              </button>
            </div>

            <Image
              alt={foto.alt}
              className="h-auto max-h-[75dvh] w-auto max-w-[90vw] rounded-[20px] object-contain"
              height={foto.height}
              sizes="90vw"
              src={foto.url}
              width={foto.width}
            />

            {fotos.length > 1 && (
              <div className="flex gap-4">
                <button className={estiloBotonVisor} onClick={() => mover(-1)} type="button">
                  Anterior
                </button>
                <button className={estiloBotonVisor} onClick={() => mover(1)} type="button">
                  Siguiente
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  )
}
