import React from 'react'

import { metadatosLegal, PaginaLegal } from '@/components/Legal/PaginaLegal'

export default function PoliticaDePrivacidad() {
  return <PaginaLegal clave="privacidad" />
}

export const generateMetadata = () => metadatosLegal('privacidad')
