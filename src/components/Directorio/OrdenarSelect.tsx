'use client'

import React, { useId, useOptimistic } from 'react'

import { ORDENES, urlDirectorio, type Filtros, type Orden } from '@/utilities/filtrosDirectorio'

import { useDirectorio } from './Contexto'

/** Selector "Ordenar" del directorio. Mantiene los filtros y vuelve a la página 1. */
export const OrdenarSelect: React.FC<{ filtros: Filtros }> = ({ filtros }) => {
  const { navegar } = useDirectorio()
  const [orden, setOrden] = useOptimistic(filtros.orden)
  const id = useId()

  return (
    <div className="flex items-center gap-[25px]">
      <label className="font-titulo text-[17px] font-bold text-muac-negro" htmlFor={id}>
        Ordenar
      </label>
      <div className="relative">
        <select
          className="h-[45px] w-[200px] cursor-pointer appearance-none rounded-full border border-muac-negro bg-white pl-[20px] pr-[40px] font-cuerpo text-[20px] font-medium text-muac-negro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-azul"
          id={id}
          onChange={(evento) => {
            const nuevo = evento.target.value as Orden
            navegar(urlDirectorio({ ...filtros, orden: nuevo, pagina: 1 }), () => setOrden(nuevo))
          }}
          value={orden}
        >
          {ORDENES.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-[20px] top-1/2 h-[4.2px] w-[7.2px] -translate-y-1/2"
          src="/marca/flecha-select.svg"
        />
      </div>
    </div>
  )
}
