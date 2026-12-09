'use client'

import Image from 'next/image'
import React, { useActionState, useEffect, useRef, useTransition } from 'react'

import { postular } from '@/app/(frontend)/trabaja-con-nosotros/acciones'
import { Campo } from '@/components/Formulario/Campo'
import { CamposAntispam } from '@/components/Formulario/CamposAntispam'
import { CasillaPrivacidad } from '@/components/Formulario/CasillaPrivacidad'
import { useErroresCorregidos } from '@/components/Formulario/useErroresCorregidos'
import { registrarEvento } from '@/utilities/analitica'
import { cn } from '@/utilities/ui'

import { SelectorMultiple } from './SelectorMultiple'
import type { EstadoPostulacion, OpcionFormulario } from './tipos'
import { ZonaArchivo } from './ZonaArchivo'

/** Textos editables en el panel (Trabaja con nosotros → Formulario) */
export type TextosFormularioPostulacion = {
  titulo: string
  textoBoton: string
  tituloGracias: string
  textoGracias: string
}

type Props = {
  textos: TextosFormularioPostulacion
  servicios: OpcionFormulario[]
  comunas: OpcionFormulario[]
  /** Hora en que se mostró el formulario (antispam: un robot lo envía al instante) */
  inicio: number
  className?: string
}

const ESTADO_INICIAL: EstadoPostulacion = { estado: 'inicial' }

/** Tarjeta amarilla "Postula a muac" (Figma "Form") */
export const FormularioPostulacion: React.FC<Props> = ({
  textos,
  servicios,
  comunas,
  inicio,
  className,
}) => {
  const [estado, accion, enviando] = useActionState(postular, ESTADO_INICIAL)
  const [, startTransition] = useTransition()
  const tarjeta = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (estado.estado === 'ok') {
      registrarEvento('postulacion_enviada')
      tarjeta.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [estado.estado])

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
        'relative isolate scroll-mt-28 overflow-hidden rounded-[30px] border border-muac-negro bg-muac-amarillo px-5 py-10 md:px-10 xl:py-[95px]',
        className,
      )}
      id="postular"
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
              {textos.tituloGracias}
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] whitespace-pre-line font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[21px]">
              {textos.textoGracias}
            </p>
          </div>
        ) : (
          <form action={accion} noValidate onChange={alCambiar} onSubmit={alEnviar}>
            <h2 className="text-center font-titulo text-[25px] font-bold leading-[35px] text-muac-negro">
              {textos.titulo}
            </h2>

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
              <SelectorMultiple
                error={errorDe('especialidad')}
                iniciales={valores?.especialidad}
                name="especialidad"
                opciones={servicios}
                placeholder="Especialidad"
              />
              <SelectorMultiple
                error={errorDe('comunas')}
                iniciales={valores?.comunas}
                name="comunas"
                opciones={comunas}
                placeholder="Comunas donde trabajas"
              />
              <Campo
                defaultValue={valores?.instagram}
                error={errorDe('instagram')}
                maxLength={120}
                name="instagram"
                placeholder="Instagram"
              />
              <ZonaArchivo error={errorDe('archivo')} name="archivo" respuesta={estado} />

              <CasillaPrivacidad
                defaultChecked={valores?.aceptaPrivacidad}
                error={errorDe('aceptaPrivacidad')}
                uso="para revisar mi postulación"
              />

              <button
                className="h-[50px] w-full rounded-full border border-[rgba(58,53,50,0.5)] bg-muac-azul px-5 font-cuerpo text-[20px] font-semibold text-white transition-colors hover:bg-[#2f55e0] disabled:cursor-wait disabled:opacity-70 md:text-[23px]"
                disabled={enviando}
                type="submit"
              >
                {enviando ? 'Enviando…' : textos.textoBoton}
              </button>

              {estado.estado === 'error' && estado.mensaje && (
                <p
                  className="-mt-[10px] text-center font-cuerpo text-[16px] font-medium text-[#c0262d] md:text-[18px]"
                  role="alert"
                >
                  {estado.mensaje}
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
