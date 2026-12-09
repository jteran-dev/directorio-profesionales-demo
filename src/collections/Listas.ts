import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { campoSlug, slugDesdeNombre } from '../utilities/slugify'
import { slugSinChoques } from '../utilities/slugsDirectorio'

/**
 * Comunas, Servicios y Tipos son listas simples (nombre + slug) que la clienta
 * administra y que alimentan los filtros del directorio. Las tres se crean con
 * la misma función para no repetir código.
 */
const crearLista = (
  slug: string,
  singular: string,
  plural: string,
  descripcion: string,
): CollectionConfig => ({
  slug,
  labels: { singular, plural },
  access: {
    create: authenticated,
    read: anyone,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'slug'],
    group: 'Directorio',
    description: `${descripcion} Arrastra las filas para cambiar el orden en que aparecen en los filtros.`,
  },
  // Permite ordenar a mano (arrastrando en el listado). Los filtros del sitio usan este orden.
  orderable: true,
  defaultSort: '_order',
  hooks: {
    beforeValidate: [slugDesdeNombre],
    // Cada comuna, servicio y tipo tiene su página /profesionales/<slug>: no puede repetir el de otra lista
    beforeChange: [slugSinChoques],
  },
  fields: [
    {
      name: 'nombre',
      label: 'Nombre',
      type: 'text',
      required: true,
      unique: true,
    },
    campoSlug('nombre'),
  ],
})

export const Comunas = crearLista(
  'comunas',
  'Comuna',
  'Comunas',
  'Comunas donde trabajan las profesionales. Alimentan el filtro "Comuna" del directorio.',
)

export const Servicios = crearLista(
  'servicios',
  'Servicio',
  'Servicios',
  'Ej: Maquillaje, Peinado. Alimentan el filtro "Servicio" del directorio.',
)

export const Tipos = crearLista(
  'tipos',
  'Tipo',
  'Tipos',
  'Ej: Novias y madrinas. Alimentan el filtro "Tipo de servicio" del directorio. En las tarjetas se muestra la primera palabra (ej: "Novias").',
)
