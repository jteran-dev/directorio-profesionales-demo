import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { PaginaDirectorio } from '@/components/Directorio/PaginaDirectorio'
import {
  filtrosDeLanding,
  landingDeRuta,
  listasDirectorio,
  metadatosDirectorio,
  textosLanding,
} from '@/utilities/directorio'
import { leerFiltros, type ParametrosURL } from '@/utilities/filtrosDirectorio'

type Args = {
  params: Promise<{ slug: string; filtro: string }>
  searchParams: Promise<ParametrosURL>
}

// Se arma en cada visita: solo aparecen profesionales con la membresía al día
export const dynamic = 'force-dynamic'

/** Directorio por comuna y servicio: /profesionales/vitacura/maquillaje */
export default async function ComunaYServicio({ params, searchParams }: Args) {
  const { slug, filtro } = await params
  const landing = await landingDeRuta(slug, filtro)
  if (!landing) notFound()

  const filtros = filtrosDeLanding(landing, leerFiltros(await searchParams))
  return <PaginaDirectorio solicitados={filtros} titulo={textosLanding(landing, await listasDirectorio()).titulo} />
}

export async function generateMetadata({ params, searchParams }: Args): Promise<Metadata> {
  const { slug, filtro } = await params
  const landing = await landingDeRuta(slug, filtro)
  if (!landing) return { title: 'Página no encontrada | muac', robots: { index: false } }
  return metadatosDirectorio(filtrosDeLanding(landing, leerFiltros(await searchParams)))
}
