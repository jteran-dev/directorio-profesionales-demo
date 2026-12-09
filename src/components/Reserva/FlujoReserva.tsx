'use client'

import Link from 'next/link'
import React, { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from 'react'

import { confirmarReserva, consultarHorarios } from '@/app/(frontend)/profesionales/[slug]/reservar/acciones'
import { estiloCampo, estiloError } from '@/components/Formulario/estilos'
import { registrarEvento } from '@/utilities/analitica'
import { rutas, urlPerfil } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

import { Calendario } from './Calendario'
import { botonPrincipal, botonSecundario } from './ReservaNoDisponible'
import {
  type CampoDatos,
  ETIQUETAS_MODALIDAD,
  type Modalidad,
  type ProfesionalFlujo,
  type ResumenReserva,
  type ServicioFlujo,
} from './tipos'

type Props = {
  profesional: ProfesionalFlujo
  servicios: ServicioFlujo[]
  whatsapp: string | null
  /** Correo de contacto de muac (respaldo si no hay WhatsApp) */
  correo: string
  /** Hora en que se abrió la página (antispam) */
  inicio: number
}

const PASOS = ['Servicio', 'Fecha y hora', 'Datos', 'Confirmación'] as const
const estiloSalir = 'shrink-0 font-cuerpo text-[16px] font-medium text-muac-negro/60 hover:text-muac-negro md:text-[18px]'
const MESES_HACIA_ADELANTE = 2 // Reservo permite reservar hasta 60 días hacia adelante

/** Hoy en Chile: "2026-11-30" */
const hoyEnChile = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date())

const sumarMeses = (mes: string, delta: number) => {
  const [a, m] = mes.split('-').map(Number)
  const d = new Date(Date.UTC(a, m - 1 + delta, 1))
  return d.toISOString().slice(0, 7)
}

/** "2026-12-05" → "sáb 5 dic" */
const fechaCorta = (fecha: string) =>
  new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(`${fecha}T12:00:00Z`))
    .replace(/\./g, '')

/** "10:00" + 120 minutos → "10:00 a 12:00" */
const rangoHora = (hora: string, minutos: number) => {
  const [h, m] = hora.split(':').map(Number)
  const fin = h * 60 + m + minutos
  return `${hora} a ${String(Math.floor(fin / 60) % 24).padStart(2, '0')}:${String(fin % 60).padStart(2, '0')}`
}

const duracionTexto = (minutos: number) =>
  minutos % 60 === 0 ? `${minutos / 60} ${minutos === 60 ? 'hora' : 'horas'}` : `${minutos} minutos`

/** Archivo .ics para agregar la cita al calendario del teléfono o computador */
const descargarCalendario = (resumen: ResumenReserva) => {
  const inicio = new Date(resumen.inicio)
  const fin = new Date(inicio.getTime() + resumen.minutos * 60_000)
  const formato = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const escapar = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//muac//reservas//ES',
    'BEGIN:VEVENT',
    `UID:${resumen.numero}@muac.cl`,
    `DTSTAMP:${formato(new Date())}`,
    `DTSTART:${formato(inicio)}`,
    `DTEND:${formato(fin)}`,
    `SUMMARY:${escapar(`${resumen.servicio} con ${resumen.profesional} (muac)`)}`,
    `LOCATION:${escapar(resumen.direccion)}`,
    `DESCRIPTION:${escapar(`Reserva ${resumen.numero} · ${resumen.modalidad}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  enlace.download = `reserva-muac-${resumen.numero}.ics`
  enlace.click()
  URL.revokeObjectURL(enlace.href)
}

/**
 * Flujo de reserva en 4 pasos (wireframe "Flujo de agendamiento", sin el paso de pago).
 * La disponibilidad y la reserva se hacen con la API de Reservo desde el servidor.
 */
export const FlujoReserva: React.FC<Props> = ({ profesional, servicios, whatsapp, correo, inicio }) => {
  const [paso, setPaso] = useState(0)
  const [servicio, setServicio] = useState<ServicioFlujo | null>(servicios.length === 1 ? servicios[0] : null)
  const [modalidad, setModalidad] = useState<Modalidad | null>(
    profesional.modalidades.length === 1 ? profesional.modalidades[0] : null,
  )

  // Fecha y hora
  const mesMinimo = hoyEnChile().slice(0, 7)
  const mesMaximo = sumarMeses(mesMinimo, MESES_HACIA_ADELANTE)
  const [mes, setMes] = useState(mesMinimo)
  const [dias, setDias] = useState<Record<string, string[]>>({})
  const [cargando, setCargando] = useState(false)
  const [errorHorarios, setErrorHorarios] = useState('')
  const [fecha, setFecha] = useState<string | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)
  const avanzoSolo = useRef(false)

  // Datos
  const [datos, setDatos] = useState({ nombre: '', direccion: '', email: '', telefono: '', acepta: false })
  const [errores, setErrores] = useState<Partial<Record<CampoDatos, string>>>({})
  const [mensaje, setMensaje] = useState('')
  const [falloConexion, setFalloConexion] = useState(false)
  const [enviando, iniciarEnvio] = useTransition()
  const [resumen, setResumen] = useState<ResumenReserva | null>(null)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const trampa = useRef<HTMLInputElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)

  // Analítica: un evento por paso. Al cambiar de paso, el foco va al título (lectores de pantalla)
  const primeraVez = useRef(true)
  useEffect(() => {
    registrarEvento('reserva_paso', { paso: paso + 1, nombre_paso: PASOS[paso], profesional: profesional.slug })
    if (primeraVez.current) primeraVez.current = false
    else titulo.current?.focus({ preventScroll: true })
  }, [paso, profesional.slug])

  // Horarios del mes para el servicio elegido
  useEffect(() => {
    if (paso !== 1 || !servicio) return
    let vigente = true
    setCargando(true)
    setErrorHorarios('')
    consultarHorarios(profesional.slug, servicio.uuid, mes).then((respuesta) => {
      if (!vigente) return
      setCargando(false)
      if (respuesta.estado === 'error') {
        setErrorHorarios(respuesta.mensaje)
        setDias({})
        return
      }
      const mapa = Object.fromEntries(respuesta.dias.map((d) => [d.fecha, d.horas]))
      setDias(mapa)
      // Si el mes actual ya no tiene horas, se pasa solo al siguiente (una vez)
      if (respuesta.dias.length === 0 && !avanzoSolo.current && mes < mesMaximo) {
        avanzoSolo.current = true
        setMes(sumarMeses(mes, 1))
      }
    })
    return () => {
      vigente = false
    }
  }, [paso, servicio, mes, mesMaximo, profesional.slug, version])

  const disponibles = useMemo(() => new Set(Object.keys(dias).filter((f) => dias[f].length)), [dias])
  const horasDelDia = fecha ? (dias[fecha] ?? []) : []

  const irA = useCallback((nuevo: number) => {
    setPaso(nuevo)
    setConfirmarSalida(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const elegirServicio = (s: ServicioFlujo) => {
    if (s.uuid !== servicio?.uuid) {
      // Otra duración: la hora elegida puede no calzar
      setFecha(null)
      setHora(null)
      setDias({})
      avanzoSolo.current = false
    }
    setServicio(s)
  }

  const cambiarMes = (delta: -1 | 1) => {
    setMes((m) => sumarMeses(m, delta))
    setFecha(null)
    setHora(null)
  }

  const actualizar = (campo: keyof typeof datos, valor: string | boolean) => {
    setDatos((d) => ({ ...d, [campo]: valor }))
    if (errores[campo as CampoDatos]) setErrores((e) => ({ ...e, [campo]: undefined }))
    if (mensaje && !falloConexion) setMensaje('')
  }

  const confirmar = (evento: React.FormEvent) => {
    evento.preventDefault()
    if (!servicio || !fecha || !hora || !modalidad || enviando) return
    setMensaje('')
    setFalloConexion(false)
    iniciarEnvio(async () => {
      const resultado = await confirmarReserva({
        slug: profesional.slug,
        servicio: servicio.uuid,
        fecha,
        hora,
        modalidad,
        ...datos,
        inicio,
        sitioWeb: trampa.current?.value ?? '',
      })
      if (resultado.estado === 'ok') {
        setResumen(resultado.resumen)
        registrarEvento('reserva_confirmada', { profesional: profesional.slug, servicio: servicio.nombre })
        irA(3)
      } else if (resultado.estado === 'invalido') {
        setErrores(resultado.errores)
        setMensaje(resultado.mensaje)
      } else if (resultado.estado === 'cupo') {
        // La hora se tomó mientras completaba sus datos: vuelve a elegir con horarios frescos
        setHora(null)
        setAviso(resultado.mensaje)
        setVersion((v) => v + 1)
        irA(1)
      } else {
        setMensaje(resultado.mensaje)
        setFalloConexion(true)
        registrarEvento('reserva_error', { profesional: profesional.slug })
      }
    })
  }

  const hayAvance = paso > 0 || Boolean(servicio && servicios.length > 1)
  const terminado = paso === 3

  const textoWhatsapp = `Hola, quiero agendar una hora con ${profesional.nombre} (vi su perfil en muac.cl)${
    servicio && fecha && hora ? `: ${servicio.nombre}, ${fechaCorta(fecha)} a las ${hora}` : ''
  }`
  const enlaceWhatsapp = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(textoWhatsapp)}` : null

  const filasResumen: [string, string | null][] = [
    ['Profesional', profesional.nombre],
    ['Servicio', servicio ? `${servicio.nombre} (${duracionTexto(servicio.minutos)})` : null],
    ['Fecha', fecha ? fechaCorta(fecha) : null],
    ['Hora', hora ? (servicio ? rangoHora(hora, servicio.minutos) : hora) : null],
    ['Modalidad', modalidad ? ETIQUETAS_MODALIDAD[modalidad] : null],
  ]

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:mt-[50px] xl:grid-cols-[minmax(0,1fr)_480px] xl:gap-[60px]">
      <section
        aria-labelledby="titulo-paso"
        className="relative rounded-[20px] border border-muac-negro/20 bg-white p-5 md:p-8 xl:p-[50px]"
      >
        {/* Avance: pasos completados se pueden volver a abrir */}
        {!terminado && (
          <div className="flex items-start justify-between gap-4">
            <ol className="hidden flex-wrap items-center gap-x-3 gap-y-2 xl:flex">
              {PASOS.map((nombre, i) => {
                const hecho = i < paso
                const actual = i === paso
                return (
                  <li className="flex items-center gap-3" key={nombre}>
                    {i > 0 && <span aria-hidden="true" className="h-px w-6 bg-muac-negro/25 xl:w-10" />}
                    <button
                      aria-current={actual ? 'step' : undefined}
                      className={cn(
                        'inline-flex items-center gap-2 font-cuerpo text-[16px] font-semibold xl:text-[18px]',
                        actual ? 'text-muac-negro' : hecho ? 'text-muac-negro/70 hover:underline' : 'text-muac-negro/35',
                      )}
                      disabled={!hecho}
                      onClick={() => irA(i)}
                      type="button"
                    >
                      <span
                        className={cn(
                          'grid size-[28px] place-items-center rounded-full border text-[14px]',
                          actual
                            ? 'border-muac-negro bg-muac-negro text-white'
                            : hecho
                              ? 'border-muac-negro/40 bg-muac-amarillo'
                              : 'border-muac-negro/25',
                        )}
                      >
                        {hecho ? '✓' : i + 1}
                      </span>
                      {nombre}
                    </button>
                  </li>
                )
              })}
            </ol>
            <div className="xl:hidden">
              <p className="font-cuerpo text-[16px] font-semibold text-muac-negro md:text-[18px]">
                Paso {paso + 1} de {PASOS.length} · {PASOS[paso]}
              </p>
              <div aria-hidden="true" className="mt-3 h-[4px] w-[220px] overflow-hidden rounded-full bg-muac-negro/10">
                <div className="h-full bg-muac-negro transition-all" style={{ width: `${((paso + 1) / PASOS.length) * 100}%` }} />
              </div>
            </div>

            {hayAvance ? (
              <button className={estiloSalir} onClick={() => setConfirmarSalida(true)} type="button">
                ✕ Salir
              </button>
            ) : (
              <Link className={estiloSalir} href={urlPerfil(profesional.slug)}>
                ✕ Salir
              </Link>
            )}
          </div>
        )}

        {confirmarSalida && (
          <div className="mt-5 rounded-[15px] border border-muac-negro/20 bg-muac-amarillo/40 p-4 md:p-5" role="alert">
            <p className="font-cuerpo text-[17px] font-medium text-muac-negro md:text-[19px]">
              ¿Salir sin terminar? Tu hora no quedará reservada.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link className={cn(botonSecundario, 'h-[44px] text-[17px] md:text-[18px]')} href={urlPerfil(profesional.slug)}>
                Sí, salir
              </Link>
              <button
                className={cn(botonPrincipal, 'h-[44px] text-[17px] md:text-[18px]')}
                onClick={() => setConfirmarSalida(false)}
                type="button"
              >
                Seguir reservando
              </button>
            </div>
          </div>
        )}

        <h2
          className={cn(
            'font-titulo text-[24px] font-bold leading-[1.3] text-muac-negro outline-none md:text-[30px]',
            terminado ? 'mt-0' : 'mt-7 xl:mt-[40px]',
          )}
          id="titulo-paso"
          ref={titulo}
          tabIndex={-1}
        >
          {['Elige el servicio', 'Elige el día y la hora', 'Tus datos', '¡Tu hora está confirmada!'][paso]}
        </h2>

        {/* Paso 1: servicio */}
        {paso === 0 && (
          <div className="mt-6">
            <fieldset>
              <legend className="sr-only">Servicio</legend>
              <div className="flex flex-col gap-4">
                {servicios.map((s) => {
                  const elegido = servicio?.uuid === s.uuid
                  return (
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-4 rounded-[15px] border px-5 py-4 transition-colors md:px-6 md:py-5',
                        elegido ? 'border-muac-negro bg-muac-amarillo/50' : 'border-muac-negro/25 hover:border-muac-negro/60',
                      )}
                      key={s.uuid}
                    >
                      <input
                        checked={elegido}
                        className="size-[20px] shrink-0 accent-muac-negro"
                        name="servicio"
                        onChange={() => elegirServicio(s)}
                        type="radio"
                      />
                      <span>
                        <span className="block font-titulo text-[19px] font-bold text-muac-negro md:text-[22px]">
                          {s.nombre}
                        </span>
                        <span className="mt-1 block font-cuerpo text-[16px] font-medium text-[#6d6e70] md:text-[18px]">
                          Duración: {duracionTexto(s.minutos)}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <p className="mt-4 font-cuerpo text-[15px] font-medium text-[#6d6e70] md:text-[17px]">
              La duración del servicio define el bloque que se reserva en la agenda.
            </p>
            <div className="mt-8 flex justify-end">
              <button className={botonPrincipal} disabled={!servicio} onClick={() => irA(1)} type="button">
                Continuar →
              </button>
            </div>
          </div>
        )}

        {/* Paso 2: fecha, hora y modalidad */}
        {paso === 1 && servicio && (
          <div className="mt-6">
            {aviso && (
              <p className="mb-6 rounded-[15px] bg-muac-amarillo px-5 py-4 font-cuerpo text-[17px] font-semibold text-muac-negro md:text-[19px]" role="alert">
                {aviso}
              </p>
            )}
            <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-[50px]">
              <div>
                <Calendario
                  cargando={cargando}
                  disponibles={disponibles}
                  mes={mes}
                  onCambiarMes={cambiarMes}
                  onElegir={(f) => {
                    setFecha(f)
                    setHora(null)
                    setAviso('')
                  }}
                  puedeAvanzar={mes < mesMaximo}
                  puedeRetroceder={mes > mesMinimo}
                  seleccionada={fecha}
                />
                {errorHorarios ? (
                  <p className={cn(estiloError, 'mt-4')} role="alert">
                    {errorHorarios}{' '}
                    <button className="underline" onClick={() => setVersion((v) => v + 1)} type="button">
                      Reintentar
                    </button>
                  </p>
                ) : (
                  !cargando &&
                  disponibles.size === 0 && (
                    <p className="mt-4 font-cuerpo text-[16px] font-medium text-[#6d6e70] md:text-[18px]">
                      {mes < mesMaximo ? (
                        'No quedan horas este mes. Revisa el mes siguiente.'
                      ) : (
                        <>
                          No hay más horas disponibles por ahora.{' '}
                          {enlaceWhatsapp ? (
                            <a className="underline" href={enlaceWhatsapp} rel="noopener noreferrer" target="_blank">
                              Escríbenos por WhatsApp
                            </a>
                          ) : (
                            <a className="underline" href={`mailto:${correo}?subject=${encodeURIComponent(`Reserva con ${profesional.nombre}`)}`}>
                              Escríbenos a {correo}
                            </a>
                          )}{' '}
                          y te ayudamos a encontrar una hora.
                        </>
                      )}
                    </p>
                  )
                )}
              </div>

              <div>
                <p className="font-titulo text-[18px] font-bold text-muac-negro md:text-[20px]">
                  {fecha ? `${fechaCorta(fecha)} · bloque de ${duracionTexto(servicio.minutos)}` : 'Elige un día con horas disponibles'}
                </p>
                {fecha && (
                  <div className="mt-4 grid grid-cols-3 gap-3" role="group" aria-label="Horas disponibles">
                    {horasDelDia.map((h) => (
                      <button
                        aria-pressed={h === hora}
                        className={cn(
                          'h-[46px] rounded-[10px] border font-cuerpo text-[17px] font-semibold transition-colors md:text-[19px]',
                          h === hora
                            ? 'border-muac-negro bg-muac-negro text-white'
                            : 'border-muac-negro/40 bg-white text-muac-negro hover:border-muac-negro hover:bg-muac-amarillo',
                        )}
                        key={h}
                        onClick={() => setHora(h)}
                        type="button"
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                )}

                <p className="mt-8 font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]">
                  Modalidad
                </p>
                <div className="mt-3 flex flex-wrap gap-3" role="group" aria-label="Modalidad">
                  {profesional.modalidades.map((m) => (
                    <button
                      aria-pressed={m === modalidad}
                      className={cn(
                        'h-[46px] rounded-full border px-6 font-cuerpo text-[17px] font-semibold transition-colors md:text-[19px]',
                        m === modalidad
                          ? 'border-muac-negro bg-muac-negro text-white'
                          : 'border-muac-negro/40 bg-white text-muac-negro hover:border-muac-negro',
                      )}
                      key={m}
                      onClick={() => setModalidad(m)}
                      type="button"
                    >
                      {ETIQUETAS_MODALIDAD[m]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button className="whitespace-nowrap font-cuerpo text-[17px] font-semibold text-muac-negro/70 hover:underline md:text-[19px]" onClick={() => irA(0)} type="button">
                ← Volver
              </button>
              <button className={cn(botonPrincipal, 'whitespace-nowrap')} disabled={!fecha || !hora || !modalidad} onClick={() => irA(2)} type="button">
                Continuar →
              </button>
            </div>
          </div>
        )}

        {/* Paso 3: datos */}
        {paso === 2 && (
          <form className="mt-6" noValidate onSubmit={confirmar}>
            <div className="flex flex-col gap-6">
              <CampoConEtiqueta
                autoComplete="name"
                error={errores.nombre}
                etiqueta="Nombre completo"
                onChange={(v) => actualizar('nombre', v)}
                placeholder="Ej: Camila Rojas Pérez"
                valor={datos.nombre}
              />
              {modalidad === 'domicilio' ? (
                <CampoConEtiqueta
                  autoComplete="street-address"
                  error={errores.direccion}
                  etiqueta="Dirección"
                  onChange={(v) => actualizar('direccion', v)}
                  placeholder="Calle, número, depto y comuna"
                  valor={datos.direccion}
                />
              ) : (
                <div>
                  <p className="font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]">
                    Dirección
                  </p>
                  <p className="mt-2 font-cuerpo text-[18px] font-medium text-[#4d4d4d] md:text-[20px]">
                    {profesional.direccionLocal
                      ? `En el local de ${profesional.nombre}: ${profesional.direccionLocal}`
                      : `En el local de ${profesional.nombre}. Te enviaremos la dirección en la confirmación.`}
                  </p>
                </div>
              )}
              <div className="grid gap-6 md:grid-cols-2">
                <CampoConEtiqueta
                  autoComplete="email"
                  error={errores.email}
                  etiqueta="Email"
                  inputMode="email"
                  onChange={(v) => actualizar('email', v)}
                  placeholder="nombre@correo.cl"
                  tipo="email"
                  valor={datos.email}
                />
                <CampoConEtiqueta
                  autoComplete="tel"
                  error={errores.telefono}
                  etiqueta="Teléfono"
                  inputMode="tel"
                  onChange={(v) => actualizar('telefono', v)}
                  placeholder="+56 9 1234 5678"
                  tipo="tel"
                  valor={datos.telefono}
                />
              </div>
              <p className="font-cuerpo text-[15px] font-medium text-[#6d6e70] md:text-[17px]">
                Usaremos tu email para enviarte la confirmación y tu teléfono solo para coordinar el servicio.
              </p>

              <div>
                <label className="flex cursor-pointer items-start gap-4 font-cuerpo text-[16px] font-medium leading-[1.5] text-muac-negro md:text-[18px]">
                  <input
                    aria-invalid={Boolean(errores.acepta)}
                    checked={datos.acepta}
                    className="mt-[3px] size-[20px] shrink-0 accent-muac-negro"
                    onChange={(e) => actualizar('acepta', e.target.checked)}
                    type="checkbox"
                  />
                  <span>
                    Acepto los{' '}
                    <Link className="underline underline-offset-2 hover:text-muac-azul" href={rutas.terminosYCondiciones} target="_blank">
                      Términos y condiciones
                    </Link>{' '}
                    y la{' '}
                    <Link className="underline underline-offset-2 hover:text-muac-azul" href={rutas.politicaDePrivacidad} target="_blank">
                      Política de privacidad
                    </Link>
                    .
                  </span>
                </label>
                {errores.acepta && <p className={estiloError}>{errores.acepta}</p>}
              </div>

              {/* Antispam: campo que las personas no ven */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label>
                  No completar este campo
                  <input autoComplete="off" ref={trampa} tabIndex={-1} type="text" />
                </label>
              </div>
            </div>

            {mensaje && (
              <div
                className={cn(
                  'mt-6 rounded-[15px] px-5 py-4 font-cuerpo text-[16px] font-semibold md:text-[18px]',
                  falloConexion ? 'bg-[#fdecec] text-[#a1171d]' : 'text-[#c0262d]',
                )}
                role="alert"
              >
                {mensaje}
                {falloConexion && enlaceWhatsapp && (
                  <a className="mt-3 block underline" href={enlaceWhatsapp} rel="noopener noreferrer" target="_blank">
                    Escríbenos por WhatsApp
                  </a>
                )}
              </div>
            )}

            <div className="mt-8 flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button className="whitespace-nowrap font-cuerpo text-[17px] font-semibold text-muac-negro/70 hover:underline md:text-[19px]" onClick={() => irA(1)} type="button">
                ← Volver
              </button>
              <button aria-busy={enviando} className={cn(botonPrincipal, 'whitespace-nowrap')} disabled={enviando} type="submit">
                {enviando ? 'Confirmando…' : 'Confirmar reserva'}
              </button>
            </div>
          </form>
        )}

        {/* Paso 4: confirmación */}
        {paso === 3 && resumen && (
          <div className="mt-6">
            <dl className="divide-y divide-muac-negro/10 rounded-[15px] border border-muac-negro/20">
              {(
                [
                  ['Servicio', resumen.servicio],
                  ['Profesional', resumen.profesional],
                  ['Fecha y hora', resumen.fechaTexto],
                  ['Modalidad', resumen.modalidad],
                  ['Dirección', resumen.direccion],
                  ['N° de reserva', resumen.numero],
                ] as const
              ).map(([etiqueta, valor]) => (
                <div className="flex flex-col gap-1 px-5 py-3 md:flex-row md:justify-between md:gap-6" key={etiqueta}>
                  <dt className="font-cuerpo text-[16px] font-medium text-[#6d6e70] md:text-[18px]">{etiqueta}</dt>
                  <dd className="font-cuerpo text-[17px] font-semibold text-muac-negro md:text-right md:text-[19px]">{valor}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 font-cuerpo text-[17px] font-medium text-[#4d4d4d] md:text-[19px]">
              Te enviamos la confirmación a <strong className="text-muac-negro">{resumen.email}</strong>.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button className={botonSecundario} onClick={() => descargarCalendario(resumen)} type="button">
                Agregar al calendario
              </button>
              <Link className={botonPrincipal} href={rutas.inicio}>
                Volver al inicio
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Resumen "Tu reserva" (escritorio) */}
      {!terminado && (
        <aside className="hidden rounded-[20px] border border-muac-negro/20 bg-white p-6 lg:block xl:p-[40px]" aria-label="Tu reserva">
          <p className="font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]">
            Tu reserva
          </p>
          <dl className="mt-5 flex flex-col gap-4">
            {filasResumen.map(([etiqueta, valor]) => (
              <div className="flex justify-between gap-4" key={etiqueta}>
                <dt className="font-cuerpo text-[16px] font-medium text-[#6d6e70] xl:text-[18px]">{etiqueta}</dt>
                <dd className={cn('text-right font-cuerpo text-[16px] font-semibold xl:text-[18px]', valor ? 'text-muac-negro' : 'text-muac-negro/30')}>
                  {valor ?? '—'}
                </dd>
              </div>
            ))}
          </dl>
        </aside>
      )}
    </div>
  )
}

type CampoProps = {
  etiqueta: string
  valor: string
  onChange: (valor: string) => void
  placeholder: string
  error?: string
  tipo?: 'text' | 'email' | 'tel'
  inputMode?: 'text' | 'email' | 'tel'
  autoComplete?: string
}

/** Campo con etiqueta visible (wireframe: "NOMBRE COMPLETO *") */
const CampoConEtiqueta: React.FC<CampoProps> = ({ etiqueta, valor, onChange, placeholder, error, tipo = 'text', inputMode, autoComplete }) => {
  const id = useId()
  return (
    <div>
      <label className="font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]" htmlFor={id}>
        {etiqueta} <span aria-hidden="true">*</span>
      </label>
      <input
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={Boolean(error)}
        aria-required="true"
        autoComplete={autoComplete}
        className={cn(estiloCampo(Boolean(error)), 'mt-2')}
        id={id}
        inputMode={inputMode}
        maxLength={tipo === 'email' ? 120 : 160}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={tipo}
        value={valor}
      />
      {error && (
        <p className={estiloError} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
