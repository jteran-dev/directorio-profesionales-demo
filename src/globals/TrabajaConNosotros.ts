import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/** Textos del Figma para "Trabaja con nosotros". Un campo vacío en el panel vuelve a estos. */
export const textosTrabaja = {
  titulo: 'Trabaja con muac',
  bajada:
    'Recibe reservas mientras nosotras gestionamos tu agenda y te conectamos con nuevas clientas. Postula, revisamos tu perfil y tu trabajo, y si quedas seleccionada te enviamos el enlace para activar tu membresía.',
  beneficios: [
    // La clienta no paga en el sitio: la profesional paga su membresía y recibe reservas en su Reservo
    'Agenda en línea conectada a tu Reservo',
    'Clientas nuevas en tus comunas',
    'Tu portafolio de Instagram como vitrina',
  ],
  tituloFormulario: 'Postula a muac',
  textoBoton: 'Enviar postulación',
  tituloGracias: '¡Gracias por postular!',
  textoGracias:
    'Recibimos tu postulación. Revisaremos tu perfil y tu portafolio, y te escribiremos al correo que nos dejaste.',
  google: {
    titulo: 'Trabaja con nosotros | muac',
    descripcion:
      'Postula para ser parte de muac: recibe reservas de clientas en tus comunas y muestra tu portafolio. Revisamos cada postulación antes de publicar un perfil.',
  },
}

/** Al guardar, la página se actualiza sin tener que volver a publicar el sitio */
const actualizarPagina: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      revalidateTag('global_trabaja-con-nosotros', 'max')
    } catch {
      payload.logger.warn(
        'Trabaja con nosotros guardado desde un script: se verá al volver a guardarlo desde el panel',
      )
    }
  }
  return doc
}

const t = textosTrabaja

/** Contenido editable de la página "Trabaja con nosotros" (las postulaciones llegan a Postulaciones) */
export const TrabajaConNosotros: GlobalConfig = {
  slug: 'trabaja-con-nosotros',
  label: 'Trabaja con nosotros',
  typescript: { interface: 'TrabajaConNosotros' },
  access: {
    read: anyone,
    update: authenticated,
  },
  admin: {
    group: 'Páginas',
    description:
      'Textos y foto de la página Trabaja con nosotros. Los campos vacíos usan el texto y la foto del diseño. Las postulaciones que llegan se ven en Postulaciones.',
  },
  hooks: {
    afterChange: [actualizarPagina],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contenido',
          fields: [
            {
              name: 'titulo',
              label: 'Título',
              type: 'text',
              maxLength: 60,
              defaultValue: t.titulo,
            },
            {
              name: 'bajada',
              label: 'Texto bajo el título',
              type: 'textarea',
              maxLength: 400,
              defaultValue: t.bajada,
              admin: { rows: 4 },
            },
            {
              type: 'row',
              fields: t.beneficios.map((beneficio, i) => ({
                name: `beneficio${i + 1}`,
                label: `Beneficio ${i + 1}`,
                type: 'textarea' as const,
                maxLength: 60,
                defaultValue: beneficio,
                admin: {
                  width: '33%',
                  rows: 2,
                  description: i === 0 ? 'Cada beneficio mantiene su ícono del diseño.' : undefined,
                },
              })),
            },
            {
              name: 'imagen',
              label: 'Foto',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Opcional. Si no eliges una, se usa la del diseño. Ideal: horizontal y alargada (921 × 369 px o proporcional).',
              },
            },
          ],
        },
        {
          label: 'Formulario',
          description: 'Los campos del formulario (nombre, correo, comunas, etc.) son fijos.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'tituloFormulario',
                  label: 'Título del formulario',
                  type: 'text',
                  maxLength: 40,
                  defaultValue: t.tituloFormulario,
                  admin: { width: '50%' },
                },
                {
                  name: 'textoBoton',
                  label: 'Texto del botón de envío',
                  type: 'text',
                  maxLength: 30,
                  defaultValue: t.textoBoton,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'tituloGracias',
              label: 'Título del mensaje de agradecimiento',
              type: 'text',
              maxLength: 50,
              defaultValue: t.tituloGracias,
            },
            {
              name: 'textoGracias',
              label: 'Texto del mensaje de agradecimiento',
              type: 'textarea',
              maxLength: 300,
              defaultValue: t.textoGracias,
              admin: {
                rows: 3,
                description: 'Se muestra en lugar del formulario después de postular.',
              },
            },
          ],
        },
        {
          label: 'Google',
          fields: [
            {
              name: 'metaTitulo',
              label: 'Título para Google',
              type: 'text',
              maxLength: 70,
              admin: { description: `Opcional. Si lo dejas vacío: "${t.google.titulo}".` },
            },
            {
              name: 'metaDescripcion',
              label: 'Descripción para Google',
              type: 'textarea',
              maxLength: 160,
              admin: { description: 'Opcional, máximo 160 caracteres.' },
            },
          ],
        },
      ],
    },
  ],
}
