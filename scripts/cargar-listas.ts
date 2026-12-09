/**
 * Carga las listas iniciales del directorio (comunas, servicios y tipos).
 * Se puede correr varias veces: si un valor ya existe, lo salta.
 *
 * Uso:  npm run payload run scripts/cargar-listas.ts
 */
import { getPayload } from 'payload'

import config from '../src/payload.config'
import { slugify } from '../src/utilities/slugify'

const listas: Record<'comunas' | 'servicios' | 'tipos', string[]> = {
  comunas: [
    'Las Condes',
    'Vitacura',
    'Colina / Chicureo',
    'Providencia',
    'Lo Barnechea',
    'Ñuñoa',
    'Rancagua',
    'Curicó',
    'Viña del Mar',
    'Zapallar',
  ],
  servicios: ['Maquillaje', 'Peinado'],
  tipos: ['Editorial · fotos', 'Social · invitada', 'Novias y madrinas'],
}

const payload = await getPayload({ config })

for (const [coleccion, nombres] of Object.entries(listas) as [keyof typeof listas, string[]][]) {
  for (const nombre of nombres) {
    const existe = await payload.find({
      collection: coleccion,
      where: { nombre: { equals: nombre } },
      limit: 1,
    })

    if (existe.totalDocs > 0) {
      payload.logger.info(`= ${coleccion}: ${nombre} (ya existía)`)
      continue
    }

    await payload.create({
      collection: coleccion,
      data: { nombre, slug: slugify(nombre) },
    })
    payload.logger.info(`+ ${coleccion}: ${nombre}`)
  }
}

process.exit(0)
