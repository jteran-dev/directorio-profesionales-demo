'use client'

import Link from 'next/link'
import React, { useEffect, useState } from 'react'

import { DIRECTORIO, leerBusqueda } from '@/utilities/ultimaBusqueda'

/** "Volver a resultados": regresa a la última búsqueda del directorio, con sus filtros. */
export const VolverAResultados: React.FC = () => {
  const [href, setHref] = useState<string>(DIRECTORIO)

  useEffect(() => {
    const ultima = leerBusqueda()
    if (ultima) setHref(ultima)
  }, [])

  return (
    <Link
      className="flex w-fit items-center gap-[15px] font-cuerpo text-[18px] font-medium leading-[22px] text-[#4d4d4d] transition-colors hover:text-muac-negro md:text-[21px]"
      href={href}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" aria-hidden="true" className="rotate-180" height={16} src="/marca/flecha-volver.svg" width={10} />
      Volver a resultados
    </Link>
  )
}
