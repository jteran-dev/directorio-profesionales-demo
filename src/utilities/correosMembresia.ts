import type { Payload } from 'payload'

import type { Pago, Profesionale } from '../payload-types'
import { avisarEquipo, enviarCorreo, plantillaAviso } from './correo'
import { getServerSideURL } from './getURL'
import { esPlan, fechaLarga, formatoPesos, PLANES, rutaPagoMembresia } from './membresia'
import { escaparHtml } from './validaciones'

/**
 * Correos de la membresía (Paso 7): link de pago, comprobante, aviso de vencimiento y vencida.
 * Mientras no se configure el servicio de correo, Payload los escribe en el registro del servidor.
 */

const enlacePago = (profesional: Profesionale) =>
  profesional.membresia?.tokenPago ? `${getServerSideURL()}${rutaPagoMembresia(profesional.membresia.tokenPago)}` : null

const nombrePlan = (plan: unknown) => (esPlan(plan) ? PLANES[plan].nombre : '—')

const destinatario = (profesional: Profesionale) => profesional.email?.trim() || null

const enviar = async (payload: Payload, profesional: Profesionale, asunto: string, html: string) => {
  const para = destinatario(profesional)
  if (!para) {
    payload.logger.warn(`Membresía: ${profesional.nombre} no tiene correo; no se envió "${asunto}"`)
    return false
  }
  return enviarCorreo(payload, { para, asunto, html })
}

const boton = (url: string, texto: string) =>
  `<a href="${url}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#3e64f0;color:#fff;text-decoration:none;font-weight:bold">${texto}</a>`

/** Link para elegir plan y pagar (al aprobar la postulación o al reenviarlo desde el panel) */
export const enviarEnlacePago = async (payload: Payload, profesional: Profesionale) => {
  const url = enlacePago(profesional)
  if (!url) return false
  const nombre = escaparHtml(profesional.nombre.split(' ')[0])
  return enviar(
    payload,
    profesional,
    'Activa tu membresía en muac',
    plantillaAviso(
      `¡Hola ${nombre}! Ya puedes activar tu perfil en muac`,
      [
        ['Plan Completo', 'Perfil, difusión y reserva en línea con tu agenda'],
        ['Plan Básico', 'Perfil y difusión'],
      ],
      `Elige tu plan y activa tu membresía con Mercado Pago:<br><br>${boton(url, 'Elegir plan y pagar')}<br><br>Si el botón no funciona, copia este enlace: ${url}`,
    ),
  )
}

/** Comprobante cuando un pago queda aprobado */
export const avisarPagoRecibido = async (
  payload: Payload,
  { profesional, pago, vence }: { profesional: Profesionale; pago: Pago; vence: Date },
) =>
  enviar(
    payload,
    profesional,
    'Recibimos tu pago · muac',
    plantillaAviso(
      '¡Gracias! Tu membresía está activa',
      [
        ['Profesional', escaparHtml(profesional.nombre)],
        ['Plan', nombrePlan(pago.plan || profesional.membresia?.plan)],
        ['Monto', formatoPesos(Number(pago.monto) || 0)],
        ['Fecha', fechaLarga(pago.fecha)],
        ['Vigente hasta', fechaLarga(vence)],
        ['N° de operación', escaparHtml(String(pago.idExterno || pago.id))],
      ],
      'Guarda este correo como comprobante.',
    ),
  )

/** Aviso unos días antes del vencimiento */
export const avisarVencimientoProximo = async (payload: Payload, profesional: Profesionale) => {
  const url = enlacePago(profesional)
  const conSuscripcion = profesional.membresia?.estadoSuscripcion === 'authorized'
  const vence = profesional.membresia?.vence ? fechaLarga(profesional.membresia.vence) : '—'
  return enviar(
    payload,
    profesional,
    conSuscripcion ? 'Tu membresía se renueva pronto · muac' : 'Tu membresía vence pronto · muac',
    plantillaAviso(
      conSuscripcion ? 'Tu membresía se renueva pronto' : 'Tu membresía está por vencer',
      [
        ['Plan', nombrePlan(profesional.membresia?.plan)],
        ['Vence el', vence],
      ],
      conSuscripcion
        ? 'Mercado Pago hará el cobro mensual de forma automática. No tienes que hacer nada.'
        : url
          ? `Para que tu perfil siga publicado, renueva tu membresía:<br><br>${boton(url, 'Renovar membresía')}`
          : 'Escríbenos para renovar tu membresía.',
    ),
  )
}

/** Aviso cuando la membresía venció y el perfil salió del sitio */
export const avisarMembresiaVencida = async (payload: Payload, profesional: Profesionale) => {
  const url = enlacePago(profesional)
  return enviar(
    payload,
    profesional,
    'Tu membresía venció · muac',
    plantillaAviso(
      'Tu membresía venció',
      [
        ['Profesional', escaparHtml(profesional.nombre)],
        ['Plan', nombrePlan(profesional.membresia?.plan)],
      ],
      `Tu perfil ya no aparece en muac. ${url ? `Puedes reactivarlo cuando quieras:<br><br>${boton(url, 'Reactivar membresía')}` : 'Escríbenos para reactivarlo.'}`,
    ),
  )
}

/** Confirmación cuando la profesional autoriza la suscripción en Mercado Pago */
export const avisarSuscripcionActiva = async (
  payload: Payload,
  { profesional, primerCobro, monto }: { profesional: Profesionale; primerCobro: Date | null; monto?: number },
) =>
  enviar(
    payload,
    profesional,
    'Tu suscripción a muac está activa',
    plantillaAviso(
      '¡Listo! Tu suscripción quedó activa',
      [
        ['Profesional', escaparHtml(profesional.nombre)],
        ['Plan', nombrePlan(profesional.membresia?.plan)],
        ...(monto ? ([['Monto mensual', formatoPesos(monto)]] as [string, string][]) : []),
        ...(primerCobro && primerCobro.getTime() > Date.now()
          ? ([['Primer cobro', fechaLarga(primerCobro)]] as [string, string][])
          : []),
      ],
      primerCobro && primerCobro.getTime() > Date.now()
        ? 'No se te cobrará nada hasta la fecha del primer cobro. Después, Mercado Pago cobrará cada mes de forma automática. Puedes cancelar cuando quieras escribiéndonos.'
        : 'Mercado Pago cobrará cada mes de forma automática. Te enviaremos un comprobante con cada pago.',
    ),
  )

/** Aviso al equipo muac por cambios de la membresía (suscripción nueva, cancelada, cobro rechazado) */
export const avisarEquipoMembresia = async (
  payload: Payload,
  { asunto, profesional, filas }: { asunto: string; profesional: Pick<Profesionale, 'id' | 'nombre'>; filas: [string, string][] },
) =>
  avisarEquipo(payload, {
    asunto: `${asunto} · ${profesional.nombre}`,
    html: plantillaAviso(
      asunto,
      [['Profesional', escaparHtml(profesional.nombre)], ...filas],
      `<a href="${getServerSideURL()}/admin/collections/profesionales/${profesional.id}">Ver ficha en el panel</a>`,
    ),
  })
