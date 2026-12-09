import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { DIAS_GRACIA, MS_DIA, OPCIONES_PLAN, sumarMeses } from '../utilities/membresia'
import { avisarPagoRecibido } from '../utilities/correosMembresia'

export const MEDIOS_PAGO = [
  { label: 'Mercado Pago (suscripción)', value: 'mercadopago' },
  { label: 'Transferencia', value: 'transferencia' },
  { label: 'Otro', value: 'otro' },
] as const

export const ESTADOS_PAGO = [
  { label: 'Aprobado', value: 'aprobado' },
  { label: 'Rechazado', value: 'rechazado' },
  { label: 'Pendiente', value: 'pendiente' },
] as const

/**
 * Cuando un pago queda aprobado, extiende la membresía de la profesional por los meses pagados
 * y la deja Activa.
 * Solo corre una vez por pago (al crearse aprobado o al pasar a aprobado).
 */
const extenderMembresia: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  const recienAprobado = doc.estado === 'aprobado' && (operation === 'create' || previousDoc?.estado !== 'aprobado')
  if (!recienAprobado || !doc.profesional) return doc

  const { payload } = req
  const idProfesional = typeof doc.profesional === 'object' ? doc.profesional.id : doc.profesional
  const profesional = await payload.findByID({ collection: 'profesionales', id: idProfesional, depth: 0, req })

  // Se extiende desde su vencimiento si sigue vigente o está en los días de gracia (así el cobro
  // mensual de Mercado Pago no corre la fecha); si venció hace más, desde hoy.
  const ahora = Date.now()
  const venceActual = profesional.membresia?.vence ? new Date(profesional.membresia.vence).getTime() : 0
  const desde = new Date(venceActual > ahora - DIAS_GRACIA * MS_DIA ? venceActual : ahora)
  const nuevoVence = sumarMeses(desde, Math.max(1, Number(doc.meses) || 1))

  await payload.update({
    collection: 'profesionales',
    id: idProfesional,
    req,
    context: { desdePago: true },
    data: {
      membresia: {
        ...profesional.membresia,
        estado: nuevoVence.getTime() - ahora > 0 ? 'activa' : 'vencida',
        vence: nuevoVence.toISOString(),
        plan: doc.plan || profesional.membresia?.plan,
        medio: doc.medio,
      },
    },
  })

  // Guarda hasta cuándo quedó pagada (sin volver a ejecutar este hook)
  await payload.update({
    collection: 'pagos',
    id: doc.id,
    req,
    context: { sinExtender: true },
    data: { pagadoHasta: nuevoVence.toISOString() },
  })

  if (!req.context?.sinCorreo) {
    await avisarPagoRecibido(payload, { profesional, pago: doc, vence: nuevoVence })
  }
  payload.logger.info(
    `Membresía de ${profesional.nombre} extendida hasta ${nuevoVence.toISOString().slice(0, 10)} (${Math.round((nuevoVence.getTime() - ahora) / MS_DIA)} días)`,
  )
  return doc
}

/**
 * Historial de pagos de la membresía. Los de Mercado Pago los registra el sitio solo; los de
 * transferencia se agregan a mano ("Crear nuevo") y activan la membresía al guardarlos.
 */
export const Pagos: CollectionConfig = {
  slug: 'pagos',
  labels: { singular: 'Pago', plural: 'Pagos de membresía' },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'detalleTitulo',
    defaultColumns: ['profesional', 'monto', 'medio', 'estado', 'fecha', 'pagadoHasta'],
    group: 'Directorio',
    description:
      'Pagos de membresía. Para activar a una profesional que pagó por transferencia, crea un pago Aprobado: la membresía se extiende sola.',
  },
  defaultSort: '-fecha',
  hooks: {
    afterChange: [
      async (args) => (args.req.context?.sinExtender ? args.doc : extenderMembresia(args)),
    ],
  },
  fields: [
    {
      name: 'detalleTitulo',
      type: 'text',
      admin: { hidden: true },
      hooks: {
        beforeChange: [
          ({ siblingData }) =>
            `Pago ${siblingData?.monto ? `$${Number(siblingData.monto).toLocaleString('es-CL')}` : ''} · ${siblingData?.medio ?? ''}`.trim(),
        ],
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'profesional',
          label: 'Profesional',
          type: 'relationship',
          relationTo: 'profesionales',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'plan',
          label: 'Plan',
          type: 'select',
          options: OPCIONES_PLAN,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'monto',
          label: 'Monto ($)',
          type: 'number',
          required: true,
          min: 0,
          admin: { width: '25%' },
        },
        {
          name: 'meses',
          label: 'Meses que paga',
          type: 'number',
          required: true,
          min: 1,
          max: 12,
          defaultValue: 1,
          admin: { width: '25%' },
        },
        {
          name: 'medio',
          label: 'Medio de pago',
          type: 'select',
          required: true,
          defaultValue: 'transferencia',
          options: [...MEDIOS_PAGO],
          admin: { width: '25%' },
        },
        {
          name: 'estado',
          label: 'Estado',
          type: 'select',
          required: true,
          defaultValue: 'aprobado',
          options: [...ESTADOS_PAGO],
          admin: { width: '25%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'fecha',
          label: 'Fecha del pago',
          type: 'date',
          required: true,
          defaultValue: () => new Date().toISOString(),
          admin: { width: '50%', date: { pickerAppearance: 'dayOnly', displayFormat: 'dd-MM-yyyy' } },
        },
        {
          name: 'pagadoHasta',
          label: 'Membresía pagada hasta',
          type: 'date',
          admin: {
            width: '50%',
            readOnly: true,
            date: { pickerAppearance: 'dayOnly', displayFormat: 'dd-MM-yyyy' },
            description: 'Se completa solo al aprobar el pago.',
          },
        },
      ],
    },
    {
      name: 'idExterno',
      label: 'N° de operación',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        description: 'Mercado Pago: se completa solo. Transferencia: opcional (N° del comprobante).',
      },
    },
    {
      name: 'detalle',
      label: 'Notas',
      type: 'textarea',
      admin: { rows: 2 },
    },
  ],
}
