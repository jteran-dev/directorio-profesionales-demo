import type { MetadataRoute } from 'next'

import { getServerSideURL } from '@/utilities/getURL'

/**
 * /robots.txt: todo el sitio se puede indexar menos el panel y los links de pago de la membresía.
 * En staging lo reemplaza Nginx (no indexar).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/membresia/'] }],
    sitemap: new URL('/sitemap.xml', getServerSideURL()).toString(),
  }
}
