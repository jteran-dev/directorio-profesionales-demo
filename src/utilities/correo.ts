import type { Payload } from 'payload'

import { textosPorDefecto } from '../globals/Ajustes'

/**
 * Envía un aviso al equipo muac (postulaciones, consultas).
 * Va al "Correo que recibe las notificaciones" de Ajustes; si está vacío, al correo de contacto.
 *
 * Mientras no se configure el servicio de envío (Resend o Brevo) en payload.config.ts,
 * Payload escribe el correo en la consola en vez de enviarlo. Si el envío falla,
 * se registra el error pero no se interrumpe el formulario: el dato ya quedó guardado en el panel.
 */
export const avisarEquipo = async (
  payload: Payload,
  { asunto, html, responderA }: { asunto: string; html: string; responderA?: string },
) => {
  try {
    const ajustes = await payload.findGlobal({ slug: 'ajustes', depth: 0 })
    const destino =
      ajustes.emailNotificaciones || ajustes.contacto?.email || textosPorDefecto.email

    await payload.sendEmail({
      to: destino,
      subject: asunto,
      html,
      ...(responderA ? { replyTo: responderA } : {}),
    })
  } catch (error) {
    payload.logger.error({ err: error, msg: `No se pudo enviar el aviso "${asunto}"` })
  }
}

/** Envía un correo a una persona (ej: confirmación de reserva). Si falla, se registra y sigue. */
export const enviarCorreo = async (
  payload: Payload,
  { para, asunto, html }: { para: string; asunto: string; html: string },
) => {
  try {
    await payload.sendEmail({ to: para, subject: asunto, html })
    return true
  } catch (error) {
    payload.logger.error({ err: error, msg: `No se pudo enviar el correo "${asunto}"` })
    return false
  }
}

/** Plantilla simple de correo: título y una tabla de datos */
export const plantillaAviso = (titulo: string, filas: [string, string][], pie?: string) => `
  <div style="font-family: Arial, sans-serif; color: #222; max-width: 560px">
    <h2 style="margin: 0 0 16px">${titulo}</h2>
    <table style="border-collapse: collapse; width: 100%">
      ${filas
        .map(
          ([etiqueta, valor]) => `
        <tr>
          <td style="padding: 8px 12px 8px 0; color: #6d6e70; vertical-align: top; white-space: nowrap">${etiqueta}</td>
          <td style="padding: 8px 0">${valor || '—'}</td>
        </tr>`,
        )
        .join('')}
    </table>
    ${pie ? `<p style="margin-top: 24px">${pie}</p>` : ''}
  </div>
`
