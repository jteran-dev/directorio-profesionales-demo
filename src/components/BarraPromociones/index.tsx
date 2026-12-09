import React from 'react'

import type { Ajuste } from '@/payload-types'

/**
 * Barra superior de promociones. Se activa y se edita en
 * Panel → Configuración → Ajustes del sitio → Barra de promociones.
 * Diseño provisorio (azul y amarillo de marca) hasta que llegue el diseño final.
 */
export const BarraPromociones: React.FC<{ ajustes?: Ajuste | null }> = ({ ajustes }) => {
  const barra = ajustes?.barraPromociones
  if (!barra?.activa || !barra.texto) return null

  return (
    <div className="bg-muac-azul text-muac-amarillo">
      <p className="mx-auto w-full max-w-[1920px] px-5 py-2 text-center font-cuerpo text-[14px] leading-6 md:px-10 md:text-[16px]">
        {barra.texto}
      </p>
    </div>
  )
}
