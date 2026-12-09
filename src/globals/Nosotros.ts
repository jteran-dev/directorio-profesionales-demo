import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/**
 * Textos por defecto de "Quiénes somos". Los de la historia son PROVISORIOS:
 * se reemplazan por los del redactor de Delta cuando estén listos.
 */
export const textosNosotros = {
  titulo: 'Nosotros',
  tituloHistoria: 'Quiénes somos',
  historia:
    'muac nace para que encontrar a la maquilladora o peinadora indicada sea simple y confiable. Reunimos en un solo lugar a profesionales con experiencia en novias, eventos sociales y producciones, que llegan a donde estés o te reciben en su espacio.\n\nRevisamos el trabajo de cada profesional antes de sumarla a la red, para que puedas elegir con tranquilidad, ver su portafolio y agendar tu hora en pocos pasos.',
  textoBoton: 'Conoce a nuestras profesionales',
  enlaceBoton: '/profesionales',
  tituloEquipo: 'Equipo',
  llamado: '¿Lista para tu próximo evento?',
  textoBotonLlamado: 'Agenda tu hora',
}

/** Al guardar, la página se actualiza sin tener que volver a publicar el sitio */
const actualizarPagina: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      revalidateTag('global_nosotros', 'max')
    } catch {
      payload.logger.warn('Quiénes somos guardado desde un script: se verá al volver a guardarlo desde el panel')
    }
  }
  return doc
}

const validarEnlace = (value: string | null | undefined) =>
  !value || /^(\/|https:\/\/)/.test(value) || 'Debe empezar con / (página del sitio) o https://'

/** Contenido editable de la página "Quiénes somos" (menú: Nosotros) */
export const Nosotros: GlobalConfig = {
  slug: 'nosotros',
  label: 'Quiénes somos',
  access: {
    read: anyone,
    update: authenticated,
  },
  admin: {
    group: 'Páginas',
    description: 'Textos e imágenes de la página Nosotros. Los campos vacíos usan el texto del diseño.',
  },
  hooks: {
    afterChange: [actualizarPagina],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Portada',
          fields: [
            {
              name: 'titulo',
              label: 'Título sobre la foto',
              type: 'text',
              defaultValue: textosNosotros.titulo,
            },
            {
              name: 'imagenPortada',
              label: 'Foto de la portada',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Opcional. Si no eliges una, se usa la del diseño. Ideal: horizontal y ancha.' },
            },
          ],
        },
        {
          label: 'Historia',
          fields: [
            {
              name: 'tituloHistoria',
              label: 'Título',
              type: 'text',
              defaultValue: textosNosotros.tituloHistoria,
            },
            {
              name: 'historia',
              label: 'Texto',
              type: 'textarea',
              defaultValue: textosNosotros.historia,
              admin: {
                rows: 8,
                description: 'Deja una línea en blanco para separar párrafos.',
              },
            },
            {
              name: 'imagenHistoria',
              label: 'Foto',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Opcional. Si no eliges una, se usa la del diseño.' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'textoBoton',
                  label: 'Texto del botón',
                  type: 'text',
                  defaultValue: textosNosotros.textoBoton,
                  admin: { width: '50%' },
                },
                {
                  name: 'enlaceBoton',
                  label: 'Enlace del botón',
                  type: 'text',
                  defaultValue: textosNosotros.enlaceBoton,
                  validate: validarEnlace,
                  admin: { width: '50%', description: 'Ej: /profesionales o https://…' },
                },
              ],
            },
          ],
        },
        {
          label: 'Equipo',
          fields: [
            {
              name: 'tituloEquipo',
              label: 'Título',
              type: 'text',
              defaultValue: textosNosotros.tituloEquipo,
            },
            {
              name: 'equipo',
              label: 'Integrantes',
              labels: { singular: 'Integrante', plural: 'Integrantes' },
              type: 'array',
              admin: {
                description: 'Si no agregas integrantes, la sección no se muestra. Con más de 4 aparecen flechas.',
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'foto',
                  label: 'Foto',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'nombre', label: 'Nombre', type: 'text', required: true, admin: { width: '50%' } },
                    { name: 'cargo', label: 'Cargo o especialidad', type: 'text', admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Llamado final',
          fields: [
            {
              name: 'llamado',
              label: 'Texto de la franja negra',
              type: 'text',
              defaultValue: textosNosotros.llamado,
            },
            {
              name: 'textoBotonLlamado',
              label: 'Texto del botón (lleva a Nuestras profesionales)',
              type: 'text',
              defaultValue: textosNosotros.textoBotonLlamado,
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
              admin: { description: 'Opcional. Si lo dejas vacío: "Quiénes somos | muac".' },
            },
            {
              name: 'metaDescripcion',
              label: 'Descripción para Google',
              type: 'textarea',
              maxLength: 160,
              admin: { description: 'Opcional, máximo 160 caracteres. Si la dejas vacía se usa el inicio de la historia.' },
            },
          ],
        },
      ],
    },
  ],
}
