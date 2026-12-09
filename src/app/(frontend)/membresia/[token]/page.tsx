import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import { FormularioMembresia } from '@/components/Membresia/FormularioMembresia'
import { botonPrincipal } from '@/components/Reserva/ReservaNoDisponible'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { fechaLarga, PLANES } from '@/utilities/membresia'
import {
  condicionesMembresia,
  fechaPrimerCobro,
  membresiaVigente,
  planGuardado,
  profesionalPorToken,
} from '@/utilities/membresiaPorToken'
import { mercadoPagoConfigurado } from '@/utilities/mercadopago'

type Args = { params: Promise<{ token: string }> }

// Se arma en cada visita: muestra el estado actual de la membresía
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Membresía | muac',
  // Link privado de cada profesional: no se indexa
  robots: { index: false, follow: false },
}

const contenedor = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:px-[100px]'
const texto = 'font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[21px]'

/**
 * Paso 7: página del link de pago de cada profesional (/membresia/<token>).
 * Elige su plan y se suscribe con Mercado Pago (cobro mensual automático).
 * PROVISORIO en lo visual: no hay diseño en Figma para esta página; se usan los estilos del sitio.
 */
export default async function PaginaMembresia({ params }: Args) {
  const { token } = await params
  const profesional = await profesionalPorToken(token)
  if (!profesional) notFound()

  const ajustes = await getCachedGlobal('ajustes', 0)()
  const whatsapp = ajustes?.whatsapp || null
  const { precios, diasPrueba } = await condicionesMembresia()
  const membresia = profesional.membresia
  const nombre = profesional.nombre.split(' ')[0]
  const plan = planGuardado(profesional)
  const vigente = membresiaVigente(profesional)

  let contenido: React.ReactNode
  if (membresia?.estadoSuscripcion === 'authorized') {
    // Ya tiene la suscripción activa
    contenido = (
      <div className="mt-8 max-w-[860px] rounded-[20px] border border-muac-negro/20 bg-white p-6 md:p-10" role="status">
        <h2 className="font-titulo text-[23px] font-bold leading-[1.3] text-muac-negro md:text-[28px]">
          Tu suscripción está activa
        </h2>
        <dl className="mt-6 flex flex-col gap-2 font-cuerpo text-[18px] md:text-[20px]">
          <div className="flex flex-wrap gap-x-3">
            <dt className="font-medium text-[#6d6e70]">Plan:</dt>
            <dd className="font-semibold text-muac-negro">{plan ? PLANES[plan].nombre : '—'}</dd>
          </div>
          {membresia.vence && (
            <div className="flex flex-wrap gap-x-3">
              <dt className="font-medium text-[#6d6e70]">{vigente ? 'Próximo cobro:' : 'Vencía el:'}</dt>
              <dd className="font-semibold text-muac-negro">{fechaLarga(membresia.vence)}</dd>
            </div>
          )}
        </dl>
        <p className={`${texto} mt-6`}>
          Mercado Pago cobra tu membresía cada mes de forma automática. Para cambiar de plan o cancelar, escríbenos.
        </p>
        {whatsapp && (
          <a
            className={`${botonPrincipal} mt-8`}
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola, soy ${profesional.nombre} y tengo una consulta sobre mi membresía en muac`)}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            Escríbenos por WhatsApp
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        )}
      </div>
    )
  } else if (!mercadoPagoConfigurado()) {
    contenido = (
      <p className={`${texto} mt-6 max-w-[860px]`} role="status">
        El pago en línea no está disponible en este momento. Escríbenos para activar tu membresía.
      </p>
    )
  } else {
    const primerCobro = fechaPrimerCobro(profesional, diasPrueba)
    const aviso = primerCobro
      ? primerCobro.motivo === 'prueba'
        ? `Tus primeros ${diasPrueba} días son gratis: el primer cobro será el ${fechaLarga(primerCobro.fecha)}`
        : `Tu membresía ya está pagada hasta el ${fechaLarga(primerCobro.fecha)}: el primer cobro será ese día`
      : null

    contenido = (
      <>
        <p className={`${texto} mt-4 max-w-[860px]`}>
          {membresia?.estado === 'vencida'
            ? 'Tu membresía venció. Elige un plan para volver a publicar tu perfil en muac.'
            : vigente
              ? 'Activa el pago automático para que tu perfil siga publicado sin preocuparte de renovar.'
              : 'Elige tu plan para activar tu perfil en muac. El pago es mensual y automático con Mercado Pago.'}
        </p>
        <FormularioMembresia
          avisoPrimerCobro={aviso}
          emailInicial={profesional.email ?? ''}
          planInicial={plan}
          precios={precios}
          token={token}
        />
      </>
    )
  }

  return (
    <div className="bg-[#fcfcfc]">
      <div className={`${contenedor} pb-20 pt-8 md:pt-12 xl:pb-[130px] xl:pt-[70px]`}>
        <h1 className="font-titulo text-[30px] font-bold leading-[1.2] text-muac-negro md:text-[45px] md:leading-[60px]">
          ¡Hola {nombre}! Tu membresía en muac
        </h1>
        {contenido}
      </div>
    </div>
  )
}
