'use client'

import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

import { registrarEvento } from '@/utilities/analitica'
import { urlDirectorio } from '@/utilities/filtrosDirectorio'
import { urlPerfil } from '@/utilities/rutas'

import { ListaDesplegable, type OpcionLista } from './ListaDesplegable'

export type OpcionSimple = { slug: string; nombre: string }

export type ProfesionalBuscador = {
  slug: string
  nombre: string
  comunas: string[]
  servicios: string[]
  tipos: string[]
}

type Props = {
  comunas: OpcionSimple[]
  servicios: OpcionSimple[]
  tipos: OpcionSimple[]
  profesionales: ProfesionalBuscador[]
}

/**
 * Barra amarilla del Home (Figma "Filtro"). Los filtros no son excluyentes: se puede buscar con
 * uno, dos, tres o ninguno. Si se elige una profesional, se va directo a su perfil; si no, al
 * directorio con los filtros en la URL.
 */
export const BuscadorRapido: React.FC<Props> = ({ comunas, servicios, tipos, profesionales }) => {
  const router = useRouter()
  const [comuna, setComuna] = useState('')
  // "servicio:maquillaje" o "tipo:novias-y-madrinas"
  const [servicio, setServicio] = useState('')
  const [profesional, setProfesional] = useState('')

  const [grupo, slugServicio] = servicio.split(':') as ['servicio' | 'tipo' | '', string | undefined]

  // La lista de profesionales se acota a la comuna y el servicio elegidos
  const disponibles = profesionales.filter(
    (p) =>
      (!comuna || p.comunas.includes(comuna)) &&
      (!slugServicio || (grupo === 'servicio' ? p.servicios : p.tipos).includes(slugServicio)),
  )
  const profesionalValida = disponibles.some((p) => p.slug === profesional) ? profesional : ''

  const opcionesServicio: OpcionLista[] = [
    ...servicios.map((s) => ({ valor: `servicio:${s.slug}`, etiqueta: s.nombre, grupo: 'Servicio' })),
    ...tipos.map((t) => ({ valor: `tipo:${t.slug}`, etiqueta: t.nombre, grupo: 'Tipo de evento' })),
  ]

  const buscar = (evento: React.FormEvent) => {
    evento.preventDefault()
    registrarEvento('busqueda_inicio', {
      comuna: comuna || undefined,
      servicio: servicio || undefined,
      profesional: profesionalValida || undefined,
    })

    if (profesionalValida) {
      router.push(urlPerfil(profesionalValida))
      return
    }
    router.push(
      urlDirectorio({
        comuna: comuna ? [comuna] : [],
        servicio: grupo === 'servicio' && slugServicio ? [slugServicio] : [],
        tipo: grupo === 'tipo' && slugServicio ? [slugServicio] : [],
      }),
    )
  }

  return (
    <section aria-label="Buscar profesional" className="bg-muac-amarillo">
      <form
        className="mx-auto grid w-full max-w-[1920px] gap-4 px-5 py-8 md:grid-cols-2 md:px-10 xl:grid-cols-[1fr_1fr_1fr_295px] xl:gap-10 xl:py-8 xl:px-[100px]"
        onSubmit={buscar}
        role="search"
      >
        <ListaDesplegable
          etiqueta="Seleccionar Comuna"
          onCambio={setComuna}
          opciones={comunas.map((c) => ({ valor: c.slug, etiqueta: c.nombre }))}
          textoTodas="Todas las comunas"
          valor={comuna}
        />
        <ListaDesplegable
          etiqueta="Seleccionar Servicio"
          onCambio={setServicio}
          opciones={opcionesServicio}
          textoTodas="Todos los servicios"
          valor={servicio}
        />
        <ListaDesplegable
          etiqueta="Seleccionar Profesional"
          onCambio={setProfesional}
          opciones={disponibles.map((p) => ({ valor: p.slug, etiqueta: p.nombre }))}
          textoTodas="Todas las profesionales"
          valor={profesionalValida}
        />
        <button
          className="flex h-[56px] items-center justify-center gap-[15px] rounded-full bg-muac-azul px-5 font-poppins text-[18px] font-medium leading-[24px] text-white transition-colors hover:bg-[#2f55e0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-muac-negro md:text-[20px]"
          type="submit"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" aria-hidden="true" height={28} src="/marca/icono-buscar.svg" width={28} />
          Buscar
        </button>
      </form>
    </section>
  )
}
