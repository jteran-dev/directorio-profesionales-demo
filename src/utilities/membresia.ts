/**
 * Reglas de la membresía de las profesionales (Paso 7). Sin nada del servidor: sirve en el panel,
 * en las páginas y en los scripts.
 */

export const PLANES = {
  completo: {
    nombre: 'Plan Completo',
    incluye: ['Perfil y portafolio en muac.cl', 'Difusión en las redes de muac', 'Reserva en línea con tu agenda'],
    conAgenda: true,
  },
  basico: {
    nombre: 'Plan Básico',
    incluye: ['Perfil y portafolio en muac.cl', 'Difusión en las redes de muac'],
    conAgenda: false,
  },
} as const

export type Plan = keyof typeof PLANES

export const OPCIONES_PLAN = (Object.keys(PLANES) as Plan[]).map((valor) => ({
  label: PLANES[valor].nombre,
  value: valor,
}))

export const esPlan = (valor: unknown): valor is Plan => valor === 'completo' || valor === 'basico'

/** Plan Básico: sin reserva en línea (el botón del perfil lleva a WhatsApp de muac). Sin plan = como antes. */
export const conReservaEnLinea = (plan: unknown) => plan !== 'basico'

/** Valores por defecto (se cambian en el panel: Configuración → Membresías) */
export const PRECIOS_POR_DEFECTO: Record<Plan, number> = { completo: 14900, basico: 7900 }
export const DIAS_PRUEBA_POR_DEFECTO = 30
export const DIAS_AVISO_POR_DEFECTO = 3

/**
 * Días de gracia después de la fecha de vencimiento antes de despublicar el perfil
 * (definido por la clienta: 5). En ese plazo Mercado Pago reintenta el cobro.
 */
export const DIAS_GRACIA = 5

export const MS_DIA = 86_400_000

/** Suma meses a una fecha (31 de enero + 1 mes = 28/29 de febrero) */
export const sumarMeses = (fecha: Date, meses: number) => {
  const resultado = new Date(fecha)
  const dia = resultado.getDate()
  resultado.setMonth(resultado.getMonth() + meses)
  if (resultado.getDate() < dia) resultado.setDate(0)
  return resultado
}

/** 14900 → "$14.900" */
export const formatoPesos = (monto: number) => `$${Math.round(monto).toLocaleString('es-CL')}`

/** "5 de enero de 2027" (hora de Chile) */
export const fechaLarga = (fecha: Date | string) =>
  new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Santiago',
  }).format(new Date(fecha))

/** Dirección de la página donde la profesional elige su plan y paga */
export const rutaPagoMembresia = (token: string) => `/membresia/${token}`
