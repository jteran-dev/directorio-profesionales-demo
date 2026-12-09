'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  type CampoDatos,
  type DatosReserva,
  ETIQUETAS_MODALIDAD,
  type RespuestaHorarios,
  type ResultadoReserva,
  type ResumenReserva,
} from '@/components/Reserva/tipos'
import type { ResultadoReserva as ResultadoRegistro } from '@/collections/Reservas'
import { textosPorDefecto } from '@/globals/Ajustes'
import { enviarCorreo, plantillaAviso } from '@/utilities/correo'
import { getServerSideURL } from '@/utilities/getURL'
import { ipDelVisitante, permitirEnvio } from '@/utilities/limiteEnvios'
import { chocaConOcupado, esDireccionIcal, horasOcupadas, quitarOcupadas } from '@/utilities/calendarioOcupado'
import { cargarProfesionalReserva } from '@/utilities/profesionalReserva'
import {
  agendarCita,
  esIdReservo,
  FalloReservo,
  horariosMes,
  horariosSemana,
  listarServicios,
  reservoConfigurado,
  ZONA_HORARIA,
} from '@/utilities/reservo'
import { escaparHtml, esEmailValido, normalizarTelefono } from '@/utilities/validaciones'

const MENSAJE_SIN_CONEXION =
  'No pudimos conectarnos con la agenda en este momento y tu hora NO quedó reservada. Inténtalo de nuevo en unos minutos o escríbenos por WhatsApp.'

const esFecha = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const esHora = (v: unknown): v is string => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v)

/** Servicios de la profesional en Reservo (para validar lo que llega del navegador) */
const servicioDe = async (uuidProfesional: string, uuidServicio: string) =>
  (await listarServicios(uuidProfesional)).find((s) => s.uuid === uuidServicio) ?? null

/**
 * Horas ocupadas del calendario personal de la profesional (dirección iCal en su ficha, campo
 * privado). Si no tiene o no se puede leer, no se filtra nada: Reservo sigue mandando.
 */
const ocupadoDe = async (idProfesional: number, opciones: { sinCache?: boolean } = {}) => {
  const payload = await getPayload({ config: configPromise })
  try {
    const ficha = await payload.findByID({
      collection: 'profesionales',
      id: idProfesional,
      depth: 0,
      select: { calendarioIcal: true },
    })
    return esDireccionIcal(ficha.calendarioIcal) ? await horasOcupadas(ficha.calendarioIcal, opciones) : []
  } catch (error) {
    payload.logger.warn({ msg: `Calendario personal de la profesional ${idProfesional}: no se pudo leer`, detalle: String(error) })
    return []
  }
}

/* ---------------------------------------------------------------------------------------------
 * Horarios de un mes
 * ------------------------------------------------------------------------------------------- */

export async function consultarHorarios(
  slug: string,
  uuidServicio: string,
  mes: string,
): Promise<RespuestaHorarios> {
  if (!/^\d{4}-\d{2}$/.test(mes) || !esIdReservo(uuidServicio) || !reservoConfigurado()) {
    return { estado: 'error', mensaje: 'No pudimos cargar los horarios. Recarga la página.' }
  }

  try {
    const profesional = await cargarProfesionalReserva(slug)
    if (!profesional?.uuidReservo) {
      return { estado: 'error', mensaje: 'Esta profesional no tiene reserva en línea disponible.' }
    }
    const servicio = await servicioDe(profesional.uuidReservo, uuidServicio)
    if (!servicio) {
      return { estado: 'error', mensaje: 'Ese servicio ya no está disponible. Elige otro.' }
    }

    // Disponibilidad de Reservo, sin las horas ocupadas en su calendario personal
    const [dias, ocupado] = await Promise.all([
      horariosMes(uuidServicio, profesional.uuidReservo, mes),
      ocupadoDe(profesional.id),
    ])
    return {
      estado: 'ok',
      dias: quitarOcupadas(dias, servicio.minutos, ocupado).map(({ fecha, horas }) => ({ fecha, horas })),
    }
  } catch (error) {
    await registrarFallo('consultar horarios', error)
    return { estado: 'error', mensaje: 'No pudimos cargar los horarios en este momento. Inténtalo de nuevo.' }
  }
}

/* ---------------------------------------------------------------------------------------------
 * Confirmar la reserva
 * ------------------------------------------------------------------------------------------- */

// Evita reservas dobles por doble clic o reenvío: el mismo intento devuelve el mismo resultado
const intentos = new Map<string, { hasta: number; resultado: Promise<ResultadoReserva> }>()

export async function confirmarReserva(datos: DatosReserva): Promise<ResultadoReserva> {
  const clave = [datos.slug, datos.fecha, datos.hora, String(datos.email).trim().toLowerCase()].join('|')
  const ahora = Date.now()
  const previo = intentos.get(clave)
  if (previo && previo.hasta > ahora) return previo.resultado

  const resultado = procesarReserva(datos)
  intentos.set(clave, { hasta: ahora + 2 * 60_000, resultado })
  for (const [k, v] of intentos) if (v.hasta < ahora) intentos.delete(k)

  const final = await resultado
  // Si no se confirmó, se puede volver a intentar de inmediato (ej: eligió otra hora o corrigió datos)
  if (final.estado !== 'ok') intentos.delete(clave)
  return final
}

async function procesarReserva(datos: DatosReserva): Promise<ResultadoReserva> {
  // Antispam: campo trampa vacío y al menos 5 segundos desde que se abrió el flujo
  const transcurrido = Date.now() - Number(datos.inicio)
  if (datos.sitioWeb || !Number.isFinite(transcurrido) || transcurrido < 5000) {
    return { estado: 'error', mensaje: 'No pudimos procesar tu reserva. Recarga la página e inténtalo de nuevo.' }
  }

  if (!esFecha(datos.fecha) || !esHora(datos.hora) || !esIdReservo(datos.servicio)) {
    return { estado: 'error', mensaje: 'Faltan datos de la reserva. Vuelve a elegir el servicio y la hora.' }
  }

  // Validación de los datos de la clienta
  const nombre = String(datos.nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)
  const email = String(datos.email ?? '').trim().toLowerCase().slice(0, 120)
  const direccion = String(datos.direccion ?? '').replace(/\s+/g, ' ').trim().slice(0, 160)
  const telefono = normalizarTelefono(String(datos.telefono ?? ''))
  const errores: Partial<Record<CampoDatos, string>> = {}

  const partes = nombre.split(' ')
  if (partes.length < 2 || partes.some((p) => p.length < 1)) errores.nombre = 'Escribe tu nombre y apellido.'
  if (!esEmailValido(email)) errores.email = 'Escribe un correo válido, ej: nombre@gmail.com'
  if (!telefono) errores.telefono = 'Escribe un teléfono chileno válido, ej: +56 9 1234 5678'
  if (datos.modalidad === 'domicilio' && direccion.length < 5) {
    errores.direccion = 'Escribe la dirección donde te atenderá la profesional (calle, número y comuna).'
  }
  if (!datos.acepta) errores.acepta = 'Debes aceptar los Términos y condiciones y la Política de privacidad.'

  if (Object.keys(errores).length) return { estado: 'invalido', errores, mensaje: 'Revisa los campos marcados.' }

  if (!permitirEnvio(`reserva:${await ipDelVisitante()}`, 5, 10 * 60_000)) {
    return {
      estado: 'error',
      mensaje: 'Recibimos varios intentos seguidos desde tu conexión. Espera unos minutos y vuelve a intentarlo.',
    }
  }

  const profesional = await cargarProfesionalReserva(datos.slug)
  if (!profesional?.uuidReservo || !reservoConfigurado()) {
    return { estado: 'error', mensaje: 'Esta profesional no tiene reserva en línea disponible en este momento.' }
  }
  if (!profesional.modalidades.includes(datos.modalidad)) {
    return { estado: 'error', mensaje: 'Elige una modalidad disponible para esta profesional.' }
  }

  const payload = await getPayload({ config: configPromise })
  const modalidad = ETIQUETAS_MODALIDAD[datos.modalidad]
  const direccionCita =
    datos.modalidad === 'domicilio' ? direccion : profesional.direccionLocal || 'En el local de la profesional'

  // Registro en el panel (colección Reservas) de cada intento, con su resultado
  const registrar = async (
    resultado: ResultadoRegistro,
    extra: { servicio?: string; fechaHora?: string; citaReservo?: string; detalle?: string },
  ) => {
    try {
      return await payload.create({
        collection: 'reservas',
        overrideAccess: true,
        data: {
          resultado,
          profesional: profesional.id,
          modalidad: datos.modalidad,
          nombre,
          email,
          telefono,
          direccion: direccionCita,
          ...extra,
        },
      })
    } catch (error) {
      payload.logger.error({ err: error, msg: 'No se pudo registrar la reserva en el panel' })
      return null
    }
  }

  try {
    const servicio = await servicioDe(profesional.uuidReservo, datos.servicio)
    if (!servicio) return { estado: 'error', mensaje: 'Ese servicio ya no está disponible. Elige otro.' }

    // La hora tiene que seguir libre en Reservo y en su calendario personal (consultas frescas, sin caché)
    const [semana, ocupado] = await Promise.all([
      horariosSemana(servicio.uuid, profesional.uuidReservo, datos.fecha, { sinCache: true }),
      ocupadoDe(profesional.id, { sinCache: true }),
    ])
    const dia = semana.find((d) => d.fecha === datos.fecha)
    if (!dia?.horas.includes(datos.hora) || chocaConOcupado(datos.fecha, datos.hora, servicio.minutos, ocupado)) {
      await registrar('hora_tomada', { servicio: servicio.nombre, detalle: `${datos.fecha} ${datos.hora}` })
      return { estado: 'cupo', mensaje: 'Esa hora se acaba de ocupar. Elige otra, por favor.' }
    }

    const [nombrePila, ...apellidos] = partes
    const cita = await agendarCita({
      uuidProfesional: profesional.uuidReservo,
      uuidServicio: servicio.uuid,
      sucursal: dia.sucursal,
      fecha: datos.fecha,
      hora: datos.hora,
      cliente: {
        nombre: nombrePila,
        apellido_paterno: apellidos.join(' '),
        email,
        telefono: telefono!,
        direccion: direccionCita,
        comentario: `Reserva desde muac.cl · ${modalidad}`,
      },
      seguimiento: { origen: 'muac.cl' },
    })

    const registro = await registrar('confirmada', {
      servicio: servicio.nombre,
      fechaHora: cita.inicio,
      citaReservo: cita.uuid,
    })

    const resumen: ResumenReserva = {
      numero: registro ? `MU-${String(registro.id).padStart(4, '0')}` : cita.uuid.slice(0, 8).toUpperCase(),
      servicio: servicio.nombre,
      minutos: servicio.minutos,
      profesional: profesional.nombre,
      inicio: cita.inicio,
      fechaTexto: fechaLegible(cita.inicio, servicio.minutos),
      modalidad,
      direccion: direccionCita,
      email,
    }

    await enviarConfirmacion(payload, resumen, nombrePila)
    return { estado: 'ok', resumen }
  } catch (error) {
    if (error instanceof FalloReservo && error.tipo === 'cupo') {
      await registrar('hora_tomada', { detalle: error.message })
      return { estado: 'cupo', mensaje: 'Esa hora se acaba de ocupar. Elige otra, por favor.' }
    }
    await registrar('error', { detalle: detalleFallo(error) })
    await registrarFallo('confirmar reserva', error)
    return { estado: 'error', mensaje: MENSAJE_SIN_CONEXION }
  }
}

/* ---------------------------------------------------------------------------------------------
 * Apoyo
 * ------------------------------------------------------------------------------------------- */

/** "sábado 5 de diciembre de 2026, 09:00 a 11:00 h" (hora de Chile) */
const fechaLegible = (iso: string, minutos: number) => {
  const fecha = new Date(iso)
  const fin = new Date(fecha.getTime() + minutos * 60_000)
  const dia = new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: ZONA_HORARIA,
  }).format(fecha)
  const hora = new Intl.DateTimeFormat('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: ZONA_HORARIA,
  })
  return `${dia}, ${hora.format(fecha)} a ${hora.format(fin)} h`
}

const detalleFallo = (error: unknown) =>
  (error instanceof FalloReservo
    ? `${error.tipo}: ${error.message} ${JSON.stringify(error.detalle ?? '')}`
    : String(error)
  ).slice(0, 1500)

/** Deja el error en el registro del servidor (PM2) para revisarlo */
const registrarFallo = async (accion: string, error: unknown) => {
  const payload = await getPayload({ config: configPromise })
  payload.logger.error({ msg: `Reservo: error al ${accion}`, detalle: detalleFallo(error) })
}

/** Correo de confirmación a la clienta (si falla, la reserva igual quedó hecha) */
const enviarConfirmacion = async (
  payload: Awaited<ReturnType<typeof getPayload>>,
  resumen: ResumenReserva,
  nombre: string,
) => {
  const ajustes = await payload.findGlobal({ slug: 'ajustes', depth: 0 }).catch(() => null)
  const whatsapp = ajustes?.whatsapp
  const contacto = ajustes?.contacto?.email || textosPorDefecto.email
  const ayuda = whatsapp
    ? `Si necesitas cambiar o cancelar tu hora, escríbenos por <a href="https://wa.me/${whatsapp}">WhatsApp</a> o a <a href="mailto:${contacto}">${contacto}</a>.`
    : `Si necesitas cambiar o cancelar tu hora, escríbenos a <a href="mailto:${contacto}">${contacto}</a>.`

  await enviarCorreo(payload, {
    para: resumen.email,
    asunto: `Tu hora con ${resumen.profesional} está confirmada · muac`,
    html: plantillaAviso(
      `¡Hola ${escaparHtml(nombre)}! Tu hora está confirmada`,
      [
        ['Servicio', escaparHtml(resumen.servicio)],
        ['Profesional', escaparHtml(resumen.profesional)],
        ['Fecha y hora', escaparHtml(resumen.fechaTexto)],
        ['Modalidad', escaparHtml(resumen.modalidad)],
        ['Dirección', escaparHtml(resumen.direccion)],
        ['N° de reserva', resumen.numero],
      ],
      `${ayuda}<br><br><a href="${getServerSideURL()}">muac.cl</a>`,
    ),
  })
}
