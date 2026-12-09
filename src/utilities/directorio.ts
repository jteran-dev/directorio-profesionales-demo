import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import { cache } from 'react'

import {
  cantidadDeFiltros,
  landingDe,
  rutaLanding,
  urlDirectorio,
  type Filtros,
  type Landing,
} from './filtrosDirectorio'
import { listarOpciones, type OpcionLista } from './listas'
import { mergeOpenGraph } from './mergeOpenGraph'
import { rutas } from './rutas'

/**
 * Apoyo del directorio en el servidor: listas de opciones, limpieza de filtros, páginas por
 * comuna / servicio / tipo (landings) y sus títulos para Google.
 */

export type ListasDirectorio = { comunas: OpcionLista[]; servicios: OpcionLista[]; tipos: OpcionLista[] }

/** Comunas, servicios y tipos (una sola consulta por visita) */
export const listasDirectorio = cache(async (): Promise<ListasDirectorio> => {
  const [comunas, servicios, tipos] = await Promise.all([
    listarOpciones('comunas'),
    listarOpciones('servicios'),
    listarOpciones('tipos'),
  ])
  return { comunas, servicios, tipos }
})

/** Deja solo los slugs que existen y devuelve también sus ids para la consulta */
export const limpiarFiltros = (solicitados: Filtros, listas: ListasDirectorio) => {
  const resolver = (slugs: string[], opciones: OpcionLista[]) => {
    const validas = opciones.filter((opcion) => slugs.includes(opcion.slug))
    return { slugs: validas.map((o) => o.slug), ids: validas.map((o) => o.id) }
  }
  const comuna = resolver(solicitados.comuna, listas.comunas)
  const servicio = resolver(solicitados.servicio, listas.servicios)
  const tipo = resolver(solicitados.tipo, listas.tipos)
  return {
    filtros: { ...solicitados, comuna: comuna.slugs, servicio: servicio.slugs, tipo: tipo.slugs } as Filtros,
    ids: { comuna: comuna.ids, servicio: servicio.ids, tipo: tipo.ids },
  }
}

/**
 * ¿/profesionales/<primero>[/<segundo>] es una página por comuna, servicio o tipo?
 * - Un segmento: comuna, servicio o tipo (en ese orden si un slug se repitiera).
 * - Dos segmentos: comuna + servicio.
 */
export const landingDeRuta = async (primero: string, segundo?: string): Promise<Landing | null> => {
  const { comunas, servicios, tipos } = await listasDirectorio()
  const existe = (lista: OpcionLista[], slug?: string) => Boolean(slug && lista.some((o) => o.slug === slug))

  if (segundo !== undefined) {
    return existe(comunas, primero) && existe(servicios, segundo) ? { comuna: primero, servicio: segundo } : null
  }
  if (existe(comunas, primero)) return { comuna: primero }
  if (existe(servicios, primero)) return { servicio: primero }
  if (existe(tipos, primero)) return { tipo: primero }
  return null
}

/** Filtros de una landing, sumando lo que venga en la URL (orden, página, otros filtros) */
export const filtrosDeLanding = (landing: Landing, deLaUrl: Filtros): Filtros => ({
  ...deLaUrl,
  comuna: [...new Set([...(landing.comuna ? [landing.comuna] : []), ...deLaUrl.comuna])],
  servicio: [...new Set([...(landing.servicio ? [landing.servicio] : []), ...deLaUrl.servicio])],
  tipo: [...new Set([...(landing.tipo ? [landing.tipo] : []), ...deLaUrl.tipo])],
})

const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1)

/** Título (H1), título para Google y descripción de una landing */
export const textosLanding = (landing: Landing, listas: ListasDirectorio) => {
  const nombre = (lista: OpcionLista[], slug?: string) => lista.find((o) => o.slug === slug)?.nombre ?? ''
  const comuna = nombre(listas.comunas, landing.comuna)
  const servicio = nombre(listas.servicios, landing.servicio)
  const tipo = nombre(listas.tipos, landing.tipo)

  if (comuna && servicio) {
    return {
      titulo: `${servicio} en ${comuna}`,
      tituloGoogle: `${servicio} en ${comuna}: profesionales a domicilio y en local | muac`,
      descripcion: `Profesionales de ${minuscula(servicio)} que atienden en ${comuna}. Revisa su portafolio y agenda tu hora en muac.`,
    }
  }
  if (comuna) {
    return {
      titulo: `Maquillaje y peinado en ${comuna}`,
      tituloGoogle: `Maquilladoras y peinadoras en ${comuna} | muac`,
      descripcion: `Profesionales de maquillaje y peinado que atienden en ${comuna}, a domicilio o en su local. Revisa su trabajo y agenda tu hora en muac.`,
    }
  }
  if (servicio) {
    return {
      titulo: `Profesionales de ${minuscula(servicio)}`,
      tituloGoogle: `Profesionales de ${minuscula(servicio)} a domicilio y en local | muac`,
      descripcion: `Encuentra profesionales de ${minuscula(servicio)} en muac: revisa su portafolio, las comunas donde atienden y agenda tu hora.`,
    }
  }
  return {
    titulo: `Maquillaje y peinado: ${tipo}`,
    tituloGoogle: `Maquillaje y peinado para ${minuscula(tipo)} | muac`,
    descripcion: `Profesionales de maquillaje y peinado para ${minuscula(tipo)}. Revisa su portafolio y agenda tu hora en muac.`,
  }
}

const DESCRIPCION_DIRECTORIO =
  'Encuentra profesionales de maquillaje y peinado a domicilio o en local. Filtra por comuna y tipo de servicio, revisa su trabajo y agenda tu hora.'

/** Metadatos de cualquier página del directorio (general o landing) */
export const metadatosDirectorio = async (solicitados: Filtros): Promise<Metadata> => {
  const listas = await listasDirectorio()
  const { filtros } = limpiarFiltros(solicitados, listas)
  const landing = landingDe(filtros)
  const pagina = filtros.pagina > 1 ? `?pagina=${filtros.pagina}` : ''

  if (landing) {
    const textos = textosLanding(landing, listas)
    // Una landing sin profesionales publicadas no se indexa (página vacía)
    const { ids } = limpiarFiltros(filtros, listas)
    const payload = await getPayload({ config: configPromise })
    const { totalDocs } = await payload.count({
      collection: 'profesionales',
      overrideAccess: false,
      where: {
        and: [
          ...(ids.comuna.length ? [{ comunas: { in: ids.comuna } }] : []),
          ...(ids.servicio.length ? [{ servicios: { in: ids.servicio } }] : []),
          ...(ids.tipo.length ? [{ tipos: { in: ids.tipo } }] : []),
        ],
      },
    })
    return {
      title: textos.tituloGoogle,
      description: textos.descripcion,
      alternates: { canonical: `${rutaLanding(landing)}${pagina}` },
      openGraph: mergeOpenGraph({ title: textos.tituloGoogle, description: textos.descripcion, url: rutaLanding(landing) }),
      ...(totalDocs === 0 ? { robots: { index: false, follow: true } } : {}),
    }
  }

  // Otras combinaciones de filtros apuntan al listado general para no duplicar páginas en Google
  const variante = cantidadDeFiltros(filtros) > 0 || filtros.orden !== 'recomendados'
  return {
    title: 'Nuestras profesionales | muac',
    description: DESCRIPCION_DIRECTORIO,
    alternates: { canonical: variante ? rutas.profesionales : urlDirectorio({ pagina: filtros.pagina }) },
  }
}

/** Landings con al menos una profesional publicada (para el sitemap) */
export const landingsConResultados = async (): Promise<string[]> => {
  const payload = await getPayload({ config: configPromise })
  const listas = await listasDirectorio()
  const { docs } = await payload.find({
    collection: 'profesionales',
    overrideAccess: false,
    pagination: false,
    depth: 0,
    select: { comunas: true, servicios: true, tipos: true },
  })

  const ids = (valores: unknown) =>
    new Set(((valores as (number | { id: number })[] | null) ?? []).map((v) => (typeof v === 'object' ? v.id : v)))
  const perfiles = docs.map((p) => ({ comunas: ids(p.comunas), servicios: ids(p.servicios), tipos: ids(p.tipos) }))

  const rutasLanding: string[] = []
  for (const c of listas.comunas) {
    if (perfiles.some((p) => p.comunas.has(c.id))) rutasLanding.push(rutaLanding({ comuna: c.slug }))
    for (const s of listas.servicios) {
      if (perfiles.some((p) => p.comunas.has(c.id) && p.servicios.has(s.id))) {
        rutasLanding.push(rutaLanding({ comuna: c.slug, servicio: s.slug }))
      }
    }
  }
  for (const s of listas.servicios) {
    if (perfiles.some((p) => p.servicios.has(s.id))) rutasLanding.push(rutaLanding({ servicio: s.slug }))
  }
  for (const t of listas.tipos) {
    if (perfiles.some((p) => p.tipos.has(t.id))) rutasLanding.push(rutaLanding({ tipo: t.slug }))
  }
  return rutasLanding
}
