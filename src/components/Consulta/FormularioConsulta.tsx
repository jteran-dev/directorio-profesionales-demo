'use client'

import Image from 'next/image'
import React, { useActionState, useEffect, useRef, useTransition } from 'react'

import type { TipoConsulta } from '@/collections/Consultas'
import { Campo } from '@/components/Formulario/Campo'
import { CamposAntispam } from '@/components/Formulario/CamposAntispam'
import { CasillaPrivacidad } from '@/components/Formulario/CasillaPrivacidad'
import { useErroresCorregidos } from '@/components/Formulario/useErroresCorregidos'
import { registrarEvento } from '@/utilities/analitica'
import { cn } from '@/utilities/ui'

import { enviarConsulta } from './acciones'
import { type EstadoConsulta, MENSAJE_MAX } from './tipos'

type Props = {
  tipo: TipoConsulta
  titulo: string
  placeholderMensaje: string
  nota: string
  /** Hora en que se mostró el formulario (antispam: un robot lo envía al instante) */
  inicio: number
  className?: string
}

const ESTADO_INICIAL: EstadoConsulta = { estado: 'inicial' }

/** Tarjeta amarilla de consulta de Giftcards y Clases grupales (Figma "Form") */
export const FormularioConsulta: React.FC<Props> = ({
  tipo,
  titulo,
  placeholderMensaje,
  nota,
  inicio,
  className,
}) => {
  const [estado, accion, enviando] = useActionState(enviarConsulta, ESTADO_INICIAL)
  const [, startTransition] = useTransition()
  const tarjeta = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (estado.estado === 'ok') {
      registrarEvento('consulta_enviada', { tipo })
      tarjeta.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [estado.estado, tipo])

  // Se envía "a mano" para que el formulario no se vacíe si hay errores
  const alEnviar = (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    startTransition(() => accion(datos))
  }

  const { error: errorDe, alCambiar } = useErroresCorregidos(estado.errores)
  const valores = estado.valores

  return (
    <div
      className={cn(
        'relative isolate scroll-mt-28 overflow-hidden rounded-[30px] border border-muac-negro bg-muac-amarillo px-5 py-10 md:px-10 xl:py-[65px]',
        className,
      )}
      id="consulta"
      ref={tarjeta}
    >
      <Image
        alt=""
        aria-hidden="true"
        className="pointer-events-none z-0 object-cover opacity-50 mix-blend-overlay"
        fill
        sizes="(min-width: 1280px) 700px, 100vw"
        src="/marca/textura-pie.webp"
      />

      <div className="relative z-10">
        {estado.estado === 'ok' ? (
          <div className="py-10 text-center" role="status">
            <h2 className="font-titulo text-[25px] font-bold leading-[35px] text-muac-negro">
              ¡Gracias por escribirnos!
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[21px]">
              Recibimos tu consulta. Te responderemos pronto por email o WhatsApp.
            </p>
          </div>
        ) : (
          <form action={accion} noValidate onChange={alCambiar} onSubmit={alEnviar}>
            <h2 className="text-center font-titulo text-[25px] font-bold leading-[35px] text-muac-negro">
              {titulo}
            </h2>

            <input name="tipo" type="hidden" value={tipo} />
            <CamposAntispam inicio={inicio} />

            <div className="mt-[21px] flex flex-col gap-[30px]">
              <div className="grid gap-[30px] sm:grid-cols-2">
                <Campo
                  autoComplete="given-name"
                  defaultValue={valores?.nombre}
                  error={errorDe('nombre')}
                  maxLength={60}
                  name="nombre"
                  placeholder="Nombre"
                />
                <Campo
                  autoComplete="family-name"
                  defaultValue={valores?.apellido}
                  error={errorDe('apellido')}
                  maxLength={60}
                  name="apellido"
                  placeholder="Apellido"
                />
              </div>
              <Campo
                autoComplete="email"
                defaultValue={valores?.email}
                error={errorDe('email')}
                inputMode="email"
                maxLength={120}
                name="email"
                placeholder="Correo electrónico"
                type="email"
              />
              <Campo
                autoComplete="tel"
                defaultValue={valores?.telefono}
                error={errorDe('telefono')}
                inputMode="tel"
                maxLength={30}
                name="telefono"
                placeholder="Teléfono"
                type="tel"
              />
              <Campo
                defaultValue={valores?.mensaje}
                error={errorDe('mensaje')}
                maxLength={MENSAJE_MAX}
                multilinea
                name="mensaje"
                placeholder={placeholderMensaje}
              />

              <CasillaPrivacidad
                defaultChecked={valores?.aceptaPrivacidad}
                error={errorDe('aceptaPrivacidad')}
                uso="para responder mi consulta"
              />

              <div>
                <button
                  className="h-[50px] w-full rounded-full border border-[rgba(58,53,50,0.5)] bg-muac-azul px-5 font-cuerpo text-[20px] font-semibold text-white transition-colors hover:bg-[#2f55e0] disabled:cursor-wait disabled:opacity-70 md:text-[23px]"
                  disabled={enviando}
                  type="submit"
                >
                  {enviando ? 'Enviando…' : 'Enviar consulta'}
                </button>

                {estado.estado === 'error' && estado.mensaje && (
                  <p
                    className="mt-5 text-center font-cuerpo text-[16px] font-medium text-[#c0262d] md:text-[18px]"
                    role="alert"
                  >
                    {estado.mensaje}
                  </p>
                )}

                {nota && (
                  <p className="mt-[30px] text-center font-cuerpo text-[17px] font-medium leading-[1.3] text-[#4d4d4d] md:text-[20px]">
                    {nota}
                  </p>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
