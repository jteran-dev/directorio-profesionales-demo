import type { Metadata } from 'next'

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  locale: 'es_CL',
  description:
    'Encuentra y reserva maquilladoras y peinadoras profesionales para tu evento o sesión de fotos.',
  siteName: 'muac',
  title: 'muac',
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
  }
}
