'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/utilities/ui'

import { estiloCampo, estiloError } from '@/components/Formulario/estilos'
import type { OpcionFormulario } from './tipos'

type Props = {
  name: string
  /** Texto del campo cuando no hay nada elegido (Figma: "Especialidad", "Comunas donde trabajas") */
  placeholder: string
  opciones: OpcionFormulario[]
  iniciales?: string[]
  error?: string
}

/**
 * Campo con lista desplegable de casillas (se pueden elegir varias).
 * Las casillas son inputs normales del formulario, así que se envían aunque la lista esté cerrada.
 */
export const SelectorMultiple: React.FC<Props> = ({ name, placeholder, opciones, iniciales = [], error }) => {
  const [abierto, setAbierto] = useState(false)
  const [seleccion, setSeleccion] = useState<string[]>(iniciales)
  const contenedor = useRef<HTMLDivElement>(null)
  const id = useId()

  // Se cierra al hacer clic fuera o con Esc
  useEffect(() => {
    if (!abierto) return
    const alClic = (evento: MouseEvent) => {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierto(false)
    }
    const alTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('mousedown', alClic)
    document.addEventListener('keydown', alTecla)
    return () => {
      document.removeEventListener('mousedown', alClic)
      document.removeEventListener('keydown', alTecla)
    }
  }, [abierto])

  const elegidas = opciones.filter((o) => seleccion.includes(String(o.id))).map((o) => o.nombre)

  const alternar = (valor: string) =>
    setSeleccion((actual) =>
      actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor],
    )

  return (
    <div className="relative" ref={contenedor}>
      <button
        aria-controls={`${id}-lista`}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-expanded={abierto}
        aria-invalid={Boolean(error)}
        className={cn(estiloCampo(Boolean(error)), 'flex items-center justify-between gap-4 text-left')}
        onClick={() => setAbierto((valor) => !valor)}
        type="button"
      >
        <span className={cn('truncate', elegidas.length ? 'text-muac-negro' : 'text-[#6d6e70]')}>
          {elegidas.length ? elegidas.join(', ') : placeholder}
        </span>
        <span className="sr-only">{elegidas.length ? ` (${placeholder})` : ''}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          aria-hidden="true"
          className={cn('h-[6px] w-[10px] shrink-0 transition-transform', abierto && 'rotate-180')}
          src="/marca/flecha-select.svg"
        />
      </button>

      <fieldset
        className={cn(
          'absolute inset-x-0 top-full z-20 mt-2 max-h-[300px] overflow-auto rounded-[15px] border border-muac-negro bg-white p-2 shadow-[0_12px_30px_rgba(34,34,34,0.12)]',
          !abierto && 'hidden',
        )}
        id={`${id}-lista`}
      >
        <legend className="sr-only">{placeholder}</legend>
        {opciones.map((opcion) => (
          <label
            className="flex cursor-pointer items-center gap-4 rounded-[10px] px-3 py-[10px] font-cuerpo text-[18px] font-medium text-muac-negro hover:bg-muac-amarillo/50 md:text-[20px]"
            key={opcion.id}
          >
            <span className="relative grid size-[22px] shrink-0 place-items-center">
              <input
                checked={seleccion.includes(String(opcion.id))}
                className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-[6px] border border-muac-negro bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-azul"
                name={name}
                onChange={() => alternar(String(opcion.id))}
                type="checkbox"
                value={opcion.id}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none relative hidden size-[12px] rounded-[3px] bg-muac-negro peer-checked:block"
              />
            </span>
            {opcion.nombre}
          </label>
        ))}
      </fieldset>

      {error && (
        <p className={estiloError} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
