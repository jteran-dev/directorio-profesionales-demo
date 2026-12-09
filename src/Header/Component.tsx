import React from 'react'

import type { Ajuste } from '@/payload-types'

import { HeaderClient } from './Component.client'

/** Header del sitio. Los datos del botón Tienda vienen de Ajustes del sitio. */
export function Header({ ajustes }: { ajustes?: Ajuste | null }) {
  const tienda = ajustes?.botonTienda
  const urlTienda = tienda?.activo && tienda.url ? tienda.url : null

  return <HeaderClient urlTienda={urlTienda} />
}
