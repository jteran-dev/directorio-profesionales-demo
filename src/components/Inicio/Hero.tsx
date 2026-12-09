import Image from 'next/image'
import React from 'react'

import { BotonFlecha } from '@/components/BotonFlecha'
import { rutas } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

import type { ContenidoInicio } from './contenido'

/**
 * Portada del Home (Figma "Sección principal"). La foto ya trae el beso rosado en la posición
 * del Figma, así se carga una sola imagen optimizada (importante para la velocidad en celulares).
 * Alto: lo que queda de pantalla bajo el header, entre 560 y 979px (979 = alto del Figma).
 * Textos y foto editables en el panel (Inicio → Portada).
 */
export const Hero: React.FC<{ contenido: ContenidoInicio['portada'] }> = ({ contenido: c }) => (
  <section className="relative isolate flex items-center overflow-hidden bg-muac-negro text-white [height:clamp(560px,calc(100svh-72px),979px)] xl:[height:clamp(600px,calc(100svh-100px),979px)]">
    <Image
      alt={c.foto ? c.foto.alt : 'Maquilladora y peinadora preparando a una clienta'}
      className={cn('-z-10 object-cover', !c.foto && 'object-[58%_50%] md:object-center')}
      fill
      priority
      sizes="100vw"
      src={c.foto?.url ?? '/marca/inicio-hero.webp'}
      style={c.foto?.posicion ? { objectPosition: c.foto.posicion } : undefined}
    />
    {/* Degradado del Figma ("Rectangle 144") para que el texto se lea sobre la foto */}
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-[linear-gradient(-74.5deg,rgba(255,255,255,0)_27.146%,rgba(145,145,145,0.25)_50.967%,rgba(35,35,35,0.4)_69.752%)]"
    />
    {/* En celulares el texto queda sobre la parte clara de la foto: se oscurece un poco más */}
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-gradient-to-t from-muac-negro/75 via-muac-negro/40 to-muac-negro/10 md:hidden"
    />

    <div className="mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:pt-[92px] xl:px-[100px]">
      <h1 className="max-w-[765px] font-titulo text-[44px] font-bold leading-[1.1] md:text-[70px] xl:text-[90px] xl:leading-[110px]">
        {c.titulo}
      </h1>
      <p className="mt-6 max-w-[723px] whitespace-pre-line font-cuerpo text-[18px] leading-[1.6] md:text-[22px] xl:mt-[42px] xl:text-[25px] xl:leading-[40px]">
        {c.bajada}
      </p>
      <BotonFlecha className="mt-8 xl:mt-[65px]" href={rutas.profesionales} variante="vidrio">
        {c.textoBoton}
      </BotonFlecha>
    </div>
  </section>
)
