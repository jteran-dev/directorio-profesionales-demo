import { rutas } from './rutas'

/**
 * Filtros del directorio "Nuestras profesionales". Viven en la URL para que
 * se puedan compartir y para recibir la búsqueda que viene desde el Home:
 *   /profesionales?comuna=las-condes,vitacura&modalidad=domicilio&servicio=maquillaje&tipo=novias-y-madrinas&orden=a-z&pagina=2
 * Una sola comuna, servicio o tipo (o comuna + servicio) usa la URL limpia: /profesionales/vitacura/maquillaje
 * Este archivo no usa nada del servidor, así que sirve tanto en la página como en los filtros del navegador.
 */

export const POR_PAGINA = 9

export const MODALIDADES = [
  { valor: 'local', etiqueta: 'En local' },
  { valor: 'domicilio', etiqueta: 'A domicilio' },
] as const

export const ORDENES = [
  { valor: 'recomendados', etiqueta: 'Recomendados' },
  { valor: 'a-z', etiqueta: 'Nombre A-Z' },
  { valor: 'z-a', etiqueta: 'Nombre Z-A' },
] as const

export type Modalidad = (typeof MODALIDADES)[number]['valor']
export type Orden = (typeof ORDENES)[number]['valor']

export type Filtros = {
  comuna: string[]
  modalidad: Modalidad | null
  servicio: string[]
  tipo: string[]
  orden: Orden
  pagina: number
}

export type ParametrosURL = Record<string, string | string[] | undefined>

const primero = (valor: string | string[] | undefined) => (Array.isArray(valor) ? valor[0] : valor)

/** Lee una lista de slugs separados por coma, descartando valores raros */
const leerLista = (valor: string | string[] | undefined) =>
  (Array.isArray(valor) ? valor.join(',') : (valor ?? ''))
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter((v) => /^[a-z0-9-]{1,60}$/.test(v))

export const leerFiltros = (params: ParametrosURL): Filtros => {
  const modalidad = primero(params.modalidad)
  const orden = primero(params.orden)
  const pagina = Number.parseInt(primero(params.pagina) ?? '1', 10)

  return {
    comuna: leerLista(params.comuna),
    modalidad: MODALIDADES.some((m) => m.valor === modalidad) ? (modalidad as Modalidad) : null,
    servicio: leerLista(params.servicio),
    tipo: leerLista(params.tipo),
    orden: ORDENES.some((o) => o.valor === orden) ? (orden as Orden) : 'recomendados',
    pagina: Number.isFinite(pagina) && pagina > 0 ? pagina : 1,
  }
}

/**
 * Páginas propias para Google ("landings"): una comuna, un servicio o un tipo de evento, o una
 * comuna con un servicio. Tienen URL limpia (/profesionales/vitacura/maquillaje), título y
 * descripción propios, y están en el sitemap. Cualquier otra combinación de filtros usa parámetros.
 */
export type Landing = { comuna?: string; servicio?: string; tipo?: string }

export const landingDe = (filtros: Partial<Filtros>): Landing | null => {
  const comunas = filtros.comuna ?? []
  const servicios = filtros.servicio ?? []
  const tipos = filtros.tipo ?? []
  if (filtros.modalidad || comunas.length > 1 || servicios.length > 1 || tipos.length > 1) return null
  if (tipos.length && (comunas.length || servicios.length)) return null
  if (!comunas.length && !servicios.length && !tipos.length) return null
  return { comuna: comunas[0], servicio: servicios[0], tipo: tipos[0] }
}

export const rutaLanding = ({ comuna, servicio, tipo }: Landing) =>
  comuna
    ? `${rutas.profesionales}/${comuna}${servicio ? `/${servicio}` : ''}`
    : `${rutas.profesionales}/${servicio ?? tipo}`

/** Arma la URL del directorio con los filtros dados (omite los valores por defecto) */
export const urlDirectorio = (filtros: Partial<Filtros>) => {
  const landing = landingDe(filtros)
  const params = new URLSearchParams()
  if (!landing) {
    if (filtros.comuna?.length) params.set('comuna', filtros.comuna.join(','))
    if (filtros.modalidad) params.set('modalidad', filtros.modalidad)
    if (filtros.servicio?.length) params.set('servicio', filtros.servicio.join(','))
    if (filtros.tipo?.length) params.set('tipo', filtros.tipo.join(','))
  }
  if (filtros.orden && filtros.orden !== 'recomendados') params.set('orden', filtros.orden)
  if (filtros.pagina && filtros.pagina > 1) params.set('pagina', String(filtros.pagina))

  const ruta = landing ? rutaLanding(landing) : rutas.profesionales
  const query = params.toString().replace(/%2C/g, ',')
  return query ? `${ruta}?${query}` : ruta
}

export const cantidadDeFiltros = (f: Filtros) =>
  f.comuna.length + f.servicio.length + f.tipo.length + (f.modalidad ? 1 : 0)

/** "Novias y madrinas" → "Novias", "Editorial · fotos" → "Editorial" (para las tarjetas) */
export const nombreCorto = (nombre: string) => nombre.split(/\s+·\s+|\s+y\s+/)[0]
