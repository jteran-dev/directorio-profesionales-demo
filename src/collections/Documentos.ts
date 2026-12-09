import type { CollectionConfig } from 'payload'
import path from 'path'
import { fileURLToPath } from 'url'

import { authenticated } from '../access/authenticated'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/**
 * Adjuntos de las postulaciones (CV, portafolio).
 * Tienen datos personales, por eso se guardan FUERA de /public y solo se
 * descargan con sesión iniciada en el panel.
 */
export const Documentos: CollectionConfig = {
  slug: 'documentos',
  labels: { singular: 'Documento', plural: 'Documentos' },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    group: 'Postulaciones',
    description: 'Adjuntos de las postulaciones. Son privados: solo se descargan desde el panel.',
  },
  upload: {
    staticDir: path.resolve(dirname, '../../private/documentos'),
    mimeTypes: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
  fields: [],
}
