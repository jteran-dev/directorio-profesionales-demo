'use client'

import React, { useEffect, useId, useOptimistic, useState } from 'react'

import {
  cantidadDeFiltros,
  MODALIDADES,
  urlDirectorio,
  type Filtros,
} from '@/utilities/filtrosDirectorio'
import { rutas } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

import { useDirectorio } from './Contexto'

export type Opcion = { slug: string; nombre: string }

type Grupo = 'comuna' | 'servicio' | 'tipo'

type Props = {
  filtros: Filtros
  comunas: Opcion[]
  servicios: Opcion[]
  tipos: Opcion[]
  /** Cantidad de resultados con los filtros actuales (botón "Ver N resultados" en celular) */
  total: number
  className?: string
}

const SIN_FILTROS: Partial<Filtros> = { comuna: [], modalidad: null, servicio: [], tipo: [] }

/**
 * Celular: al marcar un filtro se puede pasar a otra página (ej: /profesionales/vitacura), y el
 * panel se volvería a cerrar. Se recuerda unos segundos que estaba abierto para dejarlo igual.
 */
const CLAVE_PANEL = 'muac-filtros-abiertos'
const recordarPanelAbierto = () => {
  try {
    window.sessionStorage.setItem(CLAVE_PANEL, String(Date.now()))
  } catch {
    // Sin almacenamiento: el panel se cierra al cambiar de página
  }
}
const panelEstabaAbierto = () => {
  try {
    const marca = Number(window.sessionStorage.getItem(CLAVE_PANEL))
    window.sessionStorage.removeItem(CLAVE_PANEL)
    return Number.isFinite(marca) && Date.now() - marca < 15_000
  } catch {
    return false
  }
}

/**
 * Panel amarillo de filtros (Figma "Aside"). Cada cambio actualiza la URL al tiro,
 * así los resultados se pueden compartir. En pantallas chicas se abre con el botón "Filtros" y
 * tiene un botón fijo "Ver N resultados" (wireframe de Resultados, nota 3).
 */
export const FiltrosDirectorio: React.FC<Props> = ({
  filtros,
  comunas,
  servicios,
  tipos,
  total,
  className,
}) => {
  const { navegar, cargando } = useDirectorio()
  // Marca las casillas apenas se hace clic, sin esperar a que lleguen los resultados
  const [actuales, setActuales] = useOptimistic(filtros)
  const [abierto, setAbierto] = useState(false)
  const idPanel = useId()
  const cantidad = cantidadDeFiltros(actuales)

  useEffect(() => {
    if (panelEstabaAbierto()) setAbierto(true)
  }, [])

  // Cada cambio vuelve a la página 1 y mantiene el orden elegido
  const aplicar = (cambios: Partial<Filtros>) => {
    const nuevos: Filtros = { ...actuales, ...cambios, pagina: 1 }
    if (abierto) recordarPanelAbierto()
    navegar(urlDirectorio(nuevos), () => setActuales(nuevos))
  }

  const alternar = (grupo: Grupo, slug: string) => {
    const lista = actuales[grupo]
    aplicar({ [grupo]: lista.includes(slug) ? lista.filter((s) => s !== slug) : [...lista, slug] })
  }

  const listaDeCasillas = (grupo: Grupo, opciones: Opcion[]) =>
    opciones.map((opcion) => (
      <Casilla
        checked={actuales[grupo].includes(opcion.slug)}
        etiqueta={opcion.nombre}
        key={opcion.slug}
        name={grupo}
        onChange={() => alternar(grupo, opcion.slug)}
        value={opcion.slug}
      />
    ))

  return (
    <div className={className}>
      <button
        aria-controls={idPanel}
        aria-expanded={abierto}
        className="flex h-[50px] w-full items-center justify-between rounded-full border border-muac-negro bg-muac-amarillo px-[25px] font-titulo text-[17px] font-bold uppercase tracking-[0.72px] text-muac-negro lg:hidden"
        onClick={() => setAbierto((valor) => !valor)}
        type="button"
      >
        <span>
          Filtros
          {cantidad > 0 && <span className="font-cuerpo font-medium normal-case"> ({cantidad})</span>}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          aria-hidden="true"
          className={cn('h-[6px] w-[10px] transition-transform', abierto && 'rotate-180')}
          src="/marca/flecha-select.svg"
        />
      </button>

      {/* Es un formulario de verdad para que funcione aunque el navegador no cargue JavaScript */}
      <form
        action={rutas.profesionales}
        aria-label="Filtros"
        className={cn(
          'mt-[15px] flex-col gap-[52px] rounded-[24px] border border-muac-negro bg-muac-amarillo p-[24px] md:p-[40px] lg:mt-0 lg:flex lg:gap-[36px] lg:p-[28px] xl:gap-[52px] xl:p-[40px]',
          abierto ? 'flex' : 'hidden',
        )}
        id={idPanel}
        method="get"
        onSubmit={(evento) => evento.preventDefault()}
      >
        <GrupoDeFiltros titulo="Comuna">{listaDeCasillas('comuna', comunas)}</GrupoDeFiltros>

        <GrupoDeFiltros separado titulo="Modalidad">
          {MODALIDADES.map((modalidad) => (
            <Casilla
              checked={actuales.modalidad === modalidad.valor}
              etiqueta={modalidad.etiqueta}
              key={modalidad.valor}
              name="modalidad"
              onChange={() => aplicar({ modalidad: modalidad.valor })}
              // Al volver a hacer clic en la opción marcada se desmarca (un radio normal no lo permite)
              onClick={() => {
                if (actuales.modalidad === modalidad.valor) aplicar({ modalidad: null })
              }}
              tipo="radio"
              value={modalidad.valor}
            />
          ))}
        </GrupoDeFiltros>

        <GrupoDeFiltros separado titulo="Servicio">
          {listaDeCasillas('servicio', servicios)}
        </GrupoDeFiltros>

        {tipos.length > 0 && (
          <GrupoDeFiltros separado titulo="Tipo de servicio">
            {listaDeCasillas('tipo', tipos)}
          </GrupoDeFiltros>
        )}

        <div className="flex flex-wrap items-center gap-5">
          <button
            className="font-cuerpo text-[17px] font-medium leading-[18px] text-muac-negro/70 underline underline-offset-2 transition-colors hover:text-muac-negro disabled:cursor-default disabled:opacity-50 disabled:hover:text-muac-negro/70"
            disabled={cantidad === 0}
            onClick={() => aplicar(SIN_FILTROS)}
            type="button"
          >
            Limpiar filtros
          </button>
          <noscript>
            <button
              className="h-[45px] rounded-full bg-muac-negro px-[25px] font-cuerpo text-[18px] font-medium text-white"
              type="submit"
            >
              Aplicar filtros
            </button>
          </noscript>
        </div>

        {/* Celular y tablet: cierra el panel y lleva a los resultados */}
        <button
          className="sticky bottom-3 z-10 h-[50px] w-full rounded-full border border-muac-negro bg-muac-negro max-md:w-[calc(100%-40px)] px-[25px] font-cuerpo text-[19px] font-semibold text-white shadow-md lg:hidden"
          onClick={() => {
            setAbierto(false)
            document.getElementById('resultados')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
          type="button"
        >
          {cargando ? 'Ver resultados' : `Ver ${total} ${total === 1 ? 'resultado' : 'resultados'}`}
        </button>
      </form>
    </div>
  )
}

const GrupoDeFiltros: React.FC<{
  titulo: string
  separado?: boolean
  children: React.ReactNode
}> = ({ titulo, separado, children }) => (
  <div className={cn(separado && 'border-t border-muac-negro/12 pt-[24px]')}>
    <fieldset>
      <legend className="font-titulo text-[20px] font-bold uppercase leading-[23px] tracking-[0.72px] text-muac-negro">
        {titulo}
      </legend>
      <div className="flex flex-col gap-[10px] pt-[34px]">{children}</div>
    </fieldset>
  </div>
)

type PropsCasilla = {
  tipo?: 'checkbox' | 'radio'
  name: string
  value: string
  etiqueta: string
  checked: boolean
  onChange: () => void
  onClick?: () => void
}

/** Casilla con el estilo del Figma: cuadrado (o círculo) blanco con borde y relleno negro al marcar */
const Casilla: React.FC<PropsCasilla> = ({
  tipo = 'checkbox',
  name,
  value,
  etiqueta,
  checked,
  onChange,
  onClick,
}) => (
  <label className="flex cursor-pointer items-center gap-[25px] py-[6px] font-cuerpo text-[20px] leading-[21px] text-muac-negro">
    <span className="relative grid size-[25px] shrink-0 place-items-center">
      <input
        checked={checked}
        className={cn(
          'peer absolute inset-0 m-0 size-full cursor-pointer appearance-none border border-muac-negro bg-white transition-colors hover:bg-muac-negro/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-azul',
          tipo === 'radio' ? 'rounded-full' : 'rounded-[7px]',
        )}
        name={name}
        onChange={onChange}
        onClick={onClick}
        type={tipo}
        value={value}
      />
      <span
        aria-hidden="true"
        className={cn(
          // relative: así queda pintado encima del input (que es absolute)
          'pointer-events-none relative hidden size-[13px] bg-muac-negro peer-checked:block',
          tipo === 'radio' ? 'rounded-full' : 'rounded-[4px]',
        )}
      />
    </span>
    {etiqueta}
  </label>
)

/**
 * Celular y tablet: los filtros activos como etiquetas que se quitan con un toque, sobre la grilla
 * (con el panel cerrado no se ven las casillas marcadas).
 */
export const FiltrosActivos: React.FC<{
  filtros: Filtros
  comunas: Opcion[]
  servicios: Opcion[]
  tipos: Opcion[]
  className?: string
}> = ({ filtros, comunas, servicios, tipos, className }) => {
  const { navegar } = useDirectorio()
  const nombreDe = (opciones: Opcion[], slug: string) => opciones.find((o) => o.slug === slug)?.nombre ?? slug

  const etiquetas: { clave: string; texto: string; quitar: Partial<Filtros> }[] = [
    ...filtros.comuna.map((slug) => ({
      clave: `comuna-${slug}`,
      texto: nombreDe(comunas, slug),
      quitar: { comuna: filtros.comuna.filter((s) => s !== slug) },
    })),
    ...(filtros.modalidad
      ? [
          {
            clave: 'modalidad',
            texto: MODALIDADES.find((m) => m.valor === filtros.modalidad)?.etiqueta ?? filtros.modalidad,
            quitar: { modalidad: null },
          },
        ]
      : []),
    ...filtros.servicio.map((slug) => ({
      clave: `servicio-${slug}`,
      texto: nombreDe(servicios, slug),
      quitar: { servicio: filtros.servicio.filter((s) => s !== slug) },
    })),
    ...filtros.tipo.map((slug) => ({
      clave: `tipo-${slug}`,
      texto: nombreDe(tipos, slug),
      quitar: { tipo: filtros.tipo.filter((s) => s !== slug) },
    })),
  ]
  if (etiquetas.length === 0) return null

  return (
    <ul aria-label="Filtros activos" className={cn('flex flex-wrap gap-[10px]', className)}>
      {etiquetas.map((etiqueta) => (
        <li key={etiqueta.clave}>
          <button
            className="inline-flex h-[38px] items-center gap-2 rounded-full border border-muac-negro bg-muac-amarillo pl-4 pr-3 font-cuerpo text-[17px] font-medium text-muac-negro transition-colors hover:bg-muac-amarillo/70"
            onClick={() => navegar(urlDirectorio({ ...filtros, ...etiqueta.quitar, pagina: 1 }))}
            type="button"
          >
            {etiqueta.texto}
            <span aria-hidden="true" className="text-[15px]">
              ✕
            </span>
            <span className="sr-only">(quitar filtro)</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
