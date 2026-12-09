import type { Access, Where } from 'payload'

import { DIAS_GRACIA, MS_DIA } from '../utilities/membresia'

/**
 * Quién puede ver profesionales:
 * - Con sesión iniciada (administradora): todas.
 * - API pública (REST y GraphQL) sin sesión: ninguna.
 * - El sitio (servidor): solo las activas, con membresía Activa o Por vencer y cuya fecha de
 *   vencimiento no pasó hace más de DIAS_GRACIA días (plazo en que Mercado Pago reintenta el cobro).
 */
export const profesionalesPublicadas: Access = ({ req: { user, payloadAPI } }) => {
  if (user) return true
  // La API pública (REST y GraphQL) no entrega profesionales: el sitio las lee en el servidor,
  // así no quedan expuestos su membresía ni su ID de Reservo
  if (payloadAPI !== 'local') return false

  const publicadas: Where = {
    and: [
      { activa: { equals: true } },
      { 'membresia.estado': { in: ['activa', 'por_vencer'] } },
      { 'membresia.vence': { greater_than: new Date(Date.now() - DIAS_GRACIA * MS_DIA).toISOString() } },
    ],
  }

  return publicadas
}
