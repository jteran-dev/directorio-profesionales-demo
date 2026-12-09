/**
 * Carga los datos de MUESTRA exportados con exportar-muestra.ts (profesionales, fotos y equipo de Nosotros).
 * Las profesionales quedan con ID de Reservo "MUESTRA": se borran todas juntas con borrar-muestra.ts.
 *
 * Uso (en el servidor):  CARPETA_MUESTRA=/ruta npx payload run scripts/importar-muestra.ts
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'

import config from '../src/payload.config'

const carpeta = process.env.CARPETA_MUESTRA
if (!carpeta) throw new Error('Falta CARPETA_MUESTRA')

type Datos = {
  medias: { id: number; filename: string; alt?: string | null; focalX?: number | null; focalY?: number | null }[]
  profesionales: Record<string, unknown>[]
  equipo: { nombre: string; cargo?: string | null; foto: number | null }[]
}
const datos: Datos = JSON.parse(fs.readFileSync(path.join(carpeta, 'datos.json'), 'utf8'))
const payload = await getPayload({ config })

const yaHay = await payload.count({ collection: 'profesionales', where: { reservoId: { equals: 'MUESTRA' } } })
if (yaHay.totalDocs > 0) {
  payload.logger.warn(`Ya hay ${yaHay.totalDocs} profesionales de muestra: no se importa de nuevo`)
  process.exit(0)
}

// 1. Fotos: se suben de nuevo (Payload genera los tamaños) y se guarda la equivalencia de IDs
const idMedia = new Map<number, number>()
for (const m of datos.medias) {
  const nueva = await payload.create({
    collection: 'media',
    data: { alt: m.alt || 'Foto de muestra', focalX: m.focalX ?? undefined, focalY: m.focalY ?? undefined },
    filePath: path.join(carpeta, 'media', m.filename),
  })
  idMedia.set(m.id, nueva.id)
}
payload.logger.info(`Fotos: ${idMedia.size}`)

// 2. Listas del servidor por slug
const idsPorSlug = async (coleccion: 'comunas' | 'servicios' | 'tipos') => {
  const { docs } = await payload.find({ collection: coleccion, depth: 0, pagination: false })
  return new Map(docs.map((d) => [d.slug as string, d.id]))
}
const listas = { comunas: await idsPorSlug('comunas'), servicios: await idsPorSlug('servicios'), tipos: await idsPorSlug('tipos') }
const mapear = (coleccion: keyof typeof listas, valores: unknown) =>
  ((valores as string[]) ?? []).map((s) => listas[coleccion].get(s)).filter((id): id is number => Boolean(id))
const media = (id: unknown) => (typeof id === 'number' ? idMedia.get(id) : undefined)

// 3. Profesionales
for (const p of datos.profesionales) {
  await payload.create({
    collection: 'profesionales',
    data: {
      ...p,
      foto: media(p.foto),
      galeria: ((p.galeria as number[]) ?? []).map(media).filter(Boolean),
      comunas: mapear('comunas', p.comunas),
      servicios: mapear('servicios', p.servicios),
      tipos: mapear('tipos', p.tipos),
    } as never,
  })
  payload.logger.info(`+ ${p.nombre}`)
}

// 4. Equipo de Nosotros (el resto de textos del global no se toca)
if (datos.equipo.length) {
  await payload.updateGlobal({
    slug: 'nosotros',
    data: { equipo: datos.equipo.map((e) => ({ nombre: e.nombre, cargo: e.cargo, foto: media(e.foto) })) } as never,
    context: { disableRevalidate: true },
  })
  payload.logger.info(`Equipo: ${datos.equipo.length}`)
}

process.exit(0)
