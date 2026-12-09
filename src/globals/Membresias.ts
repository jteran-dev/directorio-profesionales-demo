import type { GlobalConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import {
  DIAS_AVISO_POR_DEFECTO,
  DIAS_GRACIA,
  DIAS_PRUEBA_POR_DEFECTO,
  PRECIOS_POR_DEFECTO,
} from '../utilities/membresia'

/** Precios y plazos de la membresía de las profesionales (Paso 7) */
export const Membresias: GlobalConfig = {
  slug: 'membresias',
  label: 'Membresías',
  access: {
    read: authenticated,
    update: authenticated,
  },
  admin: {
    group: 'Configuración',
    description: `Precios mensuales y plazos de la membresía. Un cambio de precio solo aplica a las suscripciones nuevas. Si falla un cobro, el perfil sigue publicado ${DIAS_GRACIA} días mientras Mercado Pago reintenta.`,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'precioCompleto',
          label: 'Plan Completo ($ mensual)',
          type: 'number',
          required: true,
          min: 0,
          defaultValue: PRECIOS_POR_DEFECTO.completo,
          admin: { width: '50%', description: 'Perfil, difusión y reserva en línea con su agenda.' },
        },
        {
          name: 'precioBasico',
          label: 'Plan Básico ($ mensual)',
          type: 'number',
          required: true,
          min: 0,
          defaultValue: PRECIOS_POR_DEFECTO.basico,
          admin: { width: '50%', description: 'Perfil y difusión, sin reserva en línea.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'diasPrueba',
          label: 'Días de prueba gratis',
          type: 'number',
          required: true,
          min: 0,
          max: 90,
          defaultValue: DIAS_PRUEBA_POR_DEFECTO,
          admin: {
            width: '50%',
            description: 'Solo la primera vez que una profesional se suscribe. 0 = sin prueba.',
          },
        },
        {
          name: 'diasAviso',
          label: 'Aviso antes del vencimiento (días)',
          type: 'number',
          required: true,
          min: 1,
          max: 15,
          defaultValue: DIAS_AVISO_POR_DEFECTO,
          admin: { width: '50%', description: 'Cuántos días antes se le avisa por correo.' },
        },
      ],
    },
  ],
}
