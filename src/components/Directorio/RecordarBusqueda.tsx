'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'

import { guardarBusqueda } from '@/utilities/ultimaBusqueda'

/** Guarda la búsqueda actual del directorio cada vez que cambian los filtros, el orden o la página. */
export const RecordarBusqueda = () => {
  const pathname = usePathname()
  const parametros = useSearchParams()

  useEffect(() => {
    guardarBusqueda(window.location.pathname + window.location.search)
  }, [pathname, parametros])

  return null
}
