/** Tipos compartidos entre el flujo de reserva (navegador) y las acciones del servidor */

export type Modalidad = 'local' | 'domicilio'

export const ETIQUETAS_MODALIDAD: Record<Modalidad, string> = {
  local: 'En local',
  domicilio: 'A domicilio',
}

export type ServicioFlujo = { uuid: string; nombre: string; minutos: number }

export type ProfesionalFlujo = {
  slug: string
  nombre: string
  modalidades: Modalidad[]
  direccionLocal: string | null
}

/** Respuesta de la consulta de horarios de un mes */
export type RespuestaHorarios =
  | { estado: 'ok'; dias: { fecha: string; horas: string[] }[] }
  | { estado: 'error'; mensaje: string }

export type CampoDatos = 'nombre' | 'direccion' | 'email' | 'telefono' | 'acepta'

export type DatosReserva = {
  slug: string
  servicio: string
  fecha: string
  hora: string
  modalidad: Modalidad
  nombre: string
  direccion: string
  email: string
  telefono: string
  acepta: boolean
  /** Antispam: hora en que se abrió el flujo y campo trampa */
  inicio: number
  sitioWeb: string
}

export type ResumenReserva = {
  numero: string
  servicio: string
  minutos: number
  profesional: string
  /** Inicio de la cita en ISO (UTC), para el calendario */
  inicio: string
  fechaTexto: string
  modalidad: string
  direccion: string
  email: string
}

export type ResultadoReserva =
  | { estado: 'ok'; resumen: ResumenReserva }
  | { estado: 'invalido'; mensaje: string; errores: Partial<Record<CampoDatos, string>> }
  | { estado: 'cupo'; mensaje: string }
  | { estado: 'error'; mensaje: string }
