import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'

/** Resultado de cada intento de reserva desde el sitio */
export const RESULTADOS_RESERVA = [
  { label: 'Confirmada', value: 'confirmada' },
  { label: 'Hora ya tomada', value: 'hora_tomada' },
  { label: 'Error de Reservo', value: 'error' },
] as const

export type ResultadoReserva = (typeof RESULTADOS_RESERVA)[number]['value']

/**
 * Registro de las reservas hechas desde el sitio (Paso 5). La reserva real vive en Reservo:
 * aquí queda el historial para revisar qué pasó con cada intento. Lo crea el servidor;
 * en el panel es solo de lectura.
 */
export const Reservas: CollectionConfig = {
  slug: 'reservas',
  labels: { singular: 'Reserva', plural: 'Reservas' },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'profesional', 'servicio', 'fechaHora', 'resultado', 'createdAt'],
    listSearchableFields: ['nombre', 'email', 'telefono', 'citaReservo'],
    group: 'Directorio',
    description:
      'Historial de las reservas hechas desde el sitio. Para cambiar o cancelar una hora, hazlo en Reservo: los cambios aquí no se envían a Reservo.',
  },
  defaultSort: '-createdAt',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'resultado',
          label: 'Resultado',
          type: 'select',
          required: true,
          options: [...RESULTADOS_RESERVA],
          admin: { width: '33%', readOnly: true },
        },
        {
          name: 'profesional',
          label: 'Profesional',
          type: 'relationship',
          relationTo: 'profesionales',
          admin: { width: '33%', readOnly: true },
        },
        {
          name: 'citaReservo',
          label: 'N° de cita en Reservo',
          type: 'text',
          admin: { width: '33%', readOnly: true },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'servicio',
          label: 'Servicio',
          type: 'text',
          admin: { width: '33%', readOnly: true },
        },
        {
          name: 'fechaHora',
          label: 'Fecha y hora',
          type: 'date',
          admin: {
            width: '33%',
            readOnly: true,
            date: { pickerAppearance: 'dayAndTime', displayFormat: "d 'de' MMMM yyyy, HH:mm" },
          },
        },
        {
          name: 'modalidad',
          label: 'Modalidad',
          type: 'select',
          options: [
            { label: 'En local', value: 'local' },
            { label: 'A domicilio', value: 'domicilio' },
          ],
          admin: { width: '33%', readOnly: true },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'nombre', label: 'Nombre', type: 'text', required: true, admin: { width: '33%', readOnly: true } },
        { name: 'email', label: 'Correo', type: 'email', admin: { width: '33%', readOnly: true } },
        { name: 'telefono', label: 'Teléfono', type: 'text', admin: { width: '33%', readOnly: true } },
      ],
    },
    { name: 'direccion', label: 'Dirección', type: 'text', admin: { readOnly: true } },
    {
      name: 'detalle',
      label: 'Detalle técnico',
      type: 'textarea',
      admin: {
        readOnly: true,
        description: 'Solo cuando Reservo respondió con un error: lo que respondió, para revisarlo.',
        condition: (datos) => datos?.resultado !== 'confirmada',
      },
    },
  ],
}
