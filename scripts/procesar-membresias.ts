/**
 * Revisión diaria de las membresías (Paso 7). En el VPS la corre el timer muac-membresias (09:15).
 * - Faltan "diasAviso" días o menos para el vencimiento → estado Por vencer y aviso por correo
 *   (a las que pagan con suscripción solo se les avisa antes del primer cobro, al final de la prueba).
 * - Pasaron más de DIAS_GRACIA días desde el vencimiento → estado Vencida, aviso a ella y al equipo.
 *   El perfil sale del sitio solo (ver access/profesionalesPublicadas.ts).
 * Cada aviso se envía una sola vez por fecha de vencimiento (campo oculto ultimoAviso).
 *
 * Uso:  npx payload run scripts/procesar-membresias.ts
 */
import { getPayload } from 'payload'

import config from '../src/payload.config'
import {
  avisarEquipoMembresia,
  avisarMembresiaVencida,
  avisarVencimientoProximo,
} from '../src/utilities/correosMembresia'
import { DIAS_AVISO_POR_DEFECTO, DIAS_GRACIA, fechaLarga, MS_DIA } from '../src/utilities/membresia'

const payload = await getPayload({ config })
const ahora = Date.now()

const ajustes = await payload.findGlobal({ slug: 'membresias', depth: 0 }).catch(() => null)
const diasAviso = Number(ajustes?.diasAviso) || DIAS_AVISO_POR_DEFECTO

const { docs } = await payload.find({
  collection: 'profesionales',
  where: {
    and: [{ 'membresia.estado': { in: ['activa', 'por_vencer'] } }, { 'membresia.vence': { exists: true } }],
  },
  depth: 0,
  pagination: false,
})

/** ¿Ya tuvo algún cobro aprobado? (si no, la suscripción está en su prueba gratis) */
const tienePagos = async (id: number) =>
  (
    await payload.count({
      collection: 'pagos',
      where: { and: [{ profesional: { equals: id } }, { estado: { equals: 'aprobado' } }] },
    })
  ).totalDocs > 0

let porVencer = 0
let vencidas = 0
let errores = 0

for (const profesional of docs) {
  const membresia = profesional.membresia
  if (!membresia?.vence) continue
  const vence = new Date(membresia.vence).getTime()
  const dia = membresia.vence.slice(0, 10)

  try {
    if (vence < ahora - DIAS_GRACIA * MS_DIA) {
      // Venció y pasaron los días de gracia: sale del sitio
      const aviso = `vencida:${dia}`
      await payload.update({
        collection: 'profesionales',
        id: profesional.id,
        depth: 0,
        data: { membresia: { ...membresia, estado: 'vencida', ultimoAviso: aviso } },
      })
      if (membresia.ultimoAviso !== aviso) {
        await avisarMembresiaVencida(payload, profesional)
        await avisarEquipoMembresia(payload, {
          asunto: 'Membresía vencida',
          profesional,
          filas: [
            ['Venció el', fechaLarga(membresia.vence)],
            ['Suscripción', membresia.estadoSuscripcion === 'authorized' ? 'Activa (Mercado Pago no pudo cobrar)' : 'Sin suscripción activa'],
          ],
        })
      }
      vencidas++
      payload.logger.info(`Vencida: ${profesional.nombre} (${dia})`)
    } else if (vence <= ahora + diasAviso * MS_DIA) {
      // Por vencer (o en sus días de gracia)
      const aviso = `por_vencer:${dia}`
      const conSuscripcion = membresia.estadoSuscripcion === 'authorized'
      const avisar =
        vence > ahora && membresia.ultimoAviso !== aviso && (!conSuscripcion || !(await tienePagos(profesional.id)))

      if (membresia.estado !== 'por_vencer' || avisar) {
        await payload.update({
          collection: 'profesionales',
          id: profesional.id,
          depth: 0,
          data: { membresia: { ...membresia, estado: 'por_vencer', ...(avisar ? { ultimoAviso: aviso } : {}) } },
        })
      }
      if (avisar) await avisarVencimientoProximo(payload, profesional)
      porVencer++
    } else if (membresia.estado === 'por_vencer') {
      // Se extendió a mano: vuelve a Activa
      await payload.update({
        collection: 'profesionales',
        id: profesional.id,
        depth: 0,
        data: { membresia: { ...membresia, estado: 'activa' } },
      })
    }
  } catch (error) {
    errores++
    payload.logger.error({ err: error, msg: `Membresía de ${profesional.nombre}: no se pudo procesar` })
  }
}

payload.logger.info(
  `Membresías revisadas: ${docs.length} vigentes, ${porVencer} por vencer, ${vencidas} vencidas${errores ? `, ${errores} con error` : ''}`,
)
process.exit(errores ? 1 : 0)
