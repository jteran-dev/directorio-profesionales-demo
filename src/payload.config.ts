import { postgresAdapter } from '@payloadcms/db-postgres'
import sharp from 'sharp'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { es } from '@payloadcms/translations/languages/es'

import { Consultas } from './collections/Consultas'
import { Documentos } from './collections/Documentos'
import { Comunas, Servicios, Tipos } from './collections/Listas'
import { Media } from './collections/Media'
import { Pagos } from './collections/Pagos'
import { Postulaciones } from './collections/Postulaciones'
import { Profesionales } from './collections/Profesionales'
import { Reservas } from './collections/Reservas'
import { Users } from './collections/Users'
import { Ajustes } from './globals/Ajustes'
import { GiftcardsYClases } from './globals/GiftcardsYClases'
import { Inicio } from './globals/Inicio'
import { Legales } from './globals/Legales'
import { Membresias } from './globals/Membresias'
import { Nosotros } from './globals/Nosotros'
import { TrabajaConNosotros } from './globals/TrabajaConNosotros'
import { webhookMercadoPago } from './endpoints/webhookMercadoPago'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    // Título de la pestaña del navegador: "Profesionales | muac"
    meta: {
      titleSuffix: ' | muac',
    },
    // Formato de fechas en el panel: "19 de octubre 2026, 14:30"
    dateFormat: "d 'de' MMMM yyyy, HH:mm",
    components: {
      // Mensaje sobre el formulario de inicio de sesión
      beforeLogin: ['@/components/BeforeLogin'],
      // Logo e ícono de muac en vez de los de Payload
      graphics: {
        Logo: '@/components/AdminLogo#Logo',
        Icon: '@/components/AdminLogo#Icono',
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  collections: [
    // Directorio
    Profesionales,
    // Membresía de las profesionales (Paso 7)
    Pagos,
    Comunas,
    Servicios,
    Tipos,
    // Reservas hechas desde el sitio (registro)
    Reservas,
    // Postulaciones
    Postulaciones,
    Documentos,
    // Consultas de Giftcards y Clases grupales
    Consultas,
    // Archivos y usuarios del panel
    Media,
    Users,
  ],
  cors: [getServerSideURL()].filter(Boolean),
  // Avisos de Mercado Pago: POST /api/mercadopago/webhook
  endpoints: [webhookMercadoPago],
  // Orden del menú del panel: Configuración, y en Páginas el mismo orden del menú del sitio
  globals: [Ajustes, Membresias, Inicio, Nosotros, TrabajaConNosotros, GiftcardsYClases, Legales],
  // Panel de administración en español
  i18n: {
    supportedLanguages: { es },
    fallbackLanguage: 'es',
  },
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
