import Image from 'next/image'
import React from 'react'

import { BotonFlecha } from '@/components/BotonFlecha'
import { rutas } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

import type { ContenidoInicio } from './contenido'

/**
 * Banner "Reserva sin preocupaciones" (Figma "Una experiencia a tu altura", foto con degradado).
 * Textos y foto editables en el panel (Inicio → Banner de reserva).
 */
export const BannerReserva: React.FC<{ contenido: ContenidoInicio['reserva'] }> = ({
  contenido: c,
}) => (
  <section className="relative isolate mx-[10px] mt-5 flex min-h-[560px] items-end overflow-hidden rounded-[20px] md:mx-5 xl:h-[750px]">
    <Image
      alt={c.foto ? c.foto.alt : 'Maquilladora aplicando sombras con una brocha'}
      className={cn('-z-10 object-cover', !c.foto && 'object-[50%_23%]')}
      fill
      sizes="100vw"
      src={c.foto?.url ?? '/marca/inicio-reserva.webp'}
      style={c.foto?.posicion ? { objectPosition: c.foto.posicion } : undefined}
    />
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 -z-10 h-[77%] bg-gradient-to-b from-[rgba(102,102,102,0)] to-[#3a3532]"
    />

    <div className="mx-auto grid w-full max-w-[1720px] grid-cols-[minmax(0,1fr)] gap-8 px-5 pb-12 md:px-[30px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-12 xl:grid-cols-[minmax(0,725fr)_minmax(0,782fr)] xl:gap-[213px] xl:pb-[111px] xl:px-0">
      <h2 className="break-words font-titulo text-[36px] font-bold leading-[1.1] text-muac-amarillo sm:text-[44px] md:text-[70px] lg:text-[54px] xl:text-[90px] xl:leading-[110px]">
        {c.titulo}
      </h2>
      <div className="xl:pb-[9px]">
        <p className="whitespace-pre-line font-cuerpo text-[18px] leading-[1.6] text-white md:text-[22px] xl:text-[25px] xl:leading-[35px]">
          {c.bajada}
        </p>
        <BotonFlecha className="mt-8 xl:mt-[49px]" href={rutas.profesionales} variante="vidrioPoppins">
          {c.textoBoton}
        </BotonFlecha>
      </div>
    </div>
  </section>
)
