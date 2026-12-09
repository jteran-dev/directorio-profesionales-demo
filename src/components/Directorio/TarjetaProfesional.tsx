import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import type { Comuna, Profesionale, Tipo } from '@/payload-types'
import { nombreCorto } from '@/utilities/filtrosDirectorio'
import { urlPerfil } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

export type DatosTarjeta = Pick<Profesionale, 'id' | 'nombre' | 'slug' | 'foto' | 'comunas' | 'tipos'>

type Props = {
  profesional: DatosTarjeta
  /** Las tarjetas de la primera fila cargan la foto con prioridad */
  prioridad?: boolean
  /** directorio: con borde negro. destacada: sin borde y foto más alta (sección verde del Home) */
  variante?: 'directorio' | 'destacada'
  /** Ancho de la foto para el navegador (cambia según la grilla donde va la tarjeta) */
  sizes?: string
}

/** Cuántas comunas se muestran antes de resumir el resto como "+N" */
const COMUNAS_VISIBLES = 2

/** Tarjeta del directorio (Figma "Camila R."): foto, tipo, nombre, comunas y botón. */
export const TarjetaProfesional: React.FC<Props> = ({
  profesional,
  prioridad,
  variante = 'directorio',
  sizes = '(min-width: 1820px) 390px, (min-width: 768px) 45vw, 100vw',
}) => {
  const { nombre, slug, foto, comunas, tipos } = profesional
  const imagen = typeof foto === 'object' ? foto : null
  const listaComunas = (comunas ?? []).filter((c): c is Comuna => typeof c === 'object')
  const visibles = listaComunas.slice(0, COMUNAS_VISIBLES)
  const resto = listaComunas.length - visibles.length
  const tipo = tipos?.find((t): t is Tipo => typeof t === 'object')
  const posicion =
    imagen?.focalX != null && imagen?.focalY != null
      ? `${imagen.focalX}% ${imagen.focalY}%`
      : undefined

  return (
    <article
      className={cn(
        'group relative flex w-full flex-col rounded-[20px] bg-white p-[10px] transition-shadow has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 hover:shadow-[0_10px_30px_rgba(34,34,34,0.08)]',
        variante === 'directorio'
          ? 'border border-muac-negro has-[a:focus-visible]:outline-muac-azul'
          : 'has-[a:focus-visible]:outline-white',
      )}
    >
      <div
        className={cn(
          'relative overflow-hidden rounded-[10px] bg-muac-negro/5',
          variante === 'directorio' ? 'aspect-[388/380]' : 'aspect-[388/405]',
        )}
      >
        {imagen?.url && (
          <Image
            alt={imagen.alt || nombre}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            fill
            priority={prioridad}
            sizes={sizes}
            src={imagen.url}
            style={posicion ? { objectPosition: posicion } : undefined}
          />
        )}
        {tipo && (
          <span className="absolute right-[20px] top-[20px] inline-flex h-[35px] items-center rounded-full border border-muac-negro bg-white px-[20px] font-titulo text-[17px] text-muac-negro">
            {nombreCorto(tipo.nombre)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-[10px] pb-[10px] pt-[34px] md:px-[20px] md:pb-[20px]">
        <h2 className="font-titulo text-[23px] font-bold leading-[35px] text-muac-negro">
          {/* El enlace cubre toda la tarjeta (after:inset-0) para que sea fácil de tocar */}
          <Link
            className="after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none"
            href={urlPerfil(slug)}
          >
            {nombre}
          </Link>
        </h2>

        {visibles.length > 0 && (
          <ul aria-label="Comunas" className="mt-[20px] flex flex-wrap gap-[10px]">
            {visibles.map((comuna) => (
              <li
                className="inline-flex h-[35px] items-center gap-[10px] rounded-full border border-[#6d6e70] px-[20px] font-cuerpo text-[18px] font-medium text-[#6d6e70]"
                key={comuna.id}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" aria-hidden="true" height={21} src="/marca/icono-ubicacion.svg" width={18} />
                {comuna.nombre}
              </li>
            ))}
            {resto > 0 && (
              <li
                className="inline-flex h-[35px] items-center rounded-full border border-[#6d6e70] px-[15px] font-cuerpo text-[18px] font-medium text-[#6d6e70]"
                title={listaComunas
                  .slice(COMUNAS_VISIBLES)
                  .map((c) => c.nombre)
                  .join(', ')}
              >
                <span aria-hidden="true">+{resto}</span>
                <span className="sr-only">
                  y {resto} {resto === 1 ? 'comuna más' : 'comunas más'}
                </span>
              </li>
            )}
          </ul>
        )}

        {/* Es parte del enlace de la tarjeta: se ve como botón pero no es un segundo enlace.
            mt-auto lo deja abajo aunque otra tarjeta de la fila tenga más comunas. */}
        <div className="mt-auto pt-[30px]">
          <span
            aria-hidden="true"
            className="flex h-[45px] w-full items-center justify-center rounded-full border border-[rgba(58,53,50,0.5)] bg-[#3a3532] font-cuerpo text-[20px] font-medium text-[#e8e8e8] transition-colors group-hover:bg-muac-negro"
          >
            Ver Disponibilidad
          </span>
        </div>
      </div>
    </article>
  )
}
