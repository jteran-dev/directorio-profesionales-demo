import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  DIAS_PRUEBA_POR_DEFECTO,
  esPlan,
  MS_DIA,
  type Plan,
  PRECIOS_POR_DEFECTO,
} from './membresia'

/** El token del link de pago: 24 bytes en base64url (32 caracteres) */
export const esTokenPago = (token: unknown): token is string =>
  typeof token === 'string' && /^[A-Za-z0-9_-]{32}$/.test(token)

/**
 * Profesional dueña de un link de pago (/membresia/<token>). Se busca con acceso de servidor
 * porque puede no estar publicada todavía (recién aprobada o con la membresía vencida).
 */
export const profesionalPorToken = async (token: string) => {
  if (!esTokenPago(token)) return null
  const payload = await getPayload({ config: configPromise })
  const { docs } = await payload.find({
    collection: 'profesionales',
    where: { 'membresia.tokenPago': { equals: token } },
    limit: 1,
    depth: 0,
    pagination: false,
    select: { nombre: true, slug: true, email: true, activa: true, membresia: true },
  })
  return docs[0] ?? null
}

export type ProfesionalMembresia = NonNullable<Awaited<ReturnType<typeof profesionalPorToken>>>

/** Precios y días de prueba vigentes (Configuración → Membresías) */
export const condicionesMembresia = async () => {
  const payload = await getPayload({ config: configPromise })
  const ajustes = await payload.findGlobal({ slug: 'membresias', depth: 0 }).catch(() => null)
  const precios: Record<Plan, number> = {
    completo: Number(ajustes?.precioCompleto) || PRECIOS_POR_DEFECTO.completo,
    basico: Number(ajustes?.precioBasico) || PRECIOS_POR_DEFECTO.basico,
  }
  const diasPrueba = ajustes?.diasPrueba ?? DIAS_PRUEBA_POR_DEFECTO
  return { precios, diasPrueba: Math.max(0, Number(diasPrueba) || 0) }
}

/** ¿Tiene la membresía pagada hasta una fecha futura? */
export const membresiaVigente = (profesional: Pick<ProfesionalMembresia, 'membresia'>) => {
  const { estado, vence } = profesional.membresia ?? {}
  return (estado === 'activa' || estado === 'por_vencer') && Boolean(vence && new Date(vence).getTime() > Date.now())
}

/**
 * Cuándo será el primer cobro de una suscripción nueva:
 * - Si ya tiene la membresía pagada (ej: por transferencia): el día que vence.
 * - Si nunca usó la prueba gratis: hoy + días de prueba.
 * - Si no: de inmediato (null).
 */
export const fechaPrimerCobro = (profesional: Pick<ProfesionalMembresia, 'membresia'>, diasPrueba: number) => {
  const vence = profesional.membresia?.vence ? new Date(profesional.membresia.vence) : null
  // Mercado Pago necesita una fecha futura: si vence en menos de una hora, se cobra de inmediato
  if (membresiaVigente(profesional) && vence && vence.getTime() - Date.now() > 3_600_000) {
    return { fecha: vence, motivo: 'vigente' as const }
  }
  if (!profesional.membresia?.pruebaUsada && diasPrueba > 0) {
    return { fecha: new Date(Date.now() + diasPrueba * MS_DIA), motivo: 'prueba' as const }
  }
  return null
}

export const planGuardado = (profesional: Pick<ProfesionalMembresia, 'membresia'>): Plan | null =>
  esPlan(profesional.membresia?.plan) ? profesional.membresia.plan : null
