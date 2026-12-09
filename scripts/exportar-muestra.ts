/**
 * Exporta los datos de MUESTRA de la base local (profesionales con ID de Reservo "MUESTRA",
 * sus fotos y el equipo de Nosotros) para cargarlos en otro servidor con importar-muestra.ts.
 *
 * Uso (en el PC):  $env:CARPETA_MUESTRA='C:\ruta\salida'; npx payload run scripts/exportar-muestra.ts
 * Deja datos.json y la carpeta media/ con las fotos originales (los tamaños se regeneran al importar).
 */
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'

import config from '../src/payload.config'

const salida = process.env.CARPETA_MUESTRA
if (!salida) throw new Error('Falta CARPETA_MUESTRA')
fs.mkdirSync(path.join(salida, 'media'), { recursive: true })

const payload = await getPayload({ config })
const carpetaMedia = path.resolve(process.cwd(), 'public/media')

type MediaDoc = { id: number; filename?: string | null; alt?: string | null; focalX?: number | null; focalY?: number | null }
const medias = new Map<number, MediaDoc>()
const registrar = (valor: unknown): number | null => {
  if (!valor || typeof valor !== 'object') return null
  const m = valor as MediaDoc
  if (!m.id || !m.filename) return null
  medias.set(m.id, m)
  return m.id
}
const slugs = (valores: unknown) =>
  ((valores as { slug?: string }[] | null) ?? []).map((v) => v?.slug).filter(Boolean)

const { docs } = await payload.find({
  collection: 'profesionales',
  where: { reservoId: { equals: 'MUESTRA' } },
  depth: 1,
  pagination: false,
  sort: 'createdAt',
})

const profesionales = docs.map((p) => ({
  nombre: p.nombre,
  slug: p.slug,
  foto: registrar(p.foto),
  instagram: p.instagram,
  descripcion: p.descripcion,
  comunas: slugs(p.comunas),
  servicios: slugs(p.servicios),
  modalidad: p.modalidad,
  tipos: slugs(p.tipos),
  galeria: ((p.galeria as unknown[]) ?? []).map(registrar).filter(Boolean),
  reservoId: p.reservoId,
  reservoUrl: p.reservoUrl,
  activa: p.activa,
  destacada: p.destacada,
  membresia: p.membresia,
}))

const nosotros = await payload.findGlobal({ slug: 'nosotros', depth: 1 })
const equipo = (nosotros.equipo ?? []).map((e) => ({ nombre: e.nombre, cargo: e.cargo, foto: registrar(e.foto) }))

for (const m of medias.values()) {
  fs.copyFileSync(path.join(carpetaMedia, m.filename!), path.join(salida, 'media', m.filename!))
}

fs.writeFileSync(
  path.join(salida, 'datos.json'),
  JSON.stringify({ medias: [...medias.values()], profesionales, equipo }, null, 1),
)
payload.logger.info(`Exportado: ${profesionales.length} profesionales, ${equipo.length} del equipo, ${medias.size} fotos`)
process.exit(0)
