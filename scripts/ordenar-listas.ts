/**
 * Asigna el orden manual (campo _order) a las comunas, servicios y tipos que
 * se crearon antes de activar "orderable". Respeta el orden de creación, que es
 * el mismo del Figma. Los registros nuevos reciben su orden solos al crearse.
 *
 * Uso:  npm run payload run scripts/ordenar-listas.ts
 */
import { getPayload } from 'payload'

import config from '../src/payload.config'

const payload = await getPayload({ config })

for (const coleccion of ['comunas', 'servicios', 'tipos'] as const) {
  const { docs } = await payload.find({
    collection: coleccion,
    depth: 0,
    pagination: false,
    sort: 'createdAt',
    where: { _order: { exists: false } },
  })

  // Guardar sin cambios hace que Payload le asigne el siguiente lugar de la lista
  for (const doc of docs) {
    await payload.update({ collection: coleccion, id: doc.id, data: {} })
    payload.logger.info(`${coleccion}: ${doc.nombre}`)
  }
}

process.exit(0)
