import Image from 'next/image'
import React from 'react'

import { BotonFlecha } from '@/components/BotonFlecha'
import { TarjetaProfesional, type DatosTarjeta } from '@/components/Directorio/TarjetaProfesional'
import { Divisor } from '@/components/Divisor'
import { rutas } from '@/utilities/rutas'

import type { ContenidoInicio } from './contenido'

/**
 * "Profesionales destacadas" (Figma: recuadro verde con textura). Muestra 4 profesionales:
 * primero las marcadas como Destacada en el panel y, si faltan, las siguientes por nombre.
 * En celular es un carrusel horizontal (wireframe del Home, nota 8).
 * Título y botón editables en el panel (Inicio → Profesionales destacadas).
 */
export const Destacadas: React.FC<{
  profesionales: DatosTarjeta[]
  contenido: ContenidoInicio['destacadas']
}> = ({ profesionales, contenido: c }) => {
  if (profesionales.length === 0) return null

  return (
    <section
      aria-labelledby="titulo-destacadas"
      className="relative isolate mx-[10px] overflow-hidden rounded-[20px] bg-muac-verde md:mx-5"
    >
      <Image
        alt=""
        aria-hidden="true"
        className="pointer-events-none -z-10 object-cover mix-blend-soft-light"
        fill
        sizes="100vw"
        src="/marca/textura-pie.webp"
      />

      <div className="mx-auto w-full max-w-[1720px] px-5 pb-16 pt-14 md:px-[30px] xl:pb-[130px] xl:pt-[108px] xl:px-0">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <h2
            className="font-titulo text-[32px] font-bold leading-[1.25] text-white md:text-[45px] md:leading-[60px]"
            id="titulo-destacadas"
          >
            {c.titulo}
          </h2>
          <BotonFlecha href={rutas.profesionales} variante="contornoBlanco">
            {c.textoBoton}
          </BotonFlecha>
        </div>
        <Divisor claseLinea="bg-white/40" claseTramo="w-[292px] bg-white" className="mt-8" />

        <ul
          aria-label="Profesionales destacadas"
          className="-mx-5 mt-10 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-[30px] sm:overflow-visible sm:px-0 sm:pb-0 xl:mt-[70px] xl:grid-cols-4 [&::-webkit-scrollbar]:hidden"
        >
          {profesionales.map((profesional) => (
            <li className="flex w-[82%] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none" key={profesional.id}>
              <TarjetaProfesional
                profesional={profesional}
                sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 82vw"
                variante="destacada"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
