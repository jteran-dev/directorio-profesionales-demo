import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import type { Ajuste } from '@/payload-types'

import { BotonFlecha } from '@/components/BotonFlecha'
import { Logo } from '@/components/Logo/Logo'
import { textosPorDefecto } from '@/globals/Ajustes'
import { menuPie, rutas } from '@/utilities/rutas'

const contenedor = 'mx-auto w-full max-w-[1920px] px-5 md:px-10 xl:px-[100px]'
const pildora =
  'inline-flex h-[50px] items-center rounded-full border border-white/30 font-cuerpo font-medium tracking-[1px] text-muac-negro transition-colors'

/** Pie de página según el Figma "Home 2.0" (Footer). */
export function Footer({ ajustes }: { ajustes?: Ajuste | null }) {
  const pie = ajustes?.pieDePagina
  const contacto = ajustes?.contacto
  const redes = ajustes?.redes

  const titulo = pie?.tituloLlamado || textosPorDefecto.tituloLlamado
  const subtitulo = pie?.subtituloLlamado || textosPorDefecto.subtituloLlamado
  const descripcion = pie?.descripcion || textosPorDefecto.descripcion
  const telefonoLink = contacto?.telefono?.replace(/[^\d+]/g, '')

  return (
    <footer className="relative isolate mt-auto overflow-hidden">
      {/* Textura que cubre todo el pie (azul y amarillo): va sobre los fondos y bajo los textos */}
      <Image
        alt=""
        aria-hidden="true"
        className="pointer-events-none z-0 object-cover opacity-50 mix-blend-overlay"
        fill
        sizes="100vw"
        src="/marca/textura-pie.webp"
      />

      {/* Llamado a postular */}
      <section className="bg-muac-azul">
        <div className={`${contenedor} relative z-10 pb-20 pt-16 text-center md:pb-[122px] md:pt-[122px]`}>
          <h2 className="mx-auto max-w-[1170px] font-titulo text-[36px] font-bold leading-[1.2] text-muac-amarillo md:text-[52px] xl:text-[65px] xl:leading-[80px]">
            {titulo}
          </h2>
          <p className="mx-auto mt-6 max-w-[1000px] font-cuerpo text-[18px] font-medium leading-[30px] text-white md:mt-[41px] md:text-[25px] md:leading-[35px]">
            {subtitulo}
          </p>
          <BotonFlecha className="mt-10 md:mt-[60px]" href={rutas.trabajaConNosotros} variante="blanco">
            Postula aquí
          </BotonFlecha>
        </div>
      </section>

      <section className="border-t border-white/25 bg-muac-amarillo">
        <div className={`${contenedor} relative z-10 lg:grid lg:grid-cols-[5fr_7fr] xl:grid-cols-[728px_minmax(0,1fr)]`}>
          {/* Logo, descripción y redes */}
          <div className="pb-12 pt-10 lg:border-r lg:border-muac-negro/25 lg:pb-[113px] lg:pr-10 lg:pt-0">
            <div className="relative -ml-[10px] h-[178px] w-[219px] lg:-mt-[14px]">
              <Image
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-[19.6px] top-[14.4px] h-[233px] w-[180px] rotate-[-10.44deg] object-cover"
                height={233}
                src="/marca/beso.png"
                width={180}
              />
              <Link aria-label="muac — Inicio" className="absolute left-[9px] top-[102px]" href={rutas.inicio}>
                <Logo className="text-[68px]" />
              </Link>
            </div>

            <p className="mt-[29px] max-w-[514px] font-poppins text-[18px] leading-[34px] text-muac-negro md:text-[20px] md:leading-[40px]">
              {descripcion}
            </p>

            {(redes?.facebook || redes?.instagram) && (
              <ul className="mt-8 flex flex-wrap gap-4 md:gap-[30px] lg:mt-[47px] [&>li]:flex">
                {redes?.facebook && (
                  <li>
                    <a
                      className={`${pildora} gap-2.5 bg-white px-[30px] text-[20px] hover:bg-white/80 md:text-[22px]`}
                      href={redes.facebook}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt="" aria-hidden="true" height={27} src="/marca/icono-facebook.svg" width={15} />
                      <span className="leading-[24px]">Facebook</span>
                    </a>
                  </li>
                )}
                {redes?.instagram && (
                  <li>
                    <a
                      className={`${pildora} gap-2.5 bg-white px-[30px] text-[20px] hover:bg-white/80 md:text-[22px]`}
                      href={redes.instagram}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt=""
                        aria-hidden="true"
                        height={26.2857}
                        src="/marca/icono-instagram.svg"
                        width={26.2857}
                      />
                      <span className="leading-[24px]">Instagram</span>
                    </a>
                  </li>
                )}
              </ul>
            )}
          </div>

          <div className="grid gap-10 border-t border-muac-negro/25 pb-14 pt-10 sm:grid-cols-2 lg:grid-cols-1 lg:gap-x-16 xl:grid-cols-[auto_minmax(0,404px)] lg:border-t-0 lg:pb-[113px] lg:pl-12 lg:pt-[100px] xl:gap-x-[200px] xl:pl-[146px]">
            {/* Acceso directo */}
            <nav aria-labelledby="titulo-acceso-directo">
              <h3
                className="font-titulo text-[22px] font-bold leading-[normal] text-muac-negro md:text-[25px]"
                id="titulo-acceso-directo"
              >
                Acceso directo
              </h3>
              <ul className="mt-5 flex flex-col gap-3 font-cuerpo text-[19px] leading-[normal] tracking-[0.35px] text-muac-negro md:text-[22px] lg:mt-[65px]">
                {menuPie.map((item) => (
                  <li key={item.href}>
                    <Link className="inline-block py-1 hover:underline" href={item.href}>
                      {item.etiqueta}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Contacto */}
            {(contacto?.email || contacto?.telefono || contacto?.direccion) && (
              <div>
                <h3 className="font-titulo text-[22px] font-bold leading-[normal] text-muac-negro md:text-[25px]">
                  Contacto
                </h3>
                <ul className="mt-5 flex flex-col gap-3 font-cuerpo text-[19px] leading-[normal] tracking-[0.35px] text-muac-negro md:text-[22px] lg:mt-[65px]">
                  {contacto?.email && (
                    <li>
                      <a className="inline-block py-1 hover:underline" href={`mailto:${contacto.email}`}>
                        {/* Si no cabe, corta después de la @ (nunca a mitad de palabra) */}
                        {contacto.email.split('@')[0]}
                        <wbr />@{contacto.email.split('@').slice(1).join('@')}
                      </a>
                    </li>
                  )}
                  {contacto?.telefono && (
                    <li>
                      <a className="inline-block py-1 hover:underline" href={`tel:${telefonoLink}`}>
                        {contacto.telefono}
                      </a>
                    </li>
                  )}
                  {contacto?.direccion && <li>{contacto.direccion}</li>}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Barra inferior: en una fila solo en escritorio (bajo 1280 px los botones no caben al lado del texto) */}
        <div className="border-t border-muac-negro/25">
          <div
            className={`${contenedor} relative z-10 flex flex-col gap-5 pb-28 pt-6 md:pb-6 xl:min-h-[100px] xl:flex-row xl:items-center xl:justify-between xl:py-0`}
          >
            <p className="font-cuerpo text-[15px] leading-[normal] text-muac-negro md:text-[21px]">
              {new Date().getFullYear()} © Muac. Todos los derechos reservados. Desarrollado por{' '}
              <a className="hover:underline" href="https://deltadigital.cl" rel="noopener" target="_blank">
                Delta Digital
              </a>
            </p>
            <ul className="flex flex-wrap gap-3 md:gap-5 [&>li]:flex">
              <li>
                <Link
                  className={`${pildora} bg-white/50 px-[25px] text-[16px] hover:bg-white/70 md:text-[21px]`}
                  href={rutas.politicaDePrivacidad}
                >
                  <span className="leading-[24px]">Políticas de Privacidad</span>
                </Link>
              </li>
              <li>
                <Link
                  className={`${pildora} bg-white/50 px-[25px] text-[16px] hover:bg-white/70 md:text-[21px]`}
                  href={rutas.terminosYCondiciones}
                >
                  <span className="leading-[24px]">Términos y condiciones</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </footer>
  )
}
