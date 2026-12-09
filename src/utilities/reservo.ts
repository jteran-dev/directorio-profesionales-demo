/**
 * Cliente de la API pública de Reservo (solo servidor: el token nunca llega al navegador).
 * Documentación: https://reservo.cl/APIpublica/v2/documentacion/#/agenda_online/
 *
 * Variables de entorno:
 * - RESERVO_TOKEN: token de Configuración → Acceso API en Reservo (secreto).
 * - RESERVO_AGENDA: identificador de la "Reserva online" de la cuenta (parte final de su URL).
 */

const BASE = 'https://reservo.cl/APIpublica/v2'
export const ZONA_HORARIA = 'America/Santiago'

/** Por qué falló una consulta a Reservo */
export type TipoFallo =
  | 'sin_configurar' // falta el token
  | 'no_autorizado' // token inválido o API bloqueada para la cuenta
  | 'sin_respuesta' // Reservo no respondió o tuvo un error interno
  | 'cupo' // la hora ya no está disponible
  | 'datos' // Reservo rechazó los datos enviados

export class FalloReservo extends Error {
  constructor(
    public tipo: TipoFallo,
    mensaje: string,
    public detalle?: unknown,
  ) {
    super(mensaje)
    this.name = 'FalloReservo'
  }
}

const configuracion = () => ({
  token: process.env.RESERVO_TOKEN?.trim() || '',
  agenda: process.env.RESERVO_AGENDA?.trim() || '',
})

/** true si el sitio tiene token y agenda para usar la API */
export const reservoConfigurado = () => Boolean(configuracion().token && configuracion().agenda)

/** Enlace público de la agenda online de Reservo (respaldo si la API no responde) */
export const urlAgendaPublica = () => {
  const { agenda } = configuracion()
  return agenda ? `https://agendamiento.reservo.cl/makereserva/agenda/${agenda}` : null
}

/** Los identificadores de Reservo tienen formato UUID (ej: 123e4567-e89b-12d3-a456-426614174000) */
export const esIdReservo = (valor: unknown): valor is string =>
  typeof valor === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor.trim())

type Opciones = { metodo?: 'GET' | 'POST' | 'PUT'; cuerpo?: unknown; tiempoMs?: number }

async function pedir<T>(ruta: string, { metodo = 'GET', cuerpo, tiempoMs = 12_000 }: Opciones = {}): Promise<T> {
  const { token } = configuracion()
  if (!token) throw new FalloReservo('sin_configurar', 'Falta RESERVO_TOKEN en el .env')

  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        Authorization: `Token ${token}`,
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(tiempoMs),
    })
  } catch (error) {
    throw new FalloReservo('sin_respuesta', 'Reservo no respondió a tiempo', String(error))
  }

  const texto = await respuesta.text()
  let datos: unknown = texto
  try {
    datos = JSON.parse(texto)
  } catch {
    // Respuesta sin JSON (ej: página de error)
  }

  if (respuesta.status === 401 || respuesta.status === 403) {
    throw new FalloReservo('no_autorizado', `Reservo rechazó el token (HTTP ${respuesta.status})`, datos)
  }
  if (respuesta.status >= 500) {
    throw new FalloReservo('sin_respuesta', `Error interno de Reservo (HTTP ${respuesta.status})`, datos)
  }
  if (!respuesta.ok) {
    const error = (datos as { error?: unknown })?.error
    if (typeof error === 'string' && /cupo/i.test(error)) throw new FalloReservo('cupo', error, datos)
    throw new FalloReservo(
      'datos',
      typeof error === 'string' ? error : `Reservo rechazó la solicitud (HTTP ${respuesta.status})`,
      datos,
    )
  }
  return datos as T
}

/** Lista paginada de Reservo */
type Pagina<T> = { resultados: T[]; pagina_siguiente: string | number | null }

/* ---------------------------------------------------------------------------------------------
 * Servicios ("tratamientos" en Reservo)
 * ------------------------------------------------------------------------------------------- */

export type ServicioReservo = { uuid: string; nombre: string; minutos: number }

type TratamientoApi = { uuid: string; nombre: string; duracion: string | null }

/** "02:00:00" → 120 */
const aMinutos = (duracion: string | null) => {
  const [h = '0', m = '0'] = (duracion ?? '').split(':')
  return Number(h) * 60 + Number(m) || 60
}

const cacheServicios = new Map<string, { hasta: number; servicios: ServicioReservo[] }>()

/** Servicios que se pueden reservar online con una profesional (se guardan 5 minutos en memoria) */
export const listarServicios = async (uuidProfesional: string): Promise<ServicioReservo[]> => {
  const guardado = cacheServicios.get(uuidProfesional)
  if (guardado && guardado.hasta > Date.now()) return guardado.servicios
  const servicios = await consultarServicios(uuidProfesional)
  cacheServicios.set(uuidProfesional, { hasta: Date.now() + 5 * 60_000, servicios })
  return servicios
}

const consultarServicios = async (uuidProfesional: string): Promise<ServicioReservo[]> => {
  const { agenda } = configuracion()
  const servicios: ServicioReservo[] = []
  for (let pagina = 1; pagina <= 5; pagina++) {
    const datos = await pedir<Pagina<TratamientoApi>>(
      `/agenda_online/${agenda}/tratamientos/?uuid_profesional=${uuidProfesional}&pagina=${pagina}`,
    )
    servicios.push(
      ...datos.resultados.map((t) => ({ uuid: t.uuid, nombre: t.nombre, minutos: aMinutos(t.duracion) })),
    )
    if (!datos.pagina_siguiente) break
  }
  return servicios
}

/* ---------------------------------------------------------------------------------------------
 * Horarios disponibles
 * ------------------------------------------------------------------------------------------- */

/** Día con horas libres: fecha "2026-12-05", horas ["09:00", "11:00"], sucursal de Reservo */
export type DiaDisponible = { fecha: string; horas: string[]; sucursal: string }

type HorariosApi = {
  fecha: string
  sucursales: { uuid: string; profesionales: { agenda: string; horas_disponibles: string[] }[] }[]
}[]

// Caché corta en memoria para no consultar la misma semana muchas veces seguidas
const cacheSemanas = new Map<string, { hasta: number; dias: DiaDisponible[] }>()
const VIGENCIA_MS = 60_000

/** "2026-12-05T09:00:00-03:00" → "09:00" (hora local de la sucursal, sin convertir) */
const horaLocal = (iso: string) => iso.slice(11, 16)

/** Horarios de la semana (lunes a domingo) que contiene `fecha` */
export const horariosSemana = async (
  uuidServicio: string,
  uuidProfesional: string,
  fecha: string,
  { sinCache = false } = {},
): Promise<DiaDisponible[]> => {
  const clave = `${uuidServicio}|${uuidProfesional}|${lunesDe(fecha)}`
  const guardado = cacheSemanas.get(clave)
  if (!sinCache && guardado && guardado.hasta > Date.now()) return guardado.dias

  const { agenda } = configuracion()
  const datos = await pedir<HorariosApi>(
    `/agenda_online/${agenda}/horarios_disponibles/?uuid_tratamiento=${uuidServicio}&uuid_profesional=${uuidProfesional}&fecha=${fecha}`,
  )

  const dias: DiaDisponible[] = []
  for (const dia of Array.isArray(datos) ? datos : []) {
    for (const sucursal of dia.sucursales ?? []) {
      const profesional = sucursal.profesionales?.find((p) => p.agenda === uuidProfesional)
      const horas = (profesional?.horas_disponibles ?? []).map(horaLocal)
      if (horas.length) dias.push({ fecha: dia.fecha, horas, sucursal: sucursal.uuid })
    }
  }

  cacheSemanas.set(clave, { hasta: Date.now() + VIGENCIA_MS, dias })
  if (cacheSemanas.size > 500) {
    for (const [k, v] of cacheSemanas) if (v.hasta < Date.now()) cacheSemanas.delete(k)
  }
  return dias
}

/** Horarios de un mes completo ("2026-12"): consulta en paralelo cada semana que lo toca */
export const horariosMes = async (
  uuidServicio: string,
  uuidProfesional: string,
  mes: string,
): Promise<DiaDisponible[]> => {
  const [anio, numeroMes] = mes.split('-').map(Number)
  const ultimoDia = new Date(Date.UTC(anio, numeroMes, 0)).getUTCDate()
  const lunes = new Set<string>()
  for (let dia = 1; dia <= ultimoDia; dia++) lunes.add(lunesDe(`${mes}-${String(dia).padStart(2, '0')}`))

  const semanas = await Promise.all(
    [...lunes].map((fecha) => horariosSemana(uuidServicio, uuidProfesional, fecha)),
  )
  return semanas.flat().filter((dia) => dia.fecha.startsWith(mes))
}

/** Lunes de la semana de una fecha "YYYY-MM-DD" */
export function lunesDe(fecha: string) {
  const d = new Date(`${fecha}T12:00:00Z`)
  const diaSemana = (d.getUTCDay() + 6) % 7 // lunes = 0
  d.setUTCDate(d.getUTCDate() - diaSemana)
  return d.toISOString().slice(0, 10)
}

/* ---------------------------------------------------------------------------------------------
 * Crear la reserva
 * ------------------------------------------------------------------------------------------- */

export type DatosCita = {
  uuidProfesional: string
  uuidServicio: string
  sucursal: string
  fecha: string // "2026-12-05"
  hora: string // "09:00"
  cliente: {
    nombre: string
    apellido_paterno: string
    email: string
    telefono: string
    direccion: string
    comentario: string
  }
  seguimiento?: Record<string, string>
}

export type CitaCreada = { uuid: string; inicio: string }

type RespuestaAgendar = {
  status: number
  citas?: { uuid: string; inicio: string }[]
  error?: unknown
}

/**
 * Crea la cita en Reservo. Reservo revisa que la hora siga libre (validar_cupo) y, si ya la
 * tomó otra persona, responde un error de cupo (FalloReservo con tipo "cupo").
 * Reservo no tiene clave de idempotencia: el doble envío se evita en la acción del sitio.
 */
export const agendarCita = async (datos: DatosCita): Promise<CitaCreada> => {
  const { agenda } = configuracion()
  const respuesta = await pedir<RespuestaAgendar>('/agenda_online/agendar/', {
    metodo: 'POST',
    tiempoMs: 25_000,
    cuerpo: {
      url: agenda,
      sucursal: datos.sucursal,
      agendas_uuid: [datos.uuidProfesional],
      tratamientos_uuid: [datos.uuidServicio],
      calendario: { date: datos.fecha, hour: datos.hora, time_zone: ZONA_HORARIA },
      cliente: datos.cliente,
      parametros_seguimiento: datos.seguimiento ?? {},
      validar_cupo: true,
    },
  })

  const cita = respuesta.citas?.[0]
  if (respuesta.status !== 1 || !cita?.uuid) {
    throw new FalloReservo('datos', 'Reservo no devolvió la cita creada', respuesta)
  }
  return { uuid: cita.uuid, inicio: cita.inicio }
}
