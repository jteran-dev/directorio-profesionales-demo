import React from 'react'

import { metadatosPaginaConsulta, PaginaConsulta } from '@/components/Consulta/PaginaConsulta'

// Se arma en cada visita para que la hora de inicio del formulario (antispam) sea real
export const dynamic = 'force-dynamic'

export default function ClasesGrupales() {
  return <PaginaConsulta clave="clasesGrupales" />
}

export const generateMetadata = () => metadatosPaginaConsulta('clasesGrupales')
