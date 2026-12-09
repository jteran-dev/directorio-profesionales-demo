import type { Metadata } from 'next'

import { Inconsolata, Poppins } from 'next/font/google'
import React from 'react'

import { AvisoCookies } from '@/components/AvisoCookies'
import { BarraPromociones } from '@/components/BarraPromociones'
import { BotonWhatsapp } from '@/components/BotonWhatsapp'
import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { Providers } from '@/providers'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getServerSideURL } from '@/utilities/getURL'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'

import './globals.css'

const inconsolata = Inconsolata({
  subsets: ['latin'],
  variable: '--font-inconsolata',
  display: 'swap',
})

// Poppins: solo se usa en algunos textos puntuales del Figma (descripción del pie, buscador del Home)
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-poppins-google',
  display: 'swap',
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ajustes = await getCachedGlobal('ajustes', 0)()

  return (
    <html className={`${inconsolata.variable} ${poppins.variable}`} lang="es-CL">
      <head>
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
      </head>
      <body>
        <Providers>
          <BarraPromociones ajustes={ajustes} />
          <Header ajustes={ajustes} />
          <main className="flex-1">{children}</main>
          <Footer ajustes={ajustes} />
          <BotonWhatsapp numero={ajustes?.whatsapp} />
          <AvisoCookies idGoogleAnalytics={process.env.NEXT_PUBLIC_GA_ID} />
        </Providers>
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
  },
}
