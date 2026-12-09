import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/** Textos por defecto del pie de página (los del Figma). Se usan si el campo está vacío. */
export const textosPorDefecto = {
  tituloLlamado: 'Convierte tu talento en tu próximo paso profesional',
  subtituloLlamado: 'Dale una vitrina a tu trabajo y déjanos el resto a nosotras. Súmate a muac.',
  descripcion:
    'Una red exclusiva de profesionales para servicios de maquillaje y peinado a domicilio.',
  email: 'contacto@ejemplo.cl',
  telefono: '+569 1234 5678',
  // Mismo número del pie de página, en el formato de WhatsApp (botón flotante y respaldos de reserva)
  whatsapp: '56912345678',
}

/** Al guardar los ajustes, el sitio se actualiza sin tener que volver a publicarlo. */
const actualizarSitio: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      revalidateTag('global_ajustes', 'max')
      payload.logger.info('Sitio actualizado con los nuevos ajustes')
    } catch {
      // Pasa cuando se guarda desde un script fuera de Next.js (ahí no se puede limpiar la caché)
      payload.logger.warn(
        'Ajustes guardados desde un script: para verlos en el sitio, vuelve a guardarlos desde el panel',
      )
    }
  }
  return doc
}

const validarUrl = (value: string | null | undefined) =>
  !value || /^https:\/\//.test(value) || 'Debe empezar con https://'

/**
 * Ajustes generales del sitio que la clienta edita desde el panel:
 * contacto, redes sociales, textos del pie de página, WhatsApp,
 * barra de promociones y botón Tienda.
 */
export const Ajustes: GlobalConfig = {
  slug: 'ajustes',
  label: 'Ajustes del sitio',
  access: {
    read: anyone,
    update: authenticated,
  },
  admin: {
    group: 'Configuración',
  },
  hooks: {
    afterChange: [actualizarSitio],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contacto',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'whatsapp',
                  label: 'Número de WhatsApp',
                  type: 'text',
                  defaultValue: textosPorDefecto.whatsapp,
                  admin: {
                    width: '50%',
                    description:
                      'Con código de país. Ej: 56912345678 (se quitan espacios y + solos). Si lo dejas vacío, no se muestra el botón.',
                  },
                  hooks: {
                    beforeValidate: [
                      ({ value }) => (typeof value === 'string' ? value.replace(/\D/g, '') : value),
                    ],
                  },
                  validate: (value: string | null | undefined) =>
                    !value || /^\d{8,15}$/.test(value) || 'Número no válido. Ej: 56912345678',
                },
                {
                  name: 'emailNotificaciones',
                  label: 'Correo que recibe las notificaciones',
                  type: 'email',
                  defaultValue: textosPorDefecto.email,
                  admin: {
                    width: '50%',
                    description:
                      'Aquí llegan las postulaciones, consultas y avisos de membresía. No se muestra en el sitio.',
                  },
                },
              ],
            },
            {
              name: 'contacto',
              label: 'Datos de contacto (se muestran en el pie de página)',
              type: 'group',
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'email',
                      label: 'Correo de contacto',
                      type: 'email',
                      defaultValue: textosPorDefecto.email,
                      admin: { width: '50%' },
                    },
                    {
                      name: 'telefono',
                      label: 'Teléfono',
                      type: 'text',
                      defaultValue: textosPorDefecto.telefono,
                      admin: { width: '50%', placeholder: '+56 9 1234 5678' },
                    },
                  ],
                },
                {
                  name: 'direccion',
                  label: 'Dirección o zona de atención',
                  type: 'text',
                },
              ],
            },
            {
              name: 'redes',
              label: 'Redes sociales',
              type: 'group',
              admin: {
                description: 'Pega el link completo del perfil. Si un campo queda vacío, ese botón no se muestra.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'instagram',
                      label: 'Instagram',
                      type: 'text',
                      admin: { width: '50%', placeholder: 'https://www.instagram.com/muac.cl' },
                      validate: validarUrl,
                    },
                    {
                      name: 'facebook',
                      label: 'Facebook',
                      type: 'text',
                      admin: { width: '50%', placeholder: 'https://www.facebook.com/muac.cl' },
                      validate: validarUrl,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Pie de página',
          fields: [
            {
              name: 'pieDePagina',
              label: false,
              type: 'group',
              fields: [
                {
                  name: 'tituloLlamado',
                  label: 'Título del llamado a postular',
                  type: 'text',
                  defaultValue: textosPorDefecto.tituloLlamado,
                },
                {
                  name: 'subtituloLlamado',
                  label: 'Texto bajo el título',
                  type: 'text',
                  defaultValue: textosPorDefecto.subtituloLlamado,
                },
                {
                  name: 'descripcion',
                  label: 'Descripción junto al logo',
                  type: 'textarea',
                  defaultValue: textosPorDefecto.descripcion,
                  admin: {
                    description: 'Texto breve sobre muac que aparece bajo el logo.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Barra de promociones',
          fields: [
            {
              name: 'barraPromociones',
              label: false,
              type: 'group',
              fields: [
                {
                  name: 'activa',
                  label: 'Mostrar la barra',
                  type: 'checkbox',
                  defaultValue: false,
                },
                {
                  name: 'texto',
                  label: 'Texto',
                  type: 'text',
                  admin: {
                    condition: (_data, siblingData) => Boolean(siblingData?.activa),
                  },
                  validate: (value: string | null | undefined, { siblingData }: { siblingData: unknown }) =>
                    !(siblingData as { activa?: boolean })?.activa ||
                    Boolean(value) ||
                    'Escribe el texto que mostrará la barra.',
                },
              ],
            },
          ],
        },
        {
          label: 'Botón Tienda',
          fields: [
            {
              name: 'botonTienda',
              label: false,
              type: 'group',
              fields: [
                {
                  name: 'activo',
                  label: 'Mostrar el botón',
                  type: 'checkbox',
                  defaultValue: false,
                },
                {
                  name: 'url',
                  label: 'URL de la tienda',
                  type: 'text',
                  admin: {
                    condition: (_data, siblingData) => Boolean(siblingData?.activo),
                  },
                  validate: (value: string | null | undefined, { siblingData }: { siblingData: unknown }) => {
                    if (!(siblingData as { activo?: boolean })?.activo) return true
                    if (!value) return 'Indica la URL de la tienda.'
                    return /^https:\/\//.test(value) || 'Debe empezar con https://'
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
