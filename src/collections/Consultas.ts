import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'

/** Tipos de consulta: de qué página llegó */
export const TIPOS_CONSULTA = [
  { label: 'Giftcard', value: 'giftcard' },
  { label: 'Clase grupal', value: 'clase_grupal' },
] as const

export type TipoConsulta = (typeof TIPOS_CONSULTA)[number]['value']

/**
 * Consultas que llegan desde las páginas Giftcards y Clases grupales (Paso 10).
 * El formulario público las crea desde el servidor; aquí todo queda restringido a la administradora.
 */
export const Consultas: CollectionConfig = {
  slug: 'consultas',
  labels: { singular: 'Consulta', plural: 'Consultas' },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'tipo', 'email', 'estado', 'createdAt'],
    listSearchableFields: ['nombre', 'email', 'telefono'],
    group: 'Consultas',
    description: 'Mensajes de Giftcards y Clases grupales. Cada una también llega por correo.',
  },
  defaultSort: '-createdAt',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'nombre',
          label: 'Nombre completo',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'tipo',
          label: 'Consulta por',
          type: 'select',
          required: true,
          options: [...TIPOS_CONSULTA],
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'email',
          label: 'Correo electrónico',
          type: 'email',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'telefono',
          label: 'Teléfono',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'mensaje',
      label: 'Mensaje',
      type: 'textarea',
      required: true,
      admin: { rows: 6 },
    },
    {
      name: 'aceptaPrivacidad',
      label: 'Aceptó la Política de privacidad',
      type: 'checkbox',
      admin: { readOnly: true },
    },

    // Barra lateral
    {
      name: 'estado',
      label: 'Estado',
      type: 'select',
      required: true,
      defaultValue: 'nueva',
      options: [
        { label: 'Nueva', value: 'nueva' },
        { label: 'Respondida', value: 'respondida' },
        { label: 'Cerrada', value: 'cerrada' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'notas',
      label: 'Notas internas',
      type: 'textarea',
      admin: { position: 'sidebar' },
    },
  ],
}
