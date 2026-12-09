import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { urlDirectorio } from '@/utilities/filtrosDirectorio'
import { rutas } from '@/utilities/rutas'

import type { ContenidoInicio } from './contenido'

/** Fotos del Figma ("Tipos de servicios"), en el orden de las tarjetas; se usan si no se elige otra en el panel */
const fotosDiseno = [
  { src: '/marca/tipo-editorial.webp', alt: 'Maquillaje para una sesión de fotos' },
  { src: '/marca/tipo-novias.webp', alt: 'Maquilladora preparando a una madrina' },
  { src: '/marca/tipo-social.webp', alt: 'Maquillaje para una invitada a un evento' },
]

/**
 * Cada tarjeta lleva al directorio filtrado por su tipo de evento (si el tipo ya no existe, al
 * directorio completo). Textos, fotos y tipos editables en el panel (Inicio → Tipos de servicio).
 */
export const TiposDeServicio: React.FC<{
  slugsExistentes: string[]
  contenido: ContenidoInicio['tiposDeServicio']
}> = ({ slugsExistentes, contenido: c }) => (
  <section
    aria-labelledby="titulo-tipos"
    className="mx-auto w-full max-w-[1920px] px-5 pb-20 pt-16 md:px-10 xl:pb-[150px] xl:pt-[133px] xl:px-[100px]"
  >
    <h2
      className="font-titulo text-[32px] font-bold leading-[1.25] text-muac-negro md:text-[45px] md:leading-[60px]"
      id="titulo-tipos"
    >
      {c.titulo}
    </h2>

    <ul className="mt-8 grid gap-[30px] md:grid-cols-3 xl:mt-[56px]">
      {c.tarjetas.map((tarjeta, i) => (
        <li key={i}>
          <Link
            className="group relative block aspect-[553/600] overflow-hidden md:aspect-[3/4] lg:aspect-[553/600] rounded-[20px] border-[5px] border-muac-azul bg-[#ece4d7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-muac-azul"
            href={
              slugsExistentes.includes(tarjeta.tipo)
                ? urlDirectorio({ tipo: [tarjeta.tipo] })
                : rutas.profesionales
            }
          >
            <Image
              alt={tarjeta.foto ? tarjeta.foto.alt : fotosDiseno[i].alt}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              fill
              sizes="(min-width: 768px) 33vw, 100vw"
              src={tarjeta.foto?.url ?? fotosDiseno[i].src}
              style={tarjeta.foto?.posicion ? { objectPosition: tarjeta.foto.posicion } : undefined}
            />
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[48.67%] bg-gradient-to-b from-[rgba(58,53,50,0)] to-[#666]"
            />
            <span className="absolute inset-x-[30px] bottom-[30px] font-titulo text-[24px] font-bold leading-[35px] text-white md:inset-x-[18px] md:bottom-[20px] md:text-[20px] md:leading-[26px] lg:inset-x-[30px] lg:bottom-[30px] lg:text-[26px] lg:leading-[35px] xl:inset-x-[45px] xl:bottom-[45px] xl:text-[30px]">
              {tarjeta.texto}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
)
