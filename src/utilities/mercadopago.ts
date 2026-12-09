import crypto from 'crypto'

/**
 * Cliente de la API de Mercado Pago para las suscripciones de la membresía (solo servidor).
 *
 * Variables de entorno:
 * - MERCADOPAGO_ACCESS_TOKEN: Access Token (de prueba en el PC y en staging; de producción en muac.cl).
 * - MERCADOPAGO_WEBHOOK_SECRET: clave secreta de Webhooks (Tus integraciones → Webhooks).
 */

const BASE = 'https://api.mercadopago.com'

export class FalloMercadoPago extends Error {
  constructor(
    mensaje: string,
    public estadoHttp?: number,
    public detalle?: unknown,
  ) {
    super(mensaje)
    this.name = 'FalloMercadoPago'
  }
}

const token = () => process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() || ''

export const mercadoPagoConfigurado = () => Boolean(token())

async function pedir<T>(ruta: string, metodo: 'GET' | 'POST' | 'PUT' = 'GET', cuerpo?: unknown): Promise<T> {
  if (!token()) throw new FalloMercadoPago('Falta MERCADOPAGO_ACCESS_TOKEN en el .env')

  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token()}`,
        Accept: 'application/json',
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
        // Evita duplicados si se reintenta la misma creación
        ...(metodo === 'POST' ? { 'X-Idempotency-Key': crypto.randomUUID() } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    })
  } catch (error) {
    throw new FalloMercadoPago('Mercado Pago no respondió a tiempo', undefined, String(error))
  }

  const texto = await respuesta.text()
  let datos: unknown = texto
  try {
    datos = JSON.parse(texto)
  } catch {
    // sin JSON
  }
  if (!respuesta.ok) {
    const mensaje = (datos as { message?: string })?.message || `HTTP ${respuesta.status}`
    throw new FalloMercadoPago(`Mercado Pago: ${mensaje}`, respuesta.status, datos)
  }
  return datos as T
}

/* ---------------------------------------------------------------------------------------------
 * Suscripciones (preapproval)
 * ------------------------------------------------------------------------------------------- */

export type EstadoSuscripcion = 'pending' | 'authorized' | 'paused' | 'cancelled'

export type Suscripcion = {
  id: string
  status: EstadoSuscripcion
  external_reference?: string | null
  payer_email?: string | null
  init_point?: string
  reason?: string
  next_payment_date?: string | null
  auto_recurring?: { start_date?: string; transaction_amount?: number; currency_id?: string }
}

/**
 * Crea la suscripción mensual de una profesional. Queda "pendiente" hasta que ella ingrese su
 * tarjeta en Mercado Pago (init_point). Con `inicio` en el futuro, el primer cobro se hace ese día
 * (período de prueba).
 */
export const crearSuscripcion = (datos: {
  referencia: string
  motivo: string
  email: string
  monto: number
  inicio?: Date
  urlRegreso: string
}) =>
  pedir<Suscripcion>('/preapproval', 'POST', {
    reason: datos.motivo,
    external_reference: datos.referencia,
    payer_email: datos.email,
    back_url: datos.urlRegreso,
    status: 'pending',
    auto_recurring: {
      frequency: 1,
      frequency_type: 'months',
      transaction_amount: datos.monto,
      currency_id: 'CLP',
      ...(datos.inicio ? { start_date: datos.inicio.toISOString() } : {}),
    },
  })

export const obtenerSuscripcion = (id: string) => pedir<Suscripcion>(`/preapproval/${encodeURIComponent(id)}`)

/** Cancela la suscripción en Mercado Pago (no hay más cobros) */
export const cancelarSuscripcion = (id: string) =>
  pedir<Suscripcion>(`/preapproval/${encodeURIComponent(id)}`, 'PUT', { status: 'cancelled' })

/* ---------------------------------------------------------------------------------------------
 * Cobros de cada mes (authorized_payments)
 * ------------------------------------------------------------------------------------------- */

export type CobroSuscripcion = {
  id: number | string
  preapproval_id: string
  status?: string
  transaction_amount?: number
  date_created?: string
  debit_date?: string
  payment?: { id?: number | string; status?: string; status_detail?: string }
}

export const obtenerCobro = (id: string) =>
  pedir<CobroSuscripcion>(`/authorized_payments/${encodeURIComponent(id)}`)

/* ---------------------------------------------------------------------------------------------
 * Firma de los avisos (webhooks)
 * ------------------------------------------------------------------------------------------- */

/**
 * Verifica la cabecera x-signature de Mercado Pago ("ts=...,v1=...").
 * Plantilla firmada: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" con HMAC-SHA256.
 * Devuelve null si no hay clave configurada (igual se consulta todo a la API antes de usarlo).
 */
export const firmaValida = (cabeceras: Headers, idDato: string): boolean | null => {
  const secreto = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim()
  if (!secreto) return null

  const firma = cabeceras.get('x-signature') ?? ''
  const idSolicitud = cabeceras.get('x-request-id') ?? ''
  const partes = Object.fromEntries(
    firma.split(',').map((p) => p.split('=').map((s) => s.trim()) as [string, string]),
  )
  if (!partes.ts || !partes.v1) return false

  const id = /^[a-z0-9]+$/i.test(idDato) ? idDato.toLowerCase() : idDato
  let plantilla = `id:${id};`
  if (idSolicitud) plantilla += `request-id:${idSolicitud};`
  plantilla += `ts:${partes.ts};`

  const esperado = crypto.createHmac('sha256', secreto).update(plantilla).digest('hex')
  const a = Buffer.from(esperado)
  const b = Buffer.from(partes.v1)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
