import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import React from 'react'

import { BannerReserva } from '@/components/Inicio/BannerReserva'
import { BuscadorRapido, type ProfesionalBuscador } from '@/components/Inicio/BuscadorRapido'
import { ComoFunciona } from '@/components/Inicio/ComoFunciona'
import { leerInicio } from '@/components/Inicio/contenido'
import { Destacadas } from '@/components/Inicio/Destacadas'
import { Hero } from '@/components/Inicio/Hero'
import { TiposDeServicio } from '@/components/Inicio/TiposDeServicio'
import { textosPorDefecto } from '@/globals/Ajustes'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getServerSideURL } from '@/utilities/getURL'
import { listarOpciones, type OpcionLista } from '@/utilities/listas'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'

// Se arma en cada visita: solo aparecen profesionales con la membresía al día
export const dynamic = 'force-dynamic'

/** ids de una relación → slugs, usando la lista correspondiente */
const aSlugs = (valores: (number | { id: number })[] | null | undefined, lista: OpcionLista[]) =>
  (valores ?? []).flatMap((v) => {
    const id = typeof v === 'object' ? v.id : v
    const encontrada = lista.find((o) => o.id === id)
    return encontrada ? [encontrada.slug] : []
  })

export default async function Inicio() {
  const payload = await getPayload({ config: configPromise })

  const [inicio, comunas, servicios, tipos, destacadas, todas] = await Promise.all([
    // Textos y fotos editables (Inicio en el panel); depth 1 trae las fotos y los tipos elegidos
    getCachedGlobal('inicio', 1)(),
    listarOpciones('comunas'),
    listarOpciones('servicios'),
    listarOpciones('tipos'),
    // Sin usuario: Payload aplica la regla pública (activas y con membresía al día)
    payload.find({
      collection: 'profesionales',
      limit: 4,
      depth: 1,
      sort: ['-destacada', 'nombre'],
      overrideAccess: false,
      select: { nombre: true, slug: true, foto: true, comunas: true, tipos: true },
      populate: {
        media: { alt: true, url: true, filename: true, width: true, height: true, focalX: true, focalY: true },
        comunas: { nombre: true },
        tipos: { nombre: true },
      },
    }),
    payload.find({
      collection: 'profesionales',
      pagination: false,
      depth: 0,
      sort: 'nombre',
      overrideAccess: false,
      select: { nombre: true, slug: true, comunas: true, servicios: true, tipos: true },
    }),
  ])

  // Lista liviana para el buscador: solo slugs, nada de fotos
  const profesionales: ProfesionalBuscador[] = todas.docs.map((p) => ({
    slug: p.slug,
    nombre: p.nombre,
    comunas: aSlugs(p.comunas, comunas),
    servicios: aSlugs(p.servicios, servicios),
    tipos: aSlugs(p.tipos, tipos),
  }))

  const simple = (lista: OpcionLista[]) => lista.map(({ slug, nombre }) => ({ slug, nombre }))
  const contenido = leerInicio(inicio)
  const ajustes = await getCachedGlobal('ajustes', 0)()

  return (
    <>
      <script
        // Datos estructurados para Google y buscadores con IA (schema.org): muac y su sitio
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemaInicio(ajustes, contenido.google.descripcion)).replace(/</g, '\\u003c'),
        }}
        type="application/ld+json"
      />
      <Hero contenido={contenido.portada} />
      <BuscadorRapido
        comunas={simple(comunas)}
        profesionales={profesionales}
        servicios={simple(servicios)}
        tipos={simple(tipos)}
      />
      <ComoFunciona contenido={contenido.comoFunciona} />
      <Destacadas contenido={contenido.destacadas} profesionales={destacadas.docs} />
      <BannerReserva contenido={contenido.reserva} />
      <TiposDeServicio
        contenido={contenido.tiposDeServicio}
        slugsExistentes={tipos.map((t) => t.slug)}
      />
    </>
  )
}

/** Título y descripción para Google (Inicio → Google en el panel) */
export async function generateMetadata(): Promise<Metadata> {
  const { google } = leerInicio(await getCachedGlobal('inicio', 1)())
  return {
    title: google.titulo,
    description: google.descripcion,
    alternates: { canonical: '/' },
    openGraph: mergeOpenGraph({ title: google.titulo, description: google.descripcion, url: '/' }),
  }
}

/** Organization + WebSite (schema.org) con los datos de contacto de Ajustes del sitio */
const schemaInicio = (
  ajustes: Awaited<ReturnType<ReturnType<typeof getCachedGlobal<'ajustes'>>>>,
  descripcion: string,
) => {
  const base = getServerSideURL()
  const redes = [ajustes?.redes?.instagram, ajustes?.redes?.facebook].filter((url): url is string => Boolean(url))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organizacion`,
        name: 'muac',
        url: `${base}/`,
        logo: `${base}/favicon.svg`,
        description: ajustes?.pieDePagina?.descripcion || textosPorDefecto.descripcion,
        email: ajustes?.contacto?.email || textosPorDefecto.email,
        telephone: ajustes?.contacto?.telefono || textosPorDefecto.telefono,
        areaServed: { '@type': 'City', name: 'Santiago de Chile' },
        ...(redes.length ? { sameAs: redes } : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#sitio`,
        name: 'muac',
        url: `${base}/`,
        description: descripcion,
        inLanguage: 'es-CL',
        publisher: { '@id': `${base}/#organizacion` },
      },
    ],
  }
}
