import configPromise from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'

import { landingsConResultados } from '@/utilities/directorio'
import { getServerSideURL } from '@/utilities/getURL'
import { rutas, urlPerfil } from '@/utilities/rutas'
import { tieneTexto } from '@/utilities/texto'

// Se vuelve a armar como máximo una vez por hora (para sumar o quitar profesionales)
export const revalidate = 3600

/** /sitemap.xml para Google: páginas del sitio, páginas por comuna / servicio / tipo y perfiles publicados */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getServerSideURL()
  const url = (ruta: string) => new URL(ruta, base).toString()
  const payload = await getPayload({ config: configPromise })

  const [profesionales, legales, landings] = await Promise.all([
    // Sin usuario: solo las activas y con la membresía al día
    payload.find({
      collection: 'profesionales',
      overrideAccess: false,
      pagination: false,
      depth: 0,
      select: { slug: true, updatedAt: true },
    }),
    payload.findGlobal({ slug: 'legales', depth: 0 }),
    // Solo las que tienen profesionales publicadas
    landingsConResultados(),
  ])

  const paginas: string[] = [
    rutas.inicio,
    rutas.profesionales,
    rutas.nosotros,
    rutas.trabajaConNosotros,
    rutas.giftcards,
    rutas.clasesGrupales,
  ]
  // Las páginas legales solo se incluyen cuando ya tienen texto
  if (tieneTexto(legales.privacidad?.contenido)) paginas.push(rutas.politicaDePrivacidad)
  if (tieneTexto(legales.terminos?.contenido)) paginas.push(rutas.terminosYCondiciones)

  return [
    ...paginas.map((ruta) => ({ url: url(ruta) })),
    ...landings.map((ruta) => ({ url: url(ruta) })),
    ...profesionales.docs.map((p) => ({ url: url(urlPerfil(p.slug)), lastModified: p.updatedAt })),
  ]
}
