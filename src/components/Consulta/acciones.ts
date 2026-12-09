'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { TIPOS_CONSULTA, type TipoConsulta } from '@/collections/Consultas'
import { avisarEquipo, plantillaAviso } from '@/utilities/correo'
import { getServerSideURL } from '@/utilities/getURL'
import { ipDelVisitante, pareceRobot, permitirEnvio } from '@/utilities/limiteEnvios'
import { escaparHtml, esEmailValido, normalizarTelefono } from '@/utilities/validaciones'

import { type EstadoConsulta, MENSAJE_MAX, type ValoresConsulta } from './tipos'

const texto = (formData: FormData, campo: string, maximo = 120) =>
  String(formData.get(campo) ?? '')
    .trim()
    .slice(0, maximo)

const esTipoConsulta = (valor: unknown): valor is TipoConsulta =>
  TIPOS_CONSULTA.some((tipo) => tipo.value === valor)

/**
 * Recibe el formulario de Giftcards o Clases grupales: valida, guarda la consulta en el
 * panel (estado Nueva) y avisa por correo al equipo.
 */
export async function enviarConsulta(
  _anterior: EstadoConsulta,
  formData: FormData,
): Promise<EstadoConsulta> {
  const tipo = formData.get('tipo')
  const valores: ValoresConsulta = {
    nombre: texto(formData, 'nombre', 60),
    apellido: texto(formData, 'apellido', 60),
    email: texto(formData, 'email', 120).toLowerCase(),
    telefono: texto(formData, 'telefono', 30),
    mensaje: texto(formData, 'mensaje', MENSAJE_MAX),
    aceptaPrivacidad: formData.get('aceptaPrivacidad') === 'si',
  }

  // Robots: se responde como si todo hubiera salido bien, pero no se guarda nada
  if (pareceRobot(formData)) return { estado: 'ok' }

  if (!esTipoConsulta(tipo)) {
    return {
      estado: 'error',
      valores,
      mensaje: 'No pudimos enviar tu consulta. Recarga la página e inténtalo de nuevo.',
    }
  }

  const errores: NonNullable<EstadoConsulta['errores']> = {}
  if (!valores.nombre) errores.nombre = 'Escribe tu nombre.'
  if (!valores.apellido) errores.apellido = 'Escribe tu apellido.'
  if (!esEmailValido(valores.email)) errores.email = 'Escribe un correo válido, ej: nombre@gmail.com'

  const telefono = normalizarTelefono(valores.telefono)
  if (!telefono) errores.telefono = 'Escribe un teléfono chileno válido, ej: +56 9 1234 5678'

  if (valores.mensaje.length < 10) {
    errores.mensaje = valores.mensaje
      ? 'Cuéntanos un poco más (al menos 10 caracteres).'
      : 'Escribe tu consulta.'
  }
  if (!valores.aceptaPrivacidad) errores.aceptaPrivacidad = 'Debes aceptar la Política de privacidad.'

  if (Object.keys(errores).length > 0) {
    return { estado: 'error', errores, valores, mensaje: 'Revisa los campos marcados.' }
  }

  if (!permitirEnvio(`consulta:${await ipDelVisitante()}`)) {
    return {
      estado: 'error',
      valores,
      mensaje: 'Recibimos varios envíos seguidos desde tu conexión. Espera unos minutos y vuelve a intentarlo.',
    }
  }

  const payload = await getPayload({ config: configPromise })
  const nombreCompleto = `${valores.nombre} ${valores.apellido}`
  const etiqueta = TIPOS_CONSULTA.find((t) => t.value === tipo)!.label

  try {
    const consulta = await payload.create({
      collection: 'consultas',
      data: {
        nombre: nombreCompleto,
        tipo,
        email: valores.email,
        telefono: telefono!,
        mensaje: valores.mensaje,
        aceptaPrivacidad: true,
        estado: 'nueva',
      },
      overrideAccess: true,
    })

    // Si falla el correo, la consulta igual queda en el panel
    await avisarEquipo(payload, {
      asunto: `Nueva consulta (${etiqueta}): ${nombreCompleto}`,
      responderA: valores.email,
      html: plantillaAviso(
        `Nueva consulta: ${etiqueta}`,
        [
          ['Nombre', escaparHtml(nombreCompleto)],
          ['Correo', escaparHtml(valores.email)],
          ['Teléfono', escaparHtml(telefono!)],
          ['Mensaje', escaparHtml(valores.mensaje).replace(/\r?\n/g, '<br>')],
        ],
        `<a href="${getServerSideURL()}/admin/collections/consultas/${consulta.id}">Ver la consulta en el panel</a> · Puedes responder este correo directamente.`,
      ),
    })

    return { estado: 'ok' }
  } catch (error) {
    payload.logger.error({ err: error, msg: 'Error al guardar una consulta' })
    return {
      estado: 'error',
      valores,
      mensaje: 'No pudimos enviar tu consulta. Inténtalo de nuevo en unos minutos.',
    }
  }
}
