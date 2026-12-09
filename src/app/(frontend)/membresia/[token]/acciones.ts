'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { getServerSideURL } from '@/utilities/getURL'
import { ipDelVisitante, permitirEnvio } from '@/utilities/limiteEnvios'
import { esPlan, PLANES, rutaPagoMembresia } from '@/utilities/membresia'
import {
  condicionesMembresia,
  fechaPrimerCobro,
  profesionalPorToken,
} from '@/utilities/membresiaPorToken'
import { crearSuscripcion, FalloMercadoPago, mercadoPagoConfigurado } from '@/utilities/mercadopago'
import { referenciaSuscripcion } from '@/utilities/sincronizarMembresia'
import { esEmailValido } from '@/utilities/validaciones'

export type DatosSuscripcion = {
  token: string
  plan: string
  email: string
  acepta: boolean
}

export type ResultadoSuscripcion =
  | { ok: true; url: string }
  | { ok: false; mensaje: string; campo?: 'plan' | 'email' | 'acepta' }

const SIN_CONEXION =
  'No pudimos conectarnos con Mercado Pago en este momento. Inténtalo de nuevo en unos minutos.'

/**
 * Crea la suscripción mensual en Mercado Pago y devuelve el link donde la profesional ingresa su
 * tarjeta. La membresía se activa cuando Mercado Pago avisa que la suscripción quedó autorizada.
 */
export async function iniciarSuscripcion(datos: DatosSuscripcion): Promise<ResultadoSuscripcion> {
  if (!permitirEnvio(`membresia:${await ipDelVisitante()}`, 6)) {
    return { ok: false, mensaje: 'Hiciste varios intentos seguidos. Espera unos minutos e inténtalo de nuevo.' }
  }
  if (!mercadoPagoConfigurado()) {
    return { ok: false, mensaje: 'El pago en línea no está disponible en este momento. Escríbenos por WhatsApp.' }
  }

  const profesional = await profesionalPorToken(datos.token)
  if (!profesional) return { ok: false, mensaje: 'Este link de pago no es válido. Pídenos uno nuevo.' }
  if (profesional.membresia?.estadoSuscripcion === 'authorized') {
    return { ok: false, mensaje: 'Ya tienes una suscripción activa. Recarga la página para ver su estado.' }
  }

  if (!esPlan(datos.plan)) return { ok: false, mensaje: 'Elige un plan.', campo: 'plan' }
  const email = String(datos.email ?? '').trim().toLowerCase()
  if (!esEmailValido(email)) {
    return { ok: false, mensaje: 'Ingresa el correo de tu cuenta de Mercado Pago.', campo: 'email' }
  }
  if (datos.acepta !== true) {
    return { ok: false, mensaje: 'Debes aceptar las condiciones para continuar.', campo: 'acepta' }
  }

  const { precios, diasPrueba } = await condicionesMembresia()
  const primerCobro = fechaPrimerCobro(profesional, diasPrueba)
  const payload = await getPayload({ config: configPromise })

  try {
    const suscripcion = await crearSuscripcion({
      referencia: referenciaSuscripcion(profesional.id, datos.plan),
      motivo: `Membresía muac · ${PLANES[datos.plan].nombre}`,
      email,
      monto: precios[datos.plan],
      inicio: primerCobro?.fecha,
      urlRegreso: `${getServerSideURL()}${rutaPagoMembresia(datos.token)}/listo`,
    })
    if (!suscripcion.init_point) throw new FalloMercadoPago('Mercado Pago no entregó el link de pago')

    await payload.update({
      collection: 'profesionales',
      id: profesional.id,
      depth: 0,
      data: {
        // Si no tenía correo, queda el de Mercado Pago para los avisos de la membresía
        ...(profesional.email ? {} : { email }),
        membresia: {
          ...profesional.membresia,
          estado: profesional.membresia?.estado ?? 'pendiente',
          suscripcion: suscripcion.id,
          estadoSuscripcion: 'pending',
        },
      },
    })

    return { ok: true, url: suscripcion.init_point }
  } catch (error) {
    payload.logger.error({
      msg: `Mercado Pago: no se pudo crear la suscripción de ${profesional.nombre}`,
      detalle:
        error instanceof FalloMercadoPago
          ? { mensaje: error.message, estado: error.estadoHttp, detalle: error.detalle }
          : String(error),
    })
    if (error instanceof FalloMercadoPago && error.estadoHttp && error.estadoHttp < 500) {
      return {
        ok: false,
        mensaje:
          'Mercado Pago no aceptó la suscripción. Revisa que el correo sea el de tu cuenta de Mercado Pago e inténtalo de nuevo. Si el problema sigue, escríbenos.',
      }
    }
    return { ok: false, mensaje: SIN_CONEXION }
  }
}
