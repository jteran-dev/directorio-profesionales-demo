import React from 'react'

import { metadatosLegal, PaginaLegal } from '@/components/Legal/PaginaLegal'

export default function TerminosYCondiciones() {
  return <PaginaLegal clave="terminos" />
}

export const generateMetadata = () => metadatosLegal('terminos')
