'use client'

import Link from 'next/link'
import React, { useId, useState, useTransition } from 'react'

import { iniciarSuscripcion } from '@/app/(frontend)/membresia/[token]/acciones'
import { estiloCampo, estiloError } from '@/components/Formulario/estilos'
import { botonPrincipal } from '@/components/Reserva/ReservaNoDisponible'
import { registrarEvento } from '@/utilities/analitica'
import { formatoPesos, PLANES, type Plan } from '@/utilities/membresia'
import { rutas } from '@/utilities/rutas'
import { cn } from '@/utilities/ui'

type Props = {
  token: string
  precios: Record<Plan, number>
  planInicial: Plan | null
  emailInicial: string
  /** Texto del primer cobro ("El primer cobro será el 30 de diciembre de 2026"), o null si es de inmediato */
  avisoPrimerCobro: string | null
}

const PLANES_ORDEN: Plan[] = ['completo', 'basico']

/**
 * Paso 7: la profesional elige su plan e ingresa el correo de su cuenta de Mercado Pago.
 * Al continuar se crea la suscripción y se abre Mercado Pago para ingresar la tarjeta.
 * PROVISORIO en lo visual: no hay diseño en Figma para esta página; se usan los estilos del sitio.
 */
export const FormularioMembresia: React.FC<Props> = ({ token, precios, planInicial, emailInicial, avisoPrimerCobro }) => {
  const id = useId()
  const [plan, setPlan] = useState<Plan | null>(planInicial)
  const [email, setEmail] = useState(emailInicial)
  const [acepta, setAcepta] = useState(false)
  const [error, setError] = useState<{ mensaje: string; campo?: string } | null>(null)
  const [enviando, iniciarEnvio] = useTransition()

  // El error de un campo desaparece apenas se corrige
  const limpiar = (campo: string) => {
    if (error?.campo === campo) setError(null)
  }

  const continuar = (evento: React.FormEvent) => {
    evento.preventDefault()
    setError(null)
    if (!plan) return setError({ mensaje: 'Elige un plan.', campo: 'plan' })
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError({ mensaje: 'Ingresa el correo de tu cuenta de Mercado Pago.', campo: 'email' })
    }
    if (!acepta) return setError({ mensaje: 'Debes aceptar las condiciones para continuar.', campo: 'acepta' })

    iniciarEnvio(async () => {
      try {
        const resultado = await iniciarSuscripcion({ token, plan, email, acepta })
        if (resultado.ok) {
          registrarEvento('membresia_inicio', { plan })
          window.location.assign(resultado.url)
          return
        }
        setError({ mensaje: resultado.mensaje, campo: resultado.campo })
      } catch {
        setError({ mensaje: 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.' })
      }
    })
  }

  const precio = plan ? formatoPesos(precios[plan]) : null

  return (
    <form className="mt-8" noValidate onSubmit={continuar}>
      <fieldset>
        <legend className="font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]">
          Elige tu plan
        </legend>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {PLANES_ORDEN.map((valor) => {
            const elegido = plan === valor
            return (
              <label
                className={cn(
                  'flex cursor-pointer flex-col rounded-[20px] border bg-white p-6 transition-colors md:p-8',
                  elegido ? 'border-muac-negro ring-2 ring-muac-negro' : 'border-muac-negro/20 hover:border-muac-negro/50',
                )}
                key={valor}
              >
                <span className="flex items-start justify-between gap-4">
                  <span>
                    <span className="block font-titulo text-[22px] font-bold text-muac-negro md:text-[26px]">
                      {PLANES[valor].nombre}
                    </span>
                    <span className="mt-1 block font-cuerpo text-[18px] font-semibold text-muac-negro md:text-[21px]">
                      {formatoPesos(precios[valor])}{' '}
                      <span className="font-medium text-[#6d6e70]">al mes</span>
                    </span>
                  </span>
                  <input
                    checked={elegido}
                    className="mt-2 size-[22px] shrink-0 accent-muac-negro"
                    name={`${id}-plan`}
                    onChange={() => {
                      setPlan(valor)
                      limpiar('plan')
                    }}
                    type="radio"
                    value={valor}
                  />
                </span>
                <ul className="mt-5 flex flex-col gap-2 font-cuerpo text-[17px] font-medium text-[#4d4d4d] md:text-[19px]">
                  {PLANES[valor].incluye.map((item) => (
                    <li className="flex gap-3" key={item}>
                      <span aria-hidden="true" className="text-muac-negro">
                        ✓
                      </span>
                      {item}
                    </li>
                  ))}
                  {!PLANES[valor].conAgenda && (
                    <li className="flex gap-3 text-[#6d6e70]">
                      <span aria-hidden="true">—</span>
                      Las clientas te contactan por el WhatsApp de muac
                    </li>
                  )}
                </ul>
              </label>
            )
          })}
        </div>
        {error?.campo === 'plan' && <p className={estiloError}>{error.mensaje}</p>}
      </fieldset>

      <div className="mt-8 max-w-[560px]">
        <label
          className="font-titulo text-[16px] font-bold uppercase tracking-[0.72px] text-muac-negro md:text-[17px]"
          htmlFor={`${id}-email`}
        >
          Correo de tu cuenta de Mercado Pago <span aria-hidden="true">*</span>
        </label>
        <input
          aria-describedby={`${id}-email-ayuda`}
          aria-invalid={error?.campo === 'email'}
          aria-required="true"
          autoComplete="email"
          className={cn(estiloCampo(error?.campo === 'email'), 'mt-2')}
          id={`${id}-email`}
          inputMode="email"
          maxLength={120}
          onChange={(e) => {
            setEmail(e.target.value)
            limpiar('email')
          }}
          placeholder="nombre@correo.cl"
          type="email"
          value={email}
        />
        <p className="mt-2 font-cuerpo text-[15px] font-medium text-[#6d6e70] md:text-[17px]" id={`${id}-email-ayuda`}>
          Debe ser el mismo con el que entras a Mercado Pago.
        </p>
        {error?.campo === 'email' && <p className={estiloError}>{error.mensaje}</p>}
      </div>

      <div className="mt-8 max-w-[860px] rounded-[15px] bg-muac-amarillo/40 p-5 font-cuerpo text-[17px] font-medium leading-[1.6] text-muac-negro md:text-[19px]">
        {avisoPrimerCobro ? `${avisoPrimerCobro}. ` : ''}
        {precio ? `Después, Mercado Pago cobrará ${precio} cada mes de forma automática` : 'Mercado Pago cobrará el plan cada mes de forma automática'}{' '}
        a la tarjeta que ingreses. Puedes cancelar cuando quieras escribiéndonos.
      </div>

      <div className="mt-6">
        <label className="flex cursor-pointer items-start gap-4 font-cuerpo text-[16px] font-medium leading-[1.5] text-muac-negro md:text-[18px]">
          <input
            aria-invalid={error?.campo === 'acepta'}
            checked={acepta}
            className="mt-[3px] size-[20px] shrink-0 accent-muac-negro"
            onChange={(e) => {
              setAcepta(e.target.checked)
              limpiar('acepta')
            }}
            type="checkbox"
          />
          <span>
            Acepto los{' '}
            <Link className="underline underline-offset-2 hover:text-muac-azul" href={rutas.terminosYCondiciones} target="_blank">
              Términos y condiciones
            </Link>{' '}
            y autorizo el cobro mensual automático de mi membresía.
          </span>
        </label>
        {error?.campo === 'acepta' && <p className={estiloError}>{error.mensaje}</p>}
      </div>

      {error && !error.campo && (
        <p className={cn(estiloError, 'mt-6')} role="alert">
          {error.mensaje}
        </p>
      )}

      <div className="mt-8">
        <button className={botonPrincipal} disabled={enviando} type="submit">
          {enviando ? 'Conectando con Mercado Pago…' : 'Continuar a Mercado Pago'}
        </button>
      </div>
    </form>
  )
}
