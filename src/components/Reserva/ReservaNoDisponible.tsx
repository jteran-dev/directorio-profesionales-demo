import React from 'react'

type Props = {
  nombre: string
  /** Agenda pública de Reservo (respaldo), si existe */
  agendaReservo: string | null
  whatsapp: string | null
  /** Correo de contacto de muac: siempre se ofrece como respaldo */
  correo: string
}

export const botonPrincipal =
  'inline-flex h-[50px] items-center justify-center rounded-full border border-[rgba(58,53,50,0.5)] bg-muac-azul px-[28px] font-cuerpo text-[19px] font-semibold text-white transition-colors hover:bg-[#2f55e0] disabled:cursor-not-allowed disabled:opacity-50 md:text-[21px]'

export const botonSecundario =
  'inline-flex h-[50px] items-center justify-center rounded-full border border-muac-negro bg-white px-[28px] font-cuerpo text-[19px] font-semibold text-muac-negro transition-colors hover:bg-muac-negro/5 md:text-[21px]'

/**
 * Respaldo cuando la reserva dentro del sitio no está disponible (la profesional no tiene ID de
 * Reservo, su plan es el Básico o Reservo no responde): la agenda de Reservo, WhatsApp y siempre el correo.
 */
export const ReservaNoDisponible: React.FC<Props> = ({ nombre, agendaReservo, whatsapp, correo }) => {
  const mensaje = `Hola, quiero agendar una hora con ${nombre} (vi su perfil en muac.cl)`

  return (
    <div className="mt-8 max-w-[860px] rounded-[20px] border border-muac-negro/20 bg-white p-6 md:p-10" role="status">
      <h2 className="font-titulo text-[23px] font-bold leading-[1.3] text-muac-negro md:text-[28px]">
        La reserva en línea no está disponible en este momento
      </h2>
      <p className="mt-4 font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[21px]">
        Puedes revisar la disponibilidad de {nombre} y agendar por otro medio:
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        {agendaReservo && (
          <a className={botonPrincipal} href={agendaReservo} rel="noopener noreferrer" target="_blank">
            Ver agenda
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        )}
        {whatsapp && (
          <a
            className={agendaReservo ? botonSecundario : botonPrincipal}
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje)}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            Escríbenos por WhatsApp
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        )}
        <a
          className={agendaReservo || whatsapp ? botonSecundario : botonPrincipal}
          href={`mailto:${correo}?subject=${encodeURIComponent(`Reserva con ${nombre}`)}&body=${encodeURIComponent(mensaje)}`}
        >
          Escríbenos por correo
        </a>
      </div>
    </div>
  )
}
