import configPromise from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { FlujoReserva } from '@/components/Reserva/FlujoReserva'
import { ReservaNoDisponible } from '@/components/Reserva/ReservaNoDisponible'
import type { ServicioFlujo } from '@/components/Reserva/tipos'
import { textosPorDefecto } from '@/globals/Ajustes'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { cargarProfesionalReserva } from '@/utilities/profesionalReserva'
import { FalloReservo, listarServicios, reservoConfigurado, urlAgendaPublica } from '@/utilities/reservo'
import { rutas, urlPerfil } from '@/utilities/rutas'

type Args = { params: Promise<{ slug: string }> }

// Se arma en cada visita: los servicios y la disponibilidad vienen de Reservo
export const dynamic = 'force-dynamic'

const contenedor = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:px-[100px]'

/**
 * Flujo de reserva de una profesional (Paso 5): Servicio → Fecha y hora → Datos → Confirmación.
 * PROVISORIO en lo visual: el Figma solo trae el wireframe de este flujo; se usan los estilos del sitio.
 */
export default async function ReservarHora({ params }: Args) {
  const { slug } = await params
  const profesional = await cargarProfesionalReserva(slug.toLowerCase())
  if (!profesional) redirect(rutas.profesionales)
  // Plan Básico: sin reserva en línea, vuelve al perfil (su botón lleva a WhatsApp de muac)
  if (!profesional.conReserva) redirect(urlPerfil(profesional.slug))

  const ajustes = await getCachedGlobal('ajustes', 0)()
  const whatsapp = ajustes?.whatsapp || null
  const correo = ajustes?.contacto?.email || textosPorDefecto.email

  // Servicios desde Reservo. Si la API no está disponible, se ofrece el respaldo (agenda de Reservo o WhatsApp)
  let servicios: ServicioFlujo[] | null = null
  if (profesional.uuidReservo && reservoConfigurado()) {
    try {
      servicios = await listarServicios(profesional.uuidReservo)
    } catch (error) {
      // Queda en el registro del servidor para revisarlo; la clienta ve el respaldo
      const payload = await getPayload({ config: configPromise })
      payload.logger.error({
        msg: 'Reservo: no se pudieron cargar los servicios',
        detalle: error instanceof FalloReservo ? `${error.tipo}: ${error.message}` : String(error),
      })
      servicios = null
    }
  }

  return (
    <div className="bg-[#fcfcfc]">
      <div className={`${contenedor} pb-20 pt-8 md:pt-12 xl:pb-[130px] xl:pt-[70px]`}>
        <Link
          className="inline-flex items-center gap-2 font-cuerpo text-[16px] font-medium text-muac-negro/70 underline-offset-4 hover:text-muac-negro hover:underline md:text-[18px]"
          href={urlPerfil(profesional.slug)}
        >
          <span aria-hidden="true">←</span> Volver al perfil de {profesional.nombre}
        </Link>
        <h1 className="mt-4 font-titulo text-[30px] font-bold leading-[1.2] text-muac-negro md:text-[45px] md:leading-[60px]">
          Reserva tu hora con {profesional.nombre}
        </h1>

        {servicios && servicios.length > 0 ? (
          <FlujoReserva
            inicio={Date.now()}
            profesional={{
              slug: profesional.slug,
              nombre: profesional.nombre,
              modalidades: profesional.modalidades,
              direccionLocal: profesional.direccionLocal,
            }}
            correo={correo}
            servicios={servicios}
            whatsapp={whatsapp}
          />
        ) : (
          <ReservaNoDisponible
            agendaReservo={profesional.reservoUrl || (profesional.uuidReservo ? urlAgendaPublica() : null)}
            correo={correo}
            nombre={profesional.nombre}
            whatsapp={whatsapp}
          />
        )}
      </div>
    </div>
  )
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const profesional = await cargarProfesionalReserva(slug.toLowerCase())
  return {
    title: profesional ? `Reserva con ${profesional.nombre} | muac` : 'Reservar hora | muac',
    // Es un paso del proceso de reserva: no se indexa
    robots: { index: false, follow: true },
  }
}
