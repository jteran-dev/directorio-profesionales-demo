import Image from 'next/image'
import React from 'react'

import { Divisor } from '@/components/Divisor'

import type { ContenidoInicio } from './contenido'

/** Número y ancho del texto de cada paso en el Figma ("Como Funciona"); los textos vienen del panel */
const formatoPasos = [
  { numero: '01', anchoTexto: 'max-w-[248px]' },
  { numero: '02', anchoTexto: 'max-w-[264px]' },
  { numero: '03', anchoTexto: 'max-w-[310px]' },
]

/** "¿Cómo funciona? Agenda en tres simples pasos". Editable en el panel (Inicio → Cómo funciona). */
export const ComoFunciona: React.FC<{ contenido: ContenidoInicio['comoFunciona'] }> = ({
  contenido: c,
}) => {
  const pasos = c.pasos.map((paso, i) => ({ ...paso, ...formatoPasos[i] }))

  return (
    <section className="mx-auto grid w-full max-w-[1920px] gap-10 px-5 pb-20 pt-16 md:px-10 xl:grid-cols-[590px_minmax(0,1fr)] xl:gap-[51px] xl:pb-[150px] xl:pt-[130px] xl:px-[100px]">
      <div className="relative hidden aspect-[590/780] overflow-hidden border-[5px] border-muac-verde bg-[#d9d9d9] xl:block">
        <Image
          alt={c.foto ? c.foto.alt : 'Mesa con maquillaje, brochas y labiales'}
          className="object-cover"
          fill
          sizes="590px"
          src={c.foto?.url ?? '/marca/inicio-como-funciona.webp'}
          style={c.foto?.posicion ? { objectPosition: c.foto.posicion } : undefined}
        />
      </div>

      <div className="xl:pt-[64px]">
        <p className="font-cuerpo text-[22px] font-medium leading-[31px] tracking-[1px] text-[#4d4d4d] md:text-[30px]">
          {c.antetitulo}
        </p>
        <h2 className="mt-2 font-titulo text-[32px] font-bold leading-[1.25] text-muac-negro md:text-[45px] md:leading-[60px] xl:mt-[9px]">
          {c.titulo}
        </h2>
        <Divisor claseLinea="bg-muac-negro/15" className="mt-7" />
        <p className="mt-[26px] max-w-[777px] whitespace-pre-line font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[23px] md:leading-[35px]">
          {c.bajada}
        </p>

        <ol className="mt-10 grid gap-5 md:grid-cols-3 md:gap-4 lg:gap-5 xl:mt-[65px] xl:gap-[41px]">
          {pasos.map((paso) => (
            <li
              className="flex flex-col items-center rounded-[100px] border border-muac-negro bg-muac-amarillo px-6 pb-14 pt-12 text-center md:px-3 md:pb-12 md:pt-10 lg:min-h-[425px] lg:px-2 lg:pb-[60px] lg:pt-[65px]"
              key={paso.numero}
            >
              <span
                aria-hidden="true"
                className="font-titulo text-[56px] font-bold leading-[1.15] text-muac-negro lg:text-[70px] lg:leading-[80px]"
              >
                {paso.numero}
              </span>
              <h3 className="mt-4 flex max-w-[230px] items-center justify-center font-titulo text-[21px] font-bold leading-[1.5] text-muac-negro md:min-h-[60px] md:text-[19px] md:leading-[30px] lg:mt-[23px] lg:min-h-[70px] lg:text-[23px] lg:leading-[35px]">
                <span className="sr-only">Paso {paso.numero}: </span>
                {paso.titulo}
              </h3>
              <p
                className={`mt-4 font-cuerpo text-[18px] font-medium leading-[1.6] text-[#4d4d4d] md:text-[17px] md:leading-[26px] lg:mt-[30px] lg:text-[20px] lg:leading-[30px] ${paso.anchoTexto}`}
              >
                {paso.texto}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
