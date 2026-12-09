import crypto from 'crypto'
import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
  FieldAccess,
  Validate,
} from 'payload'

import { authenticated } from '../access/authenticated'
import { enviarEnlacePago } from '../utilities/correosMembresia'
import { getServerSideURL } from '../utilities/getURL'
import { OPCIONES_PLAN, rutaPagoMembresia } from '../utilities/membresia'
import { profesionalesPublicadas } from '../access/profesionalesPublicadas'
import { campoSlug, slugDesdeNombre } from '../utilities/slugify'
import { slugSinChoques } from '../utilities/slugsDirectorio'
import { esInstagramValido, limpiarInstagram } from '../utilities/validaciones'

/** Obligatorio solo para publicar: una ficha recién creada desde una postulación puede estar incompleta */
const obligatorioParaPublicar: Validate = (valor, { data }) => {
  const vacio = valor == null || (Array.isArray(valor) && valor.length === 0)
  return vacio && (data as { activa?: boolean })?.activa
    ? 'Obligatorio para publicar el perfil (o desmarca "Activa").'
    : true
}

/** Campos privados: solo se leen con sesión iniciada (no salen en el sitio ni en la API pública) */
const soloConSesion: FieldAccess = ({ req: { user } }) => Boolean(user)
const soloAdministradora = { read: soloConSesion }

/** Link de pago de la membresía: se crea solo y se guarda para mostrarlo en el panel */
const prepararMembresia: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const membresia = { ...(originalDoc?.membresia ?? {}), ...(data.membresia ?? {}) }
  if (!membresia.tokenPago) membresia.tokenPago = crypto.randomBytes(24).toString('base64url')
  membresia.enlacePago = `${getServerSideURL()}${rutaPagoMembresia(membresia.tokenPago)}`
  if (membresia.enviarEnlace) {
    req.context.enviarEnlacePago = true
    membresia.enviarEnlace = false
  }
  return { ...data, membresia }
}

const enviarEnlaceSiSePidio: CollectionAfterChangeHook = async ({ doc, req }) => {
  if (req.context.enviarEnlacePago) {
    req.context.enviarEnlacePago = false
    const enviado = await enviarEnlacePago(req.payload, doc)
    req.payload.logger.info(`Link de pago de ${doc.nombre}: ${enviado ? 'enviado' : 'no enviado (sin correo)'}`)
  }
  return doc
}

/**
 * Ficha de cada maquilladora o peinadora.
 * Solo aparece en el sitio si está activa y con la membresía vigente
 * (ver access/profesionalesPublicadas.ts).
 */
export const Profesionales: CollectionConfig = {
  slug: 'profesionales',
  labels: { singular: 'Profesional', plural: 'Profesionales' },
  access: {
    create: authenticated,
    read: profesionalesPublicadas,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'comunas', 'servicios', 'activa'],
    listSearchableFields: ['nombre', 'instagram'],
    group: 'Directorio',
  },
  defaultSort: 'nombre',
  hooks: {
    beforeValidate: [slugDesdeNombre],
    beforeChange: [slugSinChoques, prepararMembresia],
    afterChange: [enviarEnlaceSiSePidio],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Perfil',
          fields: [
            {
              name: 'nombre',
              label: 'Nombre completo',
              type: 'text',
              required: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'email',
                  label: 'Correo (privado)',
                  type: 'email',
                  access: soloAdministradora,
                  admin: {
                    width: '50%',
                    description: 'No se muestra en el sitio. Aquí le llegan el link de pago y los avisos de membresía.',
                  },
                },
                {
                  name: 'telefono',
                  label: 'Teléfono (privado)',
                  type: 'text',
                  access: soloAdministradora,
                  admin: { width: '50%', description: 'No se muestra en el sitio.' },
                },
              ],
            },
            {
              name: 'foto',
              label: 'Foto de perfil',
              type: 'upload',
              relationTo: 'media',
              validate: obligatorioParaPublicar,
              admin: { description: 'Obligatoria para publicar el perfil.' },
            },
            {
              name: 'instagram',
              label: 'Usuario de Instagram',
              type: 'text',
              admin: {
                description: 'Sin @. También puedes pegar el link del perfil y se limpia solo.',
              },
              hooks: {
                // Acepta "@usuario" o "https://instagram.com/usuario/" y guarda solo "usuario"
                beforeValidate: [
                  ({ value }) => (typeof value === 'string' ? limpiarInstagram(value) : value),
                ],
              },
              validate: (value: string | null | undefined) =>
                !value ||
                esInstagramValido(value) ||
                'Usuario no válido: solo letras, números, puntos y guiones bajos.',
            },
            {
              name: 'descripcion',
              label: 'Presentación',
              type: 'textarea',
              maxLength: 600,
              admin: {
                description:
                  'Texto breve que aparece bajo su nombre en el perfil (máximo 600 caracteres). También se usa como descripción para Google.',
                rows: 4,
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'comunas',
                  label: 'Comunas donde trabaja',
                  type: 'relationship',
                  relationTo: 'comunas',
                  hasMany: true,
                  validate: obligatorioParaPublicar,
                  admin: { width: '50%' },
                },
                {
                  name: 'servicios',
                  label: 'Servicios',
                  type: 'relationship',
                  relationTo: 'servicios',
                  hasMany: true,
                  validate: obligatorioParaPublicar,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'modalidad',
                  label: 'Modalidad',
                  type: 'select',
                  hasMany: true,
                  required: true,
                  options: [
                    { label: 'En local', value: 'local' },
                    { label: 'A domicilio', value: 'domicilio' },
                  ],
                  admin: { width: '50%' },
                },
                {
                  name: 'tipos',
                  label: 'Tipos de evento',
                  type: 'relationship',
                  relationTo: 'tipos',
                  hasMany: true,
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
        {
          label: 'Galería de trabajos',
          fields: [
            {
              name: 'galeria',
              label: 'Fotos de trabajos',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: {
                description: 'Portafolio que se muestra en el perfil. Puedes subir varias a la vez.',
              },
            },
          ],
        },
        {
          label: 'Reservas',
          fields: [
            {
              name: 'reservoId',
              label: 'ID en Reservo',
              type: 'text',
              admin: {
                description:
                  'Identificador de la profesional en Reservo (ej: 123e4567-e89b-12d3-a456-426614174000). Con este dato el botón "Ver disponibilidad" abre la reserva dentro del sitio. Lo completa Delta Digital.',
              },
              validate: (value: string | null | undefined) =>
                !value ||
                value === 'MUESTRA' ||
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim()) ||
                'El ID de Reservo tiene el formato xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
            },
            {
              name: 'direccionLocal',
              label: 'Dirección del local',
              type: 'text',
              maxLength: 160,
              admin: {
                description:
                  'Solo si atiende en local. Se muestra a la clienta al reservar en modalidad "En local".',
                condition: (datos) => Array.isArray(datos?.modalidad) && datos.modalidad.includes('local'),
              },
            },
            {
              name: 'calendarioIcal',
              label: 'Calendario personal (dirección iCal)',
              type: 'text',
              access: soloAdministradora,
              admin: {
                description:
                  'Opcional y privado. Las horas ocupadas en el calendario personal de la profesional no se ofrecen al reservar en el sitio. En Google Calendar: Configuración → su calendario → Integrar calendario → "Dirección secreta en formato iCal". Copia y pega esa dirección aquí.',
              },
              validate: (value: string | null | undefined) =>
                !value ||
                /^(https|webcal):\/\/\S+$/i.test(value.trim()) ||
                'Pega la dirección completa (empieza con https:// o webcal://).',
            },
            {
              name: 'reservoUrl',
              label: 'URL de agenda en Reservo',
              type: 'text',
              admin: {
                description:
                  'Opcional. Enlace de respaldo si la reserva dentro del sitio no está disponible (por ejemplo, si Reservo no responde).',
              },
              validate: (value: string | null | undefined) =>
                !value || /^https:\/\//.test(value) || 'Debe empezar con https://',
            },
          ],
        },
      ],
    },

    // Barra lateral
    campoSlug('nombre'),
    {
      name: 'activa',
      label: 'Activa',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: 'Desmárcala para sacarla del sitio de inmediato.',
      },
    },
    {
      name: 'destacada',
      label: 'Destacada',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description:
          'Aparece en "Profesionales destacadas" del inicio y primero en el orden "Recomendados" del directorio.',
      },
    },
    {
      name: 'membresia',
      label: 'Membresía',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: [
        {
          name: 'plan',
          label: 'Plan',
          type: 'select',
          options: OPCIONES_PLAN,
          admin: {
            description: 'Completo: con reserva en línea. Básico: perfil y difusión (el botón lleva a WhatsApp de muac).',
          },
        },
        {
          name: 'estado',
          label: 'Estado',
          type: 'select',
          required: true,
          defaultValue: 'pendiente',
          options: [
            { label: 'Pendiente de pago', value: 'pendiente' },
            { label: 'Activa', value: 'activa' },
            { label: 'Por vencer', value: 'por_vencer' },
            { label: 'Vencida', value: 'vencida' },
          ],
        },
        {
          name: 'vence',
          label: 'Vence el',
          type: 'date',
          admin: {
            date: { pickerAppearance: 'dayOnly', displayFormat: 'dd-MM-yyyy' },
          },
          validate: (value: Date | string | null | undefined, { siblingData }: { siblingData: unknown }) => {
            const estado = (siblingData as { estado?: string })?.estado
            if ((estado === 'activa' || estado === 'por_vencer') && !value) {
              return 'Indica hasta cuándo está pagada la membresía.'
            }
            return true
          },
        },
        {
          name: 'medio',
          label: 'Medio de pago',
          type: 'select',
          options: [
            { label: 'Mercado Pago (suscripción)', value: 'mercadopago' },
            { label: 'Transferencia', value: 'transferencia' },
            { label: 'Otro', value: 'otro' },
          ],
          admin: { description: 'Se completa solo con cada pago (ver Pagos de membresía).' },
        },
        {
          name: 'enlacePago',
          label: 'Link de pago',
          type: 'text',
          access: soloAdministradora,
          hooks: {
            // Siempre con la dirección del sitio actual (local, staging o producción)
            afterRead: [
              ({ siblingData, value }) =>
                siblingData?.tokenPago ? `${getServerSideURL()}${rutaPagoMembresia(siblingData.tokenPago)}` : value,
            ],
          },
          admin: {
            readOnly: true,
            description: 'Para elegir plan y pagar. Puedes copiarlo y enviarlo por WhatsApp.',
          },
        },
        {
          name: 'enviarEnlace',
          label: 'Enviar el link de pago por correo al guardar',
          type: 'checkbox',
          defaultValue: false,
          access: soloAdministradora,
        },
        {
          name: 'suscripcion',
          label: 'Suscripción en Mercado Pago',
          type: 'text',
          access: soloAdministradora,
          admin: { readOnly: true },
        },
        {
          name: 'estadoSuscripcion',
          label: 'Estado de la suscripción',
          type: 'select',
          access: soloAdministradora,
          options: [
            { label: 'Esperando que ingrese su tarjeta', value: 'pending' },
            { label: 'Activa (cobro automático)', value: 'authorized' },
            { label: 'Pausada', value: 'paused' },
            { label: 'Cancelada', value: 'cancelled' },
          ],
          admin: { readOnly: true },
        },
        {
          name: 'tokenPago',
          type: 'text',
          index: true,
          access: soloAdministradora,
          admin: { hidden: true },
        },
        {
          name: 'pruebaUsada',
          type: 'checkbox',
          defaultValue: false,
          access: soloAdministradora,
          admin: { hidden: true },
        },
        {
          // Último aviso enviado ("por_vencer:2027-01-05"), para no repetirlo
          name: 'ultimoAviso',
          type: 'text',
          access: soloAdministradora,
          admin: { hidden: true },
        },
      ],
    },
  ],
}
