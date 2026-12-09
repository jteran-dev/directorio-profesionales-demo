/**
 * Direcciones de las páginas del sitio. Se usan en el menú, el pie de página
 * y los botones, para no repetirlas a mano en cada lugar.
 */
export const rutas = {
  inicio: '/',
  nosotros: '/nosotros',
  profesionales: '/profesionales',
  trabajaConNosotros: '/trabaja-con-nosotros',
  giftcards: '/giftcards',
  clasesGrupales: '/clases-grupales',
  politicaDePrivacidad: '/politica-de-privacidad',
  terminosYCondiciones: '/terminos-y-condiciones',
} as const

/** Perfil de una profesional, ej: /profesionales/camila-r */
export const urlPerfil = (slug: string) => `${rutas.profesionales}/${slug}`

/** Flujo de reserva con la profesional ya elegida (Paso 5, API de Reservo) */
export const urlReserva = (slug: string) => `${urlPerfil(slug)}/reservar`

export type ItemMenu = { etiqueta: string; href: string }

/** Menú del header (orden y textos según el Figma) */
export const menuPrincipal: ItemMenu[] = [
  { etiqueta: 'Inicio', href: rutas.inicio },
  { etiqueta: 'Nosotros', href: rutas.nosotros },
  { etiqueta: 'Trabaja con nosotros', href: rutas.trabajaConNosotros },
  { etiqueta: 'Nuestras profesionales', href: rutas.profesionales },
]

/**
 * Columna "Acceso directo" del pie de página (textos según el Figma).
 * Giftcards y Clases grupales no van en el menú: se enlazan desde aquí.
 */
export const menuPie: ItemMenu[] = [
  { etiqueta: 'Inicio', href: rutas.inicio },
  { etiqueta: 'Quiénes somos', href: rutas.nosotros },
  { etiqueta: 'Trabaja con Nosotros', href: rutas.trabajaConNosotros },
  { etiqueta: 'Profesionales', href: rutas.profesionales },
  { etiqueta: 'Giftcards', href: rutas.giftcards },
  { etiqueta: 'Clases grupales', href: rutas.clasesGrupales },
]

/** true si `pathname` corresponde a `href` (la portada solo coincide exacto) */
export const esRutaActiva = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
