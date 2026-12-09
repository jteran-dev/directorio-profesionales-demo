import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { EventoMembresiaActiva } from '@/components/Membresia/EventoMembresiaActiva'
import { botonPrincipal, botonSecundario } from '@/components/Reserva/ReservaNoDisponible'
import { fechaLarga, PLANES, rutaPagoMembresia } from '@/utilities/membresia'
import { membresiaVigente, planGuardado, profesionalPorToken } from '@/utilities/membresiaPorToken'
import { FalloMercadoPago } from '@/utilities/mercadopago'
import { urlPerfil } from '@/utilities/rutas'
import { procesarSuscripcion } from '@/utilities/sincronizarMembresia'

type Args = { params: Promise<{ token: string }> }

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Membresía | muac',
  robots: { index: false, follow: false },
}

const contenedor = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:px-[100px]'
const texto = 'font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[21px]'

/**
 * Paso 7: vuelta desde Mercado Pago. Consulta la suscripción en ese momento (sin esperar el aviso
 * de Mercado Pago) y muestra cómo quedó la membresía.
 */
export default async function MembresiaLista({ params }: Args) {
  const { token } = await params
  let profesional = await profesionalPorToken(token)
  if (!profesional) notFound()

  const idSuscripcion = profesional.membresia?.suscripcion
  if (idSuscripcion && profesional.membresia?.estadoSuscripcion !== 'authorized') {
    const payload = await getPayload({ config: configPromise })
    try {
      await procesarSuscripcion(payload, idSuscripcion, { idProfesional: profesional.id })
      profesional = (await profesionalPorToken(token)) ?? profesional
    } catch (error) {
      payload.logger.error({
        msg: `Mercado Pago: no se pudo consultar la suscripción ${idSuscripcion}`,
        detalle: error instanceof FalloMercadoPago ? error.message : String(error),
      })
    }
  }

  const membresia = profesional.membresia
  const plan = planGuardado(profesional)
  const autorizada = membresia?.estadoSuscripcion === 'authorized'
  const vigente = membresiaVigente(profesional)

  return (
    <div className="bg-[#fcfcfc]">
      <div className={`${contenedor} pb-20 pt-8 md:pt-12 xl:pb-[130px] xl:pt-[70px]`}>
        <div className="max-w-[860px] rounded-[20px] border border-muac-negro/20 bg-white p-6 md:p-10" role="status">
          {autorizada ? (
            <>
              {membresia?.suscripcion && <EventoMembresiaActiva plan={plan} suscripcion={membresia.suscripcion} />}
              <h1 className="font-titulo text-[28px] font-bold leading-[1.2] text-muac-negro md:text-[40px]">
                ¡Listo! Tu suscripción quedó activa
              </h1>
              <p className={`${texto} mt-5`}>
                {plan ? `${PLANES[plan].nombre}. ` : ''}
                {vigente && membresia?.vence
                  ? `Tu membresía está activa y el próximo cobro será el ${fechaLarga(membresia.vence)}.`
                  : 'Apenas Mercado Pago confirme el primer cobro, tu membresía quedará activa. Te avisaremos por correo.'}
              </p>
              <p className={`${texto} mt-4`}>
                {profesional.activa
                  ? 'Tu perfil está publicado en muac.'
                  : 'Tu perfil se publicará cuando el equipo de muac termine de revisarlo.'}
              </p>
              {profesional.activa && vigente && profesional.slug && (
                <Link className={`${botonPrincipal} mt-8`} href={urlPerfil(profesional.slug)}>
                  Ver mi perfil
                </Link>
              )}
            </>
          ) : (
            <>
              <h1 className="font-titulo text-[28px] font-bold leading-[1.2] text-muac-negro md:text-[40px]">
                Aún no recibimos la confirmación
              </h1>
              <p className={`${texto} mt-5`}>
                Si ya ingresaste tu tarjeta en Mercado Pago, espera unos minutos y recarga esta página. Si no
                terminaste, puedes volver a intentarlo.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a className={botonSecundario} href={`${rutaPagoMembresia(token)}/listo`}>
                  Recargar
                </a>
                <Link className={botonPrincipal} href={rutaPagoMembresia(token)} prefetch={false}>
                  Volver a intentarlo
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
