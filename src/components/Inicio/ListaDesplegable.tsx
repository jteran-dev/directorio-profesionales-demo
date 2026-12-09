'use client'

import React, { Fragment, useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/utilities/ui'

export type OpcionLista = { valor: string; etiqueta: string; grupo?: string }

type Props = {
  /** Texto del campo vacío (Figma: "Seleccionar Comuna") */
  etiqueta: string
  /** Primera opción, para volver a "sin filtro" (ej: "Todas las comunas") */
  textoTodas: string
  opciones: OpcionLista[]
  valor: string
  onCambio: (valor: string) => void
}

/**
 * Lista desplegable de una sola opción con el estilo del Figma ("Tabs 3" + "Submenú").
 * Se maneja con mouse o teclado (flechas, Enter, Esc), como un select normal.
 */
export const ListaDesplegable: React.FC<Props> = ({ etiqueta, textoTodas, opciones, valor, onCambio }) => {
  const [abierta, setAbierta] = useState(false)
  const [activa, setActiva] = useState(0)
  const contenedor = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const id = useId()

  const items: OpcionLista[] = [{ valor: '', etiqueta: textoTodas }, ...opciones]
  const elegida = opciones.find((o) => o.valor === valor)

  // Se cierra al hacer clic fuera
  useEffect(() => {
    if (!abierta) return
    const alClic = (evento: MouseEvent) => {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierta(false)
    }
    document.addEventListener('mousedown', alClic)
    return () => document.removeEventListener('mousedown', alClic)
  }, [abierta])

  // La opción activa siempre queda visible dentro de la lista
  useEffect(() => {
    if (abierta) lista.current?.querySelector(`#${CSS.escape(`${id}-${activa}`)}`)?.scrollIntoView({ block: 'nearest' })
  }, [abierta, activa, id])

  const abrir = () => {
    setActiva(Math.max(0, items.findIndex((i) => i.valor === valor)))
    setAbierta(true)
  }

  const elegir = (indice: number) => {
    onCambio(items[indice]!.valor)
    setAbierta(false)
    boton.current?.focus()
  }

  const alTeclear = (evento: React.KeyboardEvent) => {
    if (!abierta) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(evento.key)) {
        evento.preventDefault()
        abrir()
      }
      return
    }
    const acciones: Record<string, () => void> = {
      ArrowDown: () => setActiva((i) => Math.min(i + 1, items.length - 1)),
      ArrowUp: () => setActiva((i) => Math.max(i - 1, 0)),
      Home: () => setActiva(0),
      End: () => setActiva(items.length - 1),
      Enter: () => elegir(activa),
      ' ': () => elegir(activa),
      Escape: () => setAbierta(false),
    }
    if (acciones[evento.key]) {
      evento.preventDefault()
      acciones[evento.key]!()
    } else if (evento.key === 'Tab') {
      setAbierta(false)
    }
  }

  return (
    <div className="relative" ref={contenedor}>
      <button
        aria-activedescendant={abierta ? `${id}-${activa}` : undefined}
        aria-controls={`${id}-lista`}
        aria-expanded={abierta}
        aria-haspopup="listbox"
        aria-label={elegida ? `${etiqueta}: ${elegida.etiqueta}` : etiqueta}
        className="flex h-[56px] w-full items-center justify-between gap-4 rounded-full border-x-[3px] border-white bg-white/70 px-[30px] text-left font-poppins text-[18px] font-medium text-muac-negro transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-negro md:text-[20px]"
        onClick={() => (abierta ? setAbierta(false) : abrir())}
        onKeyDown={alTeclear}
        ref={boton}
        role="combobox"
        type="button"
      >
        <span className="truncate">{elegida?.etiqueta ?? etiqueta}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          aria-hidden="true"
          className={cn('shrink-0 transition-transform', abierta ? 'rotate-90' : '-rotate-90')}
          height={15}
          src="/marca/flecha-desplegable.svg"
          width={9}
        />
      </button>

      {abierta && (
        <ul
          aria-label={etiqueta}
          className="absolute inset-x-0 top-[calc(100%+15px)] z-30 flex max-h-[340px] flex-col gap-1 overflow-auto rounded-[15px] border border-[rgba(55,53,54,0.1)] bg-white p-[15px] shadow-[0_20px_40px_rgba(34,34,34,0.12)] xl:top-[calc(100%+39px)]"
          id={`${id}-lista`}
          ref={lista}
          role="listbox"
        >
          {items.map((item, indice) => (
            <Fragment key={item.valor || 'todas'}>
              {item.grupo && item.grupo !== items[indice - 1]?.grupo && (
                <li
                  className="px-[30px] pb-1 pt-3 font-titulo text-[13px] font-bold uppercase tracking-[0.72px] text-muac-negro/50"
                  role="presentation"
                >
                  {item.grupo}
                </li>
              )}
              <li
                aria-selected={item.valor === valor}
                className={cn(
                  'flex min-h-[50px] shrink-0 cursor-pointer items-center rounded-[10px] px-[30px] py-2 font-poppins text-[18px] text-[#373536] md:text-[20px]',
                  indice === activa && 'bg-muac-amarillo/60',
                  item.valor === valor && 'font-medium text-muac-negro',
                )}
                id={`${id}-${indice}`}
                onClick={() => elegir(indice)}
                onMouseDown={(evento) => evento.preventDefault()}
                onMouseEnter={() => setActiva(indice)}
                role="option"
              >
                {item.etiqueta}
              </li>
            </Fragment>
          ))}
        </ul>
      )}
    </div>
  )
}
