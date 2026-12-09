import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { enviarEnlacePago } from '../utilities/correosMembresia'
import { slugify } from '../utilities/slugify'

const ids = (lista: unknown) =>
  Array.isArray(lista) ? lista.map((v) => (typeof v === 'object' && v ? (v as { id: number }).id : (v as number))) : []

/**
 * Al pasar una postulación a "Aprobada" (Paso 7): se crea su ficha de profesional (sin publicar,
 * con membresía Pendiente de pago) y se le envía por correo el link para elegir plan y pagar.
 * Si ya tiene ficha vinculada, solo se reenvía el link.
 */
const alAprobar: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (doc.estado !== 'aprobada' || previousDoc?.estado === 'aprobada' || req.context.sinFicha) return doc
  const { payload } = req

  let profesional = doc.profesional
    ? await payload.findByID({
        collection: 'profesionales',
        id: typeof doc.profesional === 'object' ? doc.profesional.id : doc.profesional,
        depth: 0,
        req,
      })
    : null

  if (!profesional) {
    // Dirección del perfil sin repetir otra existente ("camila-rojas", "camila-rojas-2"...)
    const base = slugify(String(doc.nombre ?? '')) || 'profesional'
    let slug = base
    for (let n = 2; (await payload.count({ collection: 'profesionales', where: { slug: { equals: slug } }, req })).totalDocs; n++) {
      slug = `${base}-${n}`
    }

    profesional = await payload.create({
      collection: 'profesionales',
      req,
      data: {
        nombre: doc.nombre,
        slug,
        email: doc.email,
        telefono: doc.telefono,
        instagram: doc.instagram || undefined,
        comunas: ids(doc.comunas),
        servicios: ids(doc.especialidad),
        modalidad: ['domicilio'],
        activa: false,
        membresia: { estado: 'pendiente' as const },
      },
    })
    await payload.update({
      collection: 'postulaciones',
      id: doc.id,
      req,
      context: { sinFicha: true },
      data: { profesional: profesional.id },
    })
    payload.logger.info(`Postulación aprobada: se creó la ficha de ${doc.nombre} (sin publicar)`)
  }

  await enviarEnlacePago(payload, profesional)
  // Devuelve la ficha vinculada para que el panel no la borre si se vuelve a guardar el formulario
  return { ...doc, profesional: profesional.id }
}

/**
 * Postulaciones que llegan desde "Trabaja con nosotros" (Paso 6).
 * El formulario público las creará desde el servidor, así que aquí
 * todo queda restringido a la administradora.
 */
export const Postulaciones: CollectionConfig = {
  slug: 'postulaciones',
  labels: { singular: 'Postulación', plural: 'Postulaciones' },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'email', 'estado', 'createdAt'],
    listSearchableFields: ['nombre', 'email'],
    group: 'Postulaciones',
  },
  defaultSort: '-createdAt',
  hooks: {
    afterChange: [alAprobar],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'nombre',
          label: 'Nombre completo',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'email',
          label: 'Correo electrónico',
          type: 'email',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'telefono',
          label: 'Teléfono',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'instagram',
          label: 'Instagram',
          type: 'text',
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'especialidad',
          label: 'Especialidad',
          type: 'relationship',
          relationTo: 'servicios',
          hasMany: true,
          admin: { width: '50%' },
        },
        {
          name: 'comunas',
          label: 'Comunas',
          type: 'relationship',
          relationTo: 'comunas',
          hasMany: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'adjunto',
      label: 'CV o portafolio',
      type: 'upload',
      relationTo: 'documentos',
    },
    {
      name: 'aceptaPrivacidad',
      label: 'Aceptó la Política de privacidad',
      type: 'checkbox',
      admin: { readOnly: true },
    },

    // Barra lateral
    {
      name: 'estado',
      label: 'Estado',
      type: 'select',
      required: true,
      defaultValue: 'nueva',
      options: [
        { label: 'Nueva', value: 'nueva' },
        { label: 'En revisión', value: 'en_revision' },
        { label: 'Aprobada', value: 'aprobada' },
        { label: 'Descartada', value: 'descartada' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'notas',
      label: 'Notas internas',
      type: 'textarea',
      admin: { position: 'sidebar' },
    },
    {
      name: 'profesional',
      label: 'Ficha de profesional',
      type: 'relationship',
      relationTo: 'profesionales',
      admin: {
        position: 'sidebar',
        description:
          'Al marcarla como Aprobada se crea sola (sin publicar) y se le envía el link de pago de la membresía. Completa ahí sus fotos y datos antes de publicarla.',
      },
    },
  ],
}
