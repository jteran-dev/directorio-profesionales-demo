'use server'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  ARCHIVO_MAX_BYTES,
  ARCHIVO_TIPOS,
  type EstadoPostulacion,
  type ValoresPostulacion,
} from '@/components/Postulacion/tipos'
import { avisarEquipo, plantillaAviso } from '@/utilities/correo'
import { getServerSideURL } from '@/utilities/getURL'
import { ipDelVisitante, pareceRobot, permitirEnvio } from '@/utilities/limiteEnvios'
import { slugify } from '@/utilities/slugify'
import {
  escaparHtml,
  esEmailValido,
  esInstagramValido,
  limpiarInstagram,
  normalizarTelefono,
} from '@/utilities/validaciones'

const texto = (formData: FormData, campo: string, maximo = 120) =>
  String(formData.get(campo) ?? '')
    .trim()
    .slice(0, maximo)

const lista = (formData: FormData, campo: string) =>
  formData
    .getAll(campo)
    .map(String)
    .filter((v) => /^\d{1,9}$/.test(v))

/** Revisa los primeros bytes: que el archivo sea de verdad lo que dice ser (y no un .exe renombrado) */
const firmaValida = (bytes: Uint8Array, tipo: string) => {
  const empieza = (...firma: number[]) => firma.every((byte, i) => bytes[i] === byte)
  if (tipo === 'application/pdf') return empieza(0x25, 0x50, 0x44, 0x46) // %PDF
  if (tipo === 'image/jpeg') return empieza(0xff, 0xd8, 0xff)
  if (tipo === 'image/png') return empieza(0x89, 0x50, 0x4e, 0x47)
  return false
}

/**
 * Recibe el formulario "Postula a muac": valida, guarda el adjunto en la carpeta privada,
 * crea la postulación en el panel (estado Nueva) y avisa por correo al equipo.
 */
export async function postular(
  _anterior: EstadoPostulacion,
  formData: FormData,
): Promise<EstadoPostulacion> {
  const valores: ValoresPostulacion = {
    nombre: texto(formData, 'nombre', 60),
    apellido: texto(formData, 'apellido', 60),
    email: texto(formData, 'email', 120).toLowerCase(),
    telefono: texto(formData, 'telefono', 30),
    instagram: texto(formData, 'instagram', 120),
    especialidad: lista(formData, 'especialidad'),
    comunas: lista(formData, 'comunas'),
    aceptaPrivacidad: formData.get('aceptaPrivacidad') === 'si',
  }

  // Robots: se responde como si todo hubiera salido bien, pero no se guarda nada
  if (pareceRobot(formData)) return { estado: 'ok' }

  const payload = await getPayload({ config: configPromise })
  const errores: NonNullable<EstadoPostulacion['errores']> = {}

  if (!valores.nombre) errores.nombre = 'Escribe tu nombre.'
  if (!valores.apellido) errores.apellido = 'Escribe tu apellido.'
  if (!esEmailValido(valores.email)) errores.email = 'Escribe un correo válido, ej: nombre@gmail.com'

  const telefono = normalizarTelefono(valores.telefono)
  if (!telefono) errores.telefono = 'Escribe un teléfono chileno válido, ej: +56 9 1234 5678'

  const instagram = valores.instagram ? limpiarInstagram(valores.instagram) : ''
  if (instagram && !esInstagramValido(instagram)) {
    errores.instagram = 'Escribe tu usuario de Instagram, ej: @tu.usuario'
  }

  // Solo se aceptan servicios y comunas que existen en el panel
  const [servicios, comunas] = await Promise.all([
    valores.especialidad.length
      ? payload.find({
          collection: 'servicios',
          where: { id: { in: valores.especialidad } },
          depth: 0,
          pagination: false,
        })
      : null,
    valores.comunas.length
      ? payload.find({
          collection: 'comunas',
          where: { id: { in: valores.comunas } },
          depth: 0,
          pagination: false,
        })
      : null,
  ])
  if (!servicios?.docs.length) errores.especialidad = 'Elige al menos una especialidad.'
  if (!comunas?.docs.length) errores.comunas = 'Elige al menos una comuna.'

  // El adjunto es opcional, pero si viene tiene que ser PDF o imagen de hasta 10 MB
  const archivo = formData.get('archivo')
  const hayArchivo = archivo instanceof File && archivo.size > 0
  let bytes: Buffer | null = null
  if (hayArchivo) {
    if (archivo.size > ARCHIVO_MAX_BYTES) {
      errores.archivo = 'El archivo pesa más de 10 MB.'
    } else if (!ARCHIVO_TIPOS[archivo.type]) {
      errores.archivo = 'El archivo debe ser PDF, JPG o PNG.'
    } else {
      bytes = Buffer.from(await archivo.arrayBuffer())
      if (!firmaValida(bytes, archivo.type)) errores.archivo = 'No pudimos leer el archivo. Prueba con otro PDF, JPG o PNG.'
    }
  }

  if (!valores.aceptaPrivacidad) errores.aceptaPrivacidad = 'Debes aceptar la Política de privacidad.'

  if (Object.keys(errores).length > 0) {
    return { estado: 'error', errores, valores, mensaje: 'Revisa los campos marcados.' }
  }

  if (!permitirEnvio(`postulacion:${await ipDelVisitante()}`)) {
    return {
      estado: 'error',
      valores,
      mensaje: 'Recibimos varios envíos seguidos desde tu conexión. Espera unos minutos y vuelve a intentarlo.',
    }
  }

  const nombreCompleto = `${valores.nombre} ${valores.apellido}`

  try {
    // 1. Adjunto a la carpeta privada (no se puede abrir con un link público)
    const documento =
      hayArchivo && bytes
        ? await payload.create({
            collection: 'documentos',
            data: {},
            file: {
              data: bytes,
              mimetype: archivo.type,
              name: `${slugify(nombreCompleto)}-${Date.now()}.${ARCHIVO_TIPOS[archivo.type]}`,
              size: archivo.size,
            },
            overrideAccess: true,
          })
        : null

    // 2. Postulación en el panel, con estado Nueva
    let postulacion
    try {
      postulacion = await payload.create({
        collection: 'postulaciones',
        data: {
          nombre: nombreCompleto,
          email: valores.email,
          telefono: telefono!,
          instagram: instagram || undefined,
          especialidad: servicios!.docs.map((s) => s.id),
          comunas: comunas!.docs.map((c) => c.id),
          adjunto: documento?.id,
          aceptaPrivacidad: true,
          estado: 'nueva',
        },
        overrideAccess: true,
      })
    } catch (error) {
      // Si la postulación no se pudo guardar, no se deja el archivo suelto
      if (documento) await payload.delete({ collection: 'documentos', id: documento.id, overrideAccess: true })
      throw error
    }

    // 3. Aviso al equipo (si falla el correo, la postulación igual queda en el panel)
    await avisarEquipo(payload, {
      asunto: `Nueva postulación: ${nombreCompleto}`,
      responderA: valores.email,
      html: plantillaAviso(
        'Nueva postulación en muac',
        [
          ['Nombre', escaparHtml(nombreCompleto)],
          ['Correo', escaparHtml(valores.email)],
          ['Teléfono', escaparHtml(telefono!)],
          ['Instagram', instagram ? `@${escaparHtml(instagram)}` : ''],
          ['Especialidad', escaparHtml(servicios!.docs.map((s) => s.nombre).join(', '))],
          ['Comunas', escaparHtml(comunas!.docs.map((c) => c.nombre).join(', '))],
          ['Adjunto', documento ? 'Sí (se descarga desde el panel)' : 'No'],
        ],
        `<a href="${getServerSideURL()}/admin/collections/postulaciones/${postulacion.id}">Revisar la postulación en el panel</a>`,
      ),
    })

    return { estado: 'ok' }
  } catch (error) {
    // Payload revisa el contenido del archivo (ej: un PDF dañado): se avisa en el campo del adjunto
    const errorArchivo = (
      error as { data?: { errors?: { path?: string }[] } }
    )?.data?.errors?.some((e) => e.path === 'file')
    if (errorArchivo) {
      return {
        estado: 'error',
        valores,
        errores: { archivo: 'No pudimos leer el archivo. Prueba con otro PDF, JPG o PNG.' },
        mensaje: 'Revisa los campos marcados.',
      }
    }

    payload.logger.error({ err: error, msg: 'Error al guardar una postulación' })
    return {
      estado: 'error',
      valores,
      mensaje: 'No pudimos enviar tu postulación. Inténtalo de nuevo en unos minutos.',
    }
  }
}
