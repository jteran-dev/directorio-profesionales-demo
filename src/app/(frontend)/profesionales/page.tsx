import type { Metadata } from 'next'
import { permanentRedirect } from 'next/navigation'
import React from 'react'

import { PaginaDirectorio } from '@/components/Directorio/PaginaDirectorio'
import { limpiarFiltros, listasDirectorio, metadatosDirectorio } from '@/utilities/directorio'
import { landingDe, leerFiltros, urlDirectorio, type ParametrosURL } from '@/utilities/filtrosDirectorio'

type Args = {
  searchParams: Promise<ParametrosURL>
}

export default async function NuestrasProfesionales({ searchParams }: Args) {
  const solicitados = leerFiltros(await searchParams)

  // Una sola comuna, servicio o tipo (o comuna + servicio) tiene su propia página: se redirige ahí
  if (landingDe(solicitados)) {
    const { filtros } = limpiarFiltros(solicitados, await listasDirectorio())
    if (landingDe(filtros)) permanentRedirect(urlDirectorio(filtros))
  }

  return <PaginaDirectorio solicitados={solicitados} />
}

export async function generateMetadata({ searchParams }: Args): Promise<Metadata> {
  return metadatosDirectorio(leerFiltros(await searchParams))
}
