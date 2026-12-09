'use client'

import React from 'react'

import { cn } from '@/utilities/ui'

const DIAS_SEMANA = [
  ['L', 'Lunes'],
  ['M', 'Martes'],
  ['X', 'Miércoles'],
  ['J', 'Jueves'],
  ['V', 'Viernes'],
  ['S', 'Sábado'],
  ['D', 'Domingo'],
] as const

type Props = {
  /** "2026-12" */
  mes: string
  /** Fechas con horas libres ("2026-12-05") */
  disponibles: Set<string>
  seleccionada: string | null
  cargando: boolean
  puedeRetroceder: boolean
  puedeAvanzar: boolean
  onCambiarMes: (delta: -1 | 1) => void
  onElegir: (fecha: string) => void
}

/** "2026-12" → "Diciembre 2026" */
export const nombreMes = (mes: string) => {
  const texto = new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${mes}-01T12:00:00Z`),
  )
  return texto.charAt(0).toUpperCase() + texto.slice(1).replace(' de ', ' ')
}

/** Calendario mensual: solo se pueden elegir los días con horas reales en Reservo */
export const Calendario: React.FC<Props> = ({
  mes,
  disponibles,
  seleccionada,
  cargando,
  puedeRetroceder,
  puedeAvanzar,
  onCambiarMes,
  onElegir,
}) => {
  const [anio, numeroMes] = mes.split('-').map(Number)
  const diasDelMes = new Date(Date.UTC(anio, numeroMes, 0)).getUTCDate()
  const desfase = (new Date(Date.UTC(anio, numeroMes - 1, 1)).getUTCDay() + 6) % 7 // lunes = 0
  const celdas: (string | null)[] = [
    ...Array.from({ length: desfase }, () => null),
    ...Array.from({ length: diasDelMes }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`),
  ]

  const flecha =
    'grid size-[40px] place-items-center rounded-full border border-muac-negro/30 font-cuerpo text-[20px] text-muac-negro transition-colors hover:bg-muac-negro/5 disabled:cursor-not-allowed disabled:opacity-30'

  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          aria-label="Mes anterior"
          className={flecha}
          disabled={!puedeRetroceder || cargando}
          onClick={() => onCambiarMes(-1)}
          type="button"
        >
          ‹
        </button>
        <p aria-live="polite" className="font-titulo text-[20px] font-bold text-muac-negro md:text-[23px]">
          {nombreMes(mes)}
        </p>
        <button
          aria-label="Mes siguiente"
          className={flecha}
          disabled={!puedeAvanzar || cargando}
          onClick={() => onCambiarMes(1)}
          type="button"
        >
          ›
        </button>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-[6px] text-center md:gap-2" role="grid">
        {DIAS_SEMANA.map(([letra, nombre]) => (
          <abbr
            className="pb-1 font-cuerpo text-[15px] font-semibold text-[#6d6e70] no-underline md:text-[17px]"
            key={nombre}
            title={nombre}
          >
            {letra}
          </abbr>
        ))}
        {celdas.map((fecha, i) => {
          if (!fecha) return <span aria-hidden="true" key={`vacio-${i}`} />
          const libre = disponibles.has(fecha)
          const elegido = fecha === seleccionada
          return (
            <button
              aria-label={`${Number(fecha.slice(8))} de ${nombreMes(mes)}${libre ? '' : ', sin horas disponibles'}`}
              aria-pressed={elegido}
              className={cn(
                'h-[44px] rounded-[10px] border font-cuerpo text-[17px] font-semibold transition-colors md:h-[52px] md:text-[19px]',
                cargando && 'animate-pulse',
                elegido
                  ? 'border-muac-negro bg-muac-negro text-white'
                  : libre
                    ? 'border-muac-negro/40 bg-white text-muac-negro hover:border-muac-negro hover:bg-muac-amarillo'
                    : 'cursor-not-allowed border-transparent bg-transparent text-muac-negro/25',
              )}
              disabled={!libre || cargando}
              key={fecha}
              onClick={() => onElegir(fecha)}
              type="button"
            >
              {Number(fecha.slice(8))}
            </button>
          )
        })}
      </div>
    </div>
  )
}
