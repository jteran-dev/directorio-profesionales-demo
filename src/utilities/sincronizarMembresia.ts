import type { Payload } from 'payload'

import type { Profesionale } from '../payload-types'
import { avisarEquipoMembresia, avisarSuscripcionActiva } from './correosMembresia'
import { esPlan, fechaLarga, formatoPesos, PLANES, type Plan } from './membresia'
import { obtenerCobro, obtenerSuscripcion } from './mercadopago'

/**
 * Traduce lo que informa Mercado Pago a la membresía de la profesional (Paso 7).
 * Siempre se consulta a la API de Mercado Pago: nunca se confía en lo que trae el aviso.
 */

/** Referencia que se guarda en la suscripción: "muac:<id de la profesional>:<plan>" */
export const referenciaSuscripcion = (idProfesional: number, plan: Plan) => `muac:${idProfesional}:${plan}`

const leerReferencia = (referencia?: string | null) => {
  const partes = /^muac:(\d+):([a-z]+)$/.exec(referencia ?? '')
  return partes && esPlan(partes[2]) ? { id: Number(partes[1]), plan: partes[2] } : null
}

const ESTADOS_SUSCRIPCION = ['pending', 'authorized', 'paused', 'cancelled'] as const
type EstadoSuscripcion = (typeof ESTADOS_SUSCRIPCION)[number]
const esEstadoSuscripcion = (v: unknown): v is EstadoSuscripcion =>
  ESTADOS_SUSCRIPCION.includes(v as EstadoSuscripcion)

const NOMBRE_ESTADO: Record<EstadoSuscripcion, string> = {
  pending: 'Esperando tarjeta',
  authorized: 'Activa',
  paused: 'Pausada',
  cancelled: 'Cancelada',
}

/**
 * Cambio de estado de una suscripción (autorizada, pausada, cancelada).
 * `idProfesional`: si se indica, solo se acepta una suscripción de esa profesional.
 */
export const procesarSuscripcion = async (
  payload: Payload,
  idSuscripcion: string,
  { idProfesional }: { idProfesional?: number } = {},
): Promise<Profesionale | null> => {
  const suscripcion = await obtenerSuscripcion(idSuscripcion)
  const referencia = leerReferencia(suscripcion.external_reference)
  if (!referencia || (idProfesional && referencia.id !== idProfesional)) {
    payload.logger.warn(`Mercado Pago: suscripción ${idSuscripcion} sin referencia de muac válida`)
    return null
  }
  if (!esEstadoSuscripcion(suscripcion.status)) return null

  const profesional = await payload
    .findByID({ collection: 'profesionales', id: referencia.id, depth: 0 })
    .catch(() => null)
  if (!profesional) return null

  const actual = profesional.membresia ?? { estado: 'pendiente' as const }
  // Un aviso de otra suscripción no pisa la que está activa
  if (actual.suscripcion && actual.suscripcion !== suscripcion.id && actual.estadoSuscripcion === 'authorized') {
    return profesional
  }

  const recienAutorizada = suscripcion.status === 'authorized' && actual.estadoSuscripcion !== 'authorized'
  const recienDetenida =
    actual.suscripcion === suscripcion.id &&
    actual.estadoSuscripcion === 'authorized' &&
    (suscripcion.status === 'cancelled' || suscripcion.status === 'paused')

  // Sin cambios: no se vuelve a guardar (los avisos de Mercado Pago llegan repetidos)
  if (actual.suscripcion === suscripcion.id && actual.estadoSuscripcion === suscripcion.status) {
    return profesional
  }

  const membresia: NonNullable<Profesionale['membresia']> = {
    ...actual,
    suscripcion: suscripcion.id,
    estadoSuscripcion: suscripcion.status,
    medio: 'mercadopago',
    ...(suscripcion.status === 'authorized' ? { plan: referencia.plan } : {}),
  }

  // Prueba gratis: ingresó su tarjeta y el primer cobro es en el futuro → activa hasta ese día.
  // (Si ya estaba vigente por una transferencia, el primer cobro es su vencimiento y no cambia nada.)
  const primerCobro = suscripcion.auto_recurring?.start_date ? new Date(suscripcion.auto_recurring.start_date) : null
  const conPrimerCobroFuturo = Boolean(primerCobro && primerCobro.getTime() > Date.now())
  const vigente =
    (actual.estado === 'activa' || actual.estado === 'por_vencer') &&
    Boolean(actual.vence && new Date(actual.vence).getTime() > Date.now())
  if (recienAutorizada && conPrimerCobroFuturo && !vigente && primerCobro) {
    membresia.estado = 'activa'
    membresia.vence = primerCobro.toISOString()
    membresia.pruebaUsada = true
  }

  const actualizada = await payload.update({
    collection: 'profesionales',
    id: profesional.id,
    data: { membresia },
    depth: 0,
    context: { desdeMercadoPago: true },
  })

  const monto = suscripcion.auto_recurring?.transaction_amount
  if (recienAutorizada) {
    await avisarSuscripcionActiva(payload, { profesional: actualizada, primerCobro, monto })
    await avisarEquipoMembresia(payload, {
      asunto: 'Nueva suscripción',
      profesional: actualizada,
      filas: [
        ['Plan', PLANES[referencia.plan].nombre],
        ...(monto ? ([['Monto mensual', formatoPesos(monto)]] as [string, string][]) : []),
        ...(primerCobro ? ([['Primer cobro', fechaLarga(primerCobro)]] as [string, string][]) : []),
      ],
    })
  } else if (recienDetenida) {
    await avisarEquipoMembresia(payload, {
      asunto: `Suscripción ${NOMBRE_ESTADO[suscripcion.status].toLowerCase()}`,
      profesional: actualizada,
      filas: [
        ['Estado', NOMBRE_ESTADO[suscripcion.status]],
        ['Membresía pagada hasta', actualizada.membresia?.vence ? fechaLarga(actualizada.membresia.vence) : '—'],
      ],
    })
  }

  return actualizada
}

/**
 * Cobro mensual de una suscripción. Si quedó aprobado se registra en Pagos (y eso extiende la
 * membresía). El N° de operación es único: un aviso repetido no la extiende dos veces.
 */
export const procesarCobro = async (payload: Payload, idCobro: string) => {
  const cobro = await obtenerCobro(idCobro)
  if (!cobro.preapproval_id) return null

  const suscripcion = await obtenerSuscripcion(cobro.preapproval_id)
  const referencia = leerReferencia(suscripcion.external_reference)
  if (!referencia) return null

  const estadoPago = cobro.payment?.status
  const estado =
    estadoPago === 'approved'
      ? ('aprobado' as const)
      : estadoPago === 'rejected' || estadoPago === 'cancelled'
        ? ('rechazado' as const)
        : ('pendiente' as const)

  const idExterno = `mp-${cobro.id}`
  const { docs } = await payload.find({
    collection: 'pagos',
    where: { idExterno: { equals: idExterno } },
    limit: 1,
    depth: 0,
  })
  const anterior = docs[0]
  if (anterior && anterior.estado === estado) return anterior

  const monto = Number(cobro.transaction_amount ?? suscripcion.auto_recurring?.transaction_amount ?? 0)
  const detalle = `Cobro ${cobro.id} de la suscripción ${suscripcion.id}${
    cobro.payment?.status_detail ? ` (${cobro.payment.status_detail})` : ''
  }`

  const pago = anterior
    ? await payload.update({ collection: 'pagos', id: anterior.id, data: { estado, detalle }, depth: 0 })
    : await payload.create({
        collection: 'pagos',
        depth: 0,
        data: {
          profesional: referencia.id,
          plan: referencia.plan,
          monto,
          meses: 1,
          medio: 'mercadopago',
          estado,
          fecha: cobro.debit_date || cobro.date_created || new Date().toISOString(),
          idExterno,
          detalle,
        },
      })

  if (estado === 'rechazado') {
    const profesional = await payload
      .findByID({ collection: 'profesionales', id: referencia.id, depth: 0 })
      .catch(() => null)
    if (profesional) {
      await avisarEquipoMembresia(payload, {
        asunto: 'Cobro rechazado',
        profesional,
        filas: [
          ['Monto', formatoPesos(monto)],
          ['Motivo', cobro.payment?.status_detail || '—'],
          ['Vence el', profesional.membresia?.vence ? fechaLarga(profesional.membresia.vence) : '—'],
        ],
      })
    }
  }

  return pago
}
