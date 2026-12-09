import ICAL from 'ical.js'

/**
 * Horas ocupadas del calendario personal de una profesional (Google Calendar, iCloud, Outlook),
 * leídas desde su dirección iCal. El sitio no ofrece esas horas al reservar.
 * Reservo crea los eventos en Google Calendar, pero no lee lo que ella anota ahí: esto cubre
 * ese sentido (Google → sitio). Solo servidor.
 */

export type Intervalo = { inicio: number; fin: number }

const ZONA = 'America/Santiago'
const MS_DIA = 86_400_000
/** Se expanden los eventos repetidos hasta este plazo (Reservo permite reservar ~60 días adelante) */
const DIAS_HACIA_ADELANTE = 75
const MINUTOS_CACHE = 5
const MAX_REPETICIONES = 400

const cache = new Map<string, { hasta: number; intervalos: Intervalo[] }>()

/** Acepta https:// o webcal:// (lo que entrega Google, iCloud u Outlook) */
export const esDireccionIcal = (url: unknown): url is string =>
  typeof url === 'string' && /^(https|webcal):\/\/[^\s]+$/i.test(url.trim())

const normalizar = (url: string) => url.trim().replace(/^webcal:\/\//i, 'https://')

/** Lee y expande el calendario: eventos que bloquean tiempo, entre ayer y DIAS_HACIA_ADELANTE */
const leerCalendario = async (url: string): Promise<Intervalo[]> => {
  const respuesta = await fetch(normalizar(url), {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'text/calendar' },
  })
  if (!respuesta.ok) throw new Error(`Calendario: HTTP ${respuesta.status}`)
  const texto = await respuesta.text()
  if (!texto.includes('BEGIN:VCALENDAR')) throw new Error('Calendario: la dirección no entrega un archivo iCal')

  const calendario = new ICAL.Component(ICAL.parse(texto))
  for (const zona of calendario.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(zona)

  const desde = Date.now() - MS_DIA
  const hasta = Date.now() + DIAS_HACIA_ADELANTE * MS_DIA
  const limite = ICAL.Time.fromJSDate(new Date(hasta), true)

  // Un evento repetido llega como "maestro" + excepciones (mismo UID con RECURRENCE-ID)
  const maestros = new Map<string, InstanceType<typeof ICAL.Event>>()
  const excepciones: InstanceType<typeof ICAL.Event>[] = []
  for (const componente of calendario.getAllSubcomponents('vevent')) {
    const evento = new ICAL.Event(componente)
    if (evento.isRecurrenceException()) excepciones.push(evento)
    else maestros.set(evento.uid, evento)
  }
  for (const excepcion of excepciones) maestros.get(excepcion.uid)?.relateException(excepcion)

  const bloquea = (componente: InstanceType<typeof ICAL.Component>) =>
    String(componente.getFirstPropertyValue('transp') ?? 'OPAQUE').toUpperCase() !== 'TRANSPARENT' &&
    String(componente.getFirstPropertyValue('status') ?? '').toUpperCase() !== 'CANCELLED'

  const intervalos: Intervalo[] = []
  const agregar = (inicio: Date, fin: Date) => {
    const i = inicio.getTime()
    const f = fin.getTime() > i ? fin.getTime() : i + MS_DIA // sin término: todo el día
    if (f > desde && i < hasta) intervalos.push({ inicio: i, fin: f })
  }

  for (const evento of maestros.values()) {
    if (!evento.startDate) continue
    if (!evento.isRecurring()) {
      if (bloquea(evento.component)) agregar(evento.startDate.toJSDate(), evento.endDate.toJSDate())
      continue
    }
    const iterador = evento.iterator()
    let siguiente = iterador.next()
    for (let n = 0; siguiente && n < MAX_REPETICIONES && siguiente.compare(limite) < 0; n++) {
      const detalle = evento.getOccurrenceDetails(siguiente)
      if (bloquea(detalle.item.component)) agregar(detalle.startDate.toJSDate(), detalle.endDate.toJSDate())
      siguiente = iterador.next()
    }
  }
  return intervalos
}

/** Intervalos ocupados (con caché de unos minutos; `sinCache` para confirmar una reserva) */
export const horasOcupadas = async (url: string, { sinCache = false } = {}): Promise<Intervalo[]> => {
  const clave = normalizar(url)
  const guardado = cache.get(clave)
  if (!sinCache && guardado && guardado.hasta > Date.now()) return guardado.intervalos

  const intervalos = await leerCalendario(clave)
  cache.set(clave, { hasta: Date.now() + MINUTOS_CACHE * 60_000, intervalos })
  if (cache.size > 200) cache.delete(cache.keys().next().value as string)
  return intervalos
}

/** Minutos de diferencia entre la hora de Chile y UTC en un instante dado */
const desfaseChile = (ms: number) => {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: ZONA,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(ms)
      .map((p) => [p.type, p.value]),
  )
  const comoUtc = Date.UTC(+partes.year, +partes.month - 1, +partes.day, +partes.hour, +partes.minute, +partes.second)
  return (comoUtc - ms) / 60_000
}

/** "2027-01-31" + "17:00" (hora de Chile) → instante en milisegundos */
export const instanteChile = (fecha: string, hora: string) => {
  const [a, m, d] = fecha.split('-').map(Number)
  const [h, mi] = hora.split(':').map(Number)
  const local = Date.UTC(a, m - 1, d, h, mi)
  const aprox = local - desfaseChile(local) * 60_000
  return local - desfaseChile(aprox) * 60_000
}

/** ¿El bloque [hora, hora + minutos) choca con algo ocupado? */
export const chocaConOcupado = (fecha: string, hora: string, minutos: number, ocupado: Intervalo[]) => {
  const inicio = instanteChile(fecha, hora)
  const fin = inicio + minutos * 60_000
  return ocupado.some((i) => i.inicio < fin && i.fin > inicio)
}

/** Quita de cada día las horas que chocan con el calendario personal */
export const quitarOcupadas = <T extends { fecha: string; horas: string[] }>(
  dias: T[],
  minutos: number,
  ocupado: Intervalo[],
): T[] =>
  ocupado.length
    ? dias.map((dia) => ({ ...dia, horas: dia.horas.filter((hora) => !chocaConOcupado(dia.fecha, hora, minutos, ocupado)) }))
    : dias
