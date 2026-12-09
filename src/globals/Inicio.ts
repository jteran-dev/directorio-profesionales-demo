import type { Field, GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { revalidateTag } from 'next/cache'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/** Textos del Figma para la portada. Un campo vacío en el panel vuelve a estos. */
export const textosInicio = {
  portada: {
    titulo: 'Una experiencia a tu altura',
    bajada:
      'Maquillaje y peinado a domicilio en Santiago y regiones. Cotiza y reserva para tus eventos o producciones. Encuentra a las mejores profesionales en un solo lugar.',
    textoBoton: 'Agenda tu hora',
  },
  comoFunciona: {
    antetitulo: '¿Cómo funciona?',
    titulo: 'Agenda en tres simples pasos',
    bajada:
      'Una experiencia de reserva diseñada para que encuentres a la profesional perfecta de forma rápida y confiable.',
    pasos: [
      {
        titulo: 'Busca la comuna y servicio',
        texto: 'Filtra según tu ubicación y el tipo de atención que buscas',
      },
      {
        titulo: 'Elige profesional y fecha',
        texto: 'Selecciona y agenda tu hora con la profesional que prefieras.',
      },
      {
        titulo: 'Confirma tu cita',
        texto:
          'Ingresa tus datos para recibir el correo de confirmación con las instrucciones de reserva',
      },
    ],
  },
  destacadas: {
    titulo: 'Profesionales destacadas',
    textoBoton: 'Explorar todas',
  },
  reserva: {
    titulo: 'Reserva sin preocupaciones',
    bajada:
      'Las mejores maquilladoras en la puerta de tu casa. Te invitamos a descubrir nuestros servicios, siempre a tu medida.',
    textoBoton: 'Agenda tu hora',
  },
  tiposDeServicio: {
    titulo: 'Tipos de servicios',
    /** tipo: tipo de evento (slug) que filtra la tarjeta si no se elige otro en el panel */
    tarjetas: [
      { texto: 'Editorial · sesión de fotos', tipo: 'editorial-fotos' },
      { texto: 'Novias y madrinas', tipo: 'novias-y-madrinas' },
      { texto: 'Social · invitada', tipo: 'social-invitada' },
    ],
  },
  google: {
    titulo: 'muac · Maquillaje y peinado a domicilio en Santiago y regiones',
    descripcion:
      'Encuentra a las mejores profesionales de maquillaje y peinado en un solo lugar. Revisa su trabajo, elige comuna y servicio, y agenda tu hora.',
  },
}

/** Al guardar, la portada se actualiza sin tener que volver a publicar el sitio */
const actualizarPortada: GlobalAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    try {
      revalidateTag('global_inicio', 'max')
    } catch {
      payload.logger.warn(
        'Inicio guardado desde un script: se verá al volver a guardarlo desde el panel',
      )
    }
  }
  return doc
}

const foto = (descripcion: string): Field => ({
  name: 'imagen',
  label: 'Foto',
  type: 'upload',
  relationTo: 'media',
  admin: { description: `Opcional. Si no eliges una, se usa la del diseño. ${descripcion}` },
})

const textoBoton = (defaultValue: string): Field => ({
  name: 'textoBoton',
  label: 'Texto del botón (lleva a Nuestras profesionales)',
  type: 'text',
  maxLength: 30,
  defaultValue,
})

const { portada, comoFunciona, destacadas, reserva, tiposDeServicio, google } = textosInicio

/** Contenido editable de la portada del sitio (Home) */
export const Inicio: GlobalConfig = {
  slug: 'inicio',
  label: 'Inicio',
  typescript: { interface: 'Inicio' },
  access: {
    read: anyone,
    update: authenticated,
  },
  admin: {
    group: 'Páginas',
    description:
      'Textos e imágenes de la portada. Los campos vacíos usan el texto y la foto del diseño. El buscador y las profesionales destacadas se arman solos con los datos del directorio.',
  },
  hooks: {
    afterChange: [actualizarPortada],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'portada',
          label: 'Portada',
          fields: [
            {
              name: 'titulo',
              label: 'Título',
              type: 'text',
              maxLength: 60,
              defaultValue: portada.titulo,
            },
            {
              name: 'bajada',
              label: 'Texto bajo el título',
              type: 'textarea',
              maxLength: 300,
              defaultValue: portada.bajada,
              admin: { rows: 3 },
            },
            textoBoton(portada.textoBoton),
            foto(
              'Ideal: horizontal, de al menos 1920 px de ancho, con la persona hacia la derecha para que el texto se lea.',
            ),
          ],
        },
        {
          name: 'comoFunciona',
          label: 'Cómo funciona',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'antetitulo',
                  label: 'Texto sobre el título',
                  type: 'text',
                  maxLength: 40,
                  defaultValue: comoFunciona.antetitulo,
                  admin: { width: '40%' },
                },
                {
                  name: 'titulo',
                  label: 'Título',
                  type: 'text',
                  maxLength: 60,
                  defaultValue: comoFunciona.titulo,
                  admin: { width: '60%' },
                },
              ],
            },
            {
              name: 'bajada',
              label: 'Texto bajo el título',
              type: 'textarea',
              maxLength: 250,
              defaultValue: comoFunciona.bajada,
              admin: { rows: 2 },
            },
            ...comoFunciona.pasos.map(
              (paso, i): Field => ({
                name: `paso${i + 1}`,
                label: `Paso 0${i + 1}`,
                type: 'group',
                fields: [
                  {
                    type: 'row',
                    fields: [
                      {
                        name: 'titulo',
                        label: 'Título',
                        type: 'text',
                        maxLength: 40,
                        defaultValue: paso.titulo,
                        admin: { width: '40%' },
                      },
                      {
                        name: 'texto',
                        label: 'Texto',
                        type: 'textarea',
                        maxLength: 140,
                        defaultValue: paso.texto,
                        admin: { width: '60%', rows: 2 },
                      },
                    ],
                  },
                ],
              }),
            ),
            foto(
              'Ideal: vertical (590 × 780 px o proporcional). Se ve solo en pantallas de escritorio.',
            ),
          ],
        },
        {
          name: 'destacadas',
          label: 'Profesionales destacadas',
          description:
            'Se muestran 4 profesionales: primero las marcadas como Destacada en Profesionales y, si faltan, las siguientes por nombre.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'titulo',
                  label: 'Título',
                  type: 'text',
                  maxLength: 50,
                  defaultValue: destacadas.titulo,
                  admin: { width: '60%' },
                },
                {
                  name: 'textoBoton',
                  label: 'Texto del botón',
                  type: 'text',
                  maxLength: 30,
                  defaultValue: destacadas.textoBoton,
                  admin: { width: '40%' },
                },
              ],
            },
          ],
        },
        {
          name: 'reserva',
          label: 'Banner de reserva',
          fields: [
            {
              name: 'titulo',
              label: 'Título',
              type: 'text',
              maxLength: 50,
              defaultValue: reserva.titulo,
            },
            {
              name: 'bajada',
              label: 'Texto',
              type: 'textarea',
              maxLength: 250,
              defaultValue: reserva.bajada,
              admin: { rows: 3 },
            },
            textoBoton(reserva.textoBoton),
            foto(
              'Ideal: horizontal, de al menos 1920 px de ancho. El texto va sobre la parte de abajo.',
            ),
          ],
        },
        {
          name: 'tiposDeServicio',
          label: 'Tipos de servicio',
          fields: [
            {
              name: 'titulo',
              label: 'Título',
              type: 'text',
              maxLength: 50,
              defaultValue: tiposDeServicio.titulo,
            },
            ...tiposDeServicio.tarjetas.map(
              (tarjeta, i): Field => ({
                name: `tarjeta${i + 1}`,
                label: `Tarjeta ${i + 1}`,
                type: 'group',
                fields: [
                  {
                    type: 'row',
                    fields: [
                      {
                        name: 'texto',
                        label: 'Texto',
                        type: 'text',
                        maxLength: 40,
                        defaultValue: tarjeta.texto,
                        admin: { width: '50%' },
                      },
                      {
                        name: 'tipo',
                        label: 'Tipo de evento que muestra',
                        type: 'relationship',
                        relationTo: 'tipos',
                        admin: {
                          width: '50%',
                          description: `Al hacer clic abre el directorio filtrado por este tipo. Si lo dejas vacío: "${tarjeta.texto}".`,
                        },
                      },
                    ],
                  },
                  foto('Ideal: vertical (553 × 600 px o proporcional).'),
                ],
              }),
            ),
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
              admin: { description: `Opcional. Si lo dejas vacío: "${google.titulo}".` },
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
