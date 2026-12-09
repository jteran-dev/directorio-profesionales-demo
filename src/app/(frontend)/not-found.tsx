import React from 'react'

import { BotonFlecha } from '@/components/BotonFlecha'
import { Divisor } from '@/components/Divisor'
import { rutas } from '@/utilities/rutas'

/** Página que se muestra cuando la dirección no existe (con la tipografía y los botones del sitio) */
export default function NoEncontrada() {
  return (
    <div className="bg-[#fcfcfc]">
      {/* React lleva este título al <head>; Next ya marca las páginas 404 como no indexables */}
      <title>Página no encontrada | muac</title>
      <section className="mx-auto w-full max-w-[1920px] px-5 pb-24 pt-16 md:px-10 md:pb-32 md:pt-24 xl:px-[100px] xl:pb-[160px] xl:pt-[130px]">
        <p className="font-cuerpo text-[22px] font-medium leading-[31px] tracking-[1px] text-[#4d4d4d] md:text-[30px]">
          Error 404
        </p>
        <h1 className="mt-2 font-titulo text-[34px] font-bold leading-[1.2] text-muac-negro md:text-[45px] md:leading-[60px]">
          No encontramos esta página
        </h1>
        <Divisor claseLinea="bg-muac-negro/15" className="mt-7 max-w-[777px]" />
        <p className="mt-[26px] max-w-[777px] font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[23px] md:leading-[35px]">
          Puede que la dirección esté mal escrita o que la página ya no exista. Te invitamos a volver al
          inicio o a conocer a nuestras profesionales.
        </p>
        <div className="mt-10 flex flex-wrap gap-4 xl:mt-[50px]">
          <BotonFlecha href={rutas.inicio}>Volver al inicio</BotonFlecha>
          <BotonFlecha href={rutas.profesionales}>Nuestras profesionales</BotonFlecha>
        </div>
      </section>
    </div>
  )
}
