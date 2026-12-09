import type { Field, GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/** Las dos páginas informativas que comparten plantilla (Figma "Giftcards") */
export type ClavePagina = 'giftcards' | 'clasesGrupales'

export type TextosPagina = {
  titulo: string
  bajada: string
  tituloFormulario: string
  placeholderMensaje: string
  nota: string
  paso1: string
  paso2: string
  paso3: string
  /** Para Google si no se escribe una descripción en el panel */
  descripcion: string
}

/**
 * Textos por defecto. Los de Giftcards son los del Figma; los de Clases grupales son
 * PROVISORIOS (el Figma no trae esa página): se reemplazan cuando la cliente los defina.
 */
export const textosPaginas: Record<ClavePagina, TextosPagina> = {
  giftcards: {
    titulo: 'Giftcards de maquillaje y peinado',
    bajada: 'Escríbenos y nosotras nos encargamos del resto.',
    tituloFormulario: 'Me interesa una giftcard',
    placeholderMensaje: 'Cuéntanos qué quieres regalar…',
    nota: 'Te responderemos por email o WhatsApp.',
    paso1: 'Nos escribes con el monto o servicio a regalar',
    paso2: 'Coordinamos el pago y emitimos la giftcard',
    paso3: 'La festejada agenda su hora cuando quiera',
    descripcion:
      'Regala una sesión de maquillaje o peinado con una profesional muac. Escríbenos con el monto o servicio y nosotras nos encargamos del resto.',
  },
  clasesGrupales: {
    titulo: 'Clases grupales de automaquillaje',
    bajada: 'Aprendan juntas con una profesional muac, donde y cuando quieran.',
    tituloFormulario: 'Me interesa una clase grupal',
    placeholderMensaje: 'Cuéntanos cuántas son, en qué comuna y qué fecha tienes en mente…',
    nota: 'Te responderemos por email o WhatsApp.',
    paso1: 'Nos cuentas cuántas son, dónde y cuándo',
    paso2: 'Te proponemos profesional, programa y valor',
    paso3: 'Confirmamos la fecha y llegamos con todo listo',
    descripcion:
      'Clases grupales de automaquillaje con una profesional muac, para amigas, familia o equipos de trabajo. Escríbenos y armamos la clase a tu medida.',
  },
}

/** Al guardar, las dos páginas se actualizan sin tener que volver a publicar el sitio */
const actualizarPaginas: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      revalidateTag('global_giftcards-y-clases', 'max')
    } catch {
      payload.logger.warn('Giftcards y clases guardado desde un script: se verá al volver a guardarlo desde el panel')
    }
  }
  return doc
}

/** Mismos campos para las dos páginas; solo cambian los textos por defecto */
const camposPagina = (clave: ClavePagina): Field[] => {
  const t = textosPaginas[clave]
  return [
    {
      type: 'collapsible',
      label: 'Encabezado',
      fields: [
        { name: 'titulo', label: 'Título', type: 'text', defaultValue: t.titulo },
        {
          name: 'bajada',
          label: 'Texto bajo el título',
          type: 'textarea',
          defaultValue: t.bajada,
          admin: { rows: 3 },
        },
        {
          name: 'imagen',
          label: 'Foto',
          type: 'upload',
          relationTo: 'media',
          admin: { description: 'Opcional. Si no eliges una, se usa la del diseño. Ideal: horizontal.' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Formulario',
      fields: [
        { name: 'tituloFormulario', label: 'Título del formulario', type: 'text', defaultValue: t.tituloFormulario },
        {
          name: 'placeholderMensaje',
          label: 'Texto guía del mensaje',
          type: 'text',
          defaultValue: t.placeholderMensaje,
          admin: { description: 'Se ve en gris dentro del cuadro del mensaje, antes de escribir.' },
        },
        { name: 'nota', label: 'Nota bajo el botón', type: 'text', defaultValue: t.nota },
      ],
    },
    {
      type: 'collapsible',
      label: 'Pasos (franja 01 · 02 · 03)',
      fields: [
        {
          type: 'row',
          fields: (['paso1', 'paso2', 'paso3'] as const).map((paso, i) => ({
            name: paso,
            label: `Paso ${i + 1}`,
            type: 'textarea' as const,
            defaultValue: t[paso],
            admin: { width: '33%', rows: 3 },
          })),
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Google',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'metaTitulo',
          label: 'Título para Google',
          type: 'text',
          admin: { description: `Opcional. Si lo dejas vacío: "${t.titulo} | muac".` },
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
  ]
}

/** Contenido editable de las páginas Giftcards y Clases grupales */
export const GiftcardsYClases: GlobalConfig = {
  slug: 'giftcards-y-clases',
  label: 'Giftcards y clases',
  typescript: { interface: 'GiftcardsYClases' },
  access: {
    read: anyone,
    update: authenticated,
  },
  admin: {
    group: 'Páginas',
    description:
      'Textos e imágenes de las páginas Giftcards y Clases grupales. Los campos vacíos usan el texto del diseño. Las consultas que llegan se ven en Consultas.',
  },
  hooks: {
    afterChange: [actualizarPaginas],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'giftcards',
          label: 'Giftcards',
          interfaceName: 'PaginaConsulta',
          fields: camposPagina('giftcards'),
        },
        {
          name: 'clasesGrupales',
          label: 'Clases grupales',
          interfaceName: 'PaginaConsulta',
          fields: camposPagina('clasesGrupales'),
        },
      ],
    },
  ],
}
