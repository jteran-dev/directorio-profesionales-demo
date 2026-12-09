'use client'

import { useRouter } from 'next/navigation'
import React, { createContext, useCallback, useContext, useMemo, useTransition } from 'react'

import { cn } from '@/utilities/ui'

type ContextoDirectorio = {
  /** Cambia la URL del directorio sin mover el scroll. `antes` corre dentro de la transición (para estados optimistas). */
  navegar: (url: string, antes?: () => void) => void
  /** true mientras se cargan los nuevos resultados */
  cargando: boolean
}

const Contexto = createContext<ContextoDirectorio>({ navegar: () => {}, cargando: false })

export const useDirectorio = () => useContext(Contexto)

/** Comparte una sola transición entre los filtros, el orden y la zona de resultados. */
export const DirectorioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter()
  const [cargando, startTransition] = useTransition()

  const navegar = useCallback(
    (url: string, antes?: () => void) => {
      startTransition(() => {
        antes?.()
        router.push(url, { scroll: false })
      })
    },
    [router],
  )

  const valor = useMemo(() => ({ navegar, cargando }), [navegar, cargando])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

/** Envuelve los resultados y los atenúa mientras llegan los nuevos. */
export const ZonaResultados: React.FC<{ children: React.ReactNode; className?: string; id?: string }> = ({
  children,
  className,
  id,
}) => {
  const { cargando } = useDirectorio()

  return (
    <section
      aria-busy={cargando}
      aria-label="Resultados"
      className={cn('transition-opacity duration-200', cargando && 'opacity-50', className)}
      id={id}
    >
      {children}
    </section>
  )
}
