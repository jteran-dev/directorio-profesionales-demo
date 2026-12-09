/**
 * Borra los datos de MUESTRA: profesionales con ID de Reservo "MUESTRA", sus fotos y el equipo de Nosotros
 * si sus fotos también eran de muestra. Usar cuando la clienta cargue las profesionales reales.
 *
 * Uso:  npx payload run scripts/borrar-muestra.ts
 */
import { getPayload } from 'payload'

import config from '../src/payload.config'

const payload = await getPayload({ config })

// Muestras (ID de Reservo "MUESTRA")
const { docs } = await payload.find({
  collection: 'profesionales',
  where: { reservoId: { equals: 'MUESTRA' } },
  depth: 0,
  pagination: false,
})

const fotos = new Set<number>()
for (const p of docs) {
  if (typeof p.foto === 'number') fotos.add(p.foto)
  for (const g of (p.galeria as number[] | null) ?? []) if (typeof g === 'number') fotos.add(g)
  // Sus pagos de membresía de prueba (si los hay) se borran antes, porque quedan ligados a la ficha
  await payload.delete({ collection: 'pagos', where: { profesional: { equals: p.id } } })
  await payload.delete({ collection: 'profesionales', id: p.id })
  payload.logger.info(`- ${p.nombre}`)
}

// Equipo de Nosotros: solo se borra si todas sus fotos son de muestra (alt "Foto de muestra" o usadas arriba)
const nosotros = await payload.findGlobal({ slug: 'nosotros', depth: 1 })
const equipo = nosotros.equipo ?? []
const esMuestra = (e: (typeof equipo)[number]) =>
  typeof e.foto === 'object' && e.foto !== null && (e.nombre === 'Nombre Apellido' || fotos.has(e.foto.id))
if (equipo.length && equipo.every(esMuestra)) {
  for (const e of equipo) if (typeof e.foto === 'object' && e.foto) fotos.add(e.foto.id)
  await payload.updateGlobal({ slug: 'nosotros', data: { equipo: [] } })
  payload.logger.info('- Equipo de muestra en Nosotros')
}

for (const id of fotos) {
  await payload.delete({ collection: 'media', id }).catch(() => undefined)
}
payload.logger.info(`Listo: ${docs.length} profesionales y ${fotos.size} fotos de muestra borradas`)
process.exit(0)
