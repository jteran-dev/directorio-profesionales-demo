import type { Field, GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { editorLegal } from '../fields/editorLegal'

/** Las dos páginas legales del pie de página */
export type ClaveLegal = 'privacidad' | 'terminos'

export const titulosLegales: Record<ClaveLegal, string> = {
  privacidad: 'Política de privacidad',
  terminos: 'Términos y condiciones',
}

/** Al guardar, las páginas se actualizan sin tener que volver a publicar el sitio */
const actualizarPaginas: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      revalidateTag('global_legales', 'max')
    } catch {
      payload.logger.warn('Textos legales guardados desde un script: se verán al volver a guardarlos desde el panel')
    }
  }
  return doc
}

const camposLegal = (clave: ClaveLegal): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'titulo',
        label: 'Título',
        type: 'text',
        defaultValue: titulosLegales[clave],
        admin: { width: '60%' },
      },
      {
        name: 'actualizado',
        label: 'Última actualización',
        type: 'date',
        admin: {
          width: '40%',
          date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMMM yyyy' },
          description: 'Se muestra bajo el título. Cámbiala cada vez que modifiques el texto.',
        },
      },
    ],
  },
  {
    name: 'contenido',
    label: 'Texto',
    type: 'richText',
    editor: editorLegal,
    admin: {
      description:
        'Puedes pegarlo desde Word o Google Docs. Usa "Título 2" para cada sección y "Título 3" para los subtítulos. Mientras esté vacío, la página muestra un aviso y Google no la indexa.',
    },
  },
  {
    name: 'metaDescripcion',
    label: 'Descripción para Google',
    type: 'textarea',
    maxLength: 160,
    admin: { description: 'Opcional, máximo 160 caracteres.' },
  },
]

/** Política de privacidad y Términos y condiciones (textos que entrega la clienta) */
export const Legales: GlobalConfig = {
  slug: 'legales',
  label: 'Textos legales',
  typescript: { interface: 'Legales' },
  access: {
    read: anyone,
    update: authenticated,
  },
  admin: {
    group: 'Páginas',
    description: 'Política de privacidad y Términos y condiciones. Se enlazan desde el pie de página y los formularios.',
  },
  hooks: {
    afterChange: [actualizarPaginas],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'privacidad',
          label: 'Política de privacidad',
          interfaceName: 'PaginaLegal',
          fields: camposLegal('privacidad'),
        },
        {
          name: 'terminos',
          label: 'Términos y condiciones',
          interfaceName: 'PaginaLegal',
          fields: camposLegal('terminos'),
        },
      ],
    },
  ],
}
