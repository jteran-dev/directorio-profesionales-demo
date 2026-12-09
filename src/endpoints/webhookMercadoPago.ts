import type { Endpoint } from 'payload'

import { FalloMercadoPago, firmaValida } from '../utilities/mercadopago'
import { procesarCobro, procesarSuscripcion } from '../utilities/sincronizarMembresia'

/**
 * Avisos de Mercado Pago (Webhooks): POST /api/mercadopago/webhook
 * Se configura en Mercado Pago → Tus integraciones → Webhooks, con los eventos
 * "Planes y suscripciones" y "Pagos".
 */
export const webhookMercadoPago: Endpoint = {
  path: '/mercadopago/webhook',
  method: 'post',
  handler: async (req) => {
    const { payload } = req
    const url = new URL(req.url ?? '', 'http://localhost')

    let cuerpo: { type?: string; data?: { id?: string | number } } = {}
    try {
      cuerpo = (await req.json?.()) ?? {}
    } catch {
      // Aviso sin cuerpo JSON
    }

    const tipo = url.searchParams.get('type') || url.searchParams.get('topic') || cuerpo.type || ''
    const idDato = url.searchParams.get('data.id') || url.searchParams.get('id') || String(cuerpo.data?.id ?? '')
    if (!tipo || !idDato) return Response.json({ ok: true })

    const firma = firmaValida(req.headers, idDato)
    if (firma === false) {
      payload.logger.warn(`Mercado Pago: aviso con firma inválida (${tipo} ${idDato})`)
      return Response.json({ error: 'Firma inválida' }, { status: 401 })
    }

    try {
      if (tipo === 'subscription_preapproval') await procesarSuscripcion(payload, idDato)
      else if (tipo === 'subscription_authorized_payment') await procesarCobro(payload, idDato)
      return Response.json({ ok: true })
    } catch (error) {
      // No existe en Mercado Pago (ej: el aviso de prueba del panel): no hay nada que reintentar
      if (error instanceof FalloMercadoPago && error.estadoHttp === 404) {
        payload.logger.warn(`Mercado Pago: aviso de ${tipo} ${idDato} que no existe en Mercado Pago`)
        return Response.json({ ok: true })
      }
      // Error 500: Mercado Pago vuelve a enviar el aviso más tarde
      payload.logger.error({ err: error, msg: `Mercado Pago: no se pudo procesar ${tipo} ${idDato}` })
      return Response.json({ error: 'No se pudo procesar' }, { status: 500 })
    }
  },
}
